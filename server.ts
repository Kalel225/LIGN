import 'dotenv/config';
import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback for session signing when AUTH_SESSION_SECRET is unset
const SESSION_SIGNING_SECRET =
  process.env.AUTH_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const RESET_CODE_TTL_MS = 15 * 60 * 1000; // 15 minutes

type AuthRole = 'admin' | 'livreur' | 'client';

interface StoredCredential {
  role: AuthRole;
  subject: string;
  displayName: string;
  email?: string;
  passwordHash: string;
  recoveryKeyHash: string;
  createdAt: number;
  updatedAt: number;
}

interface PendingResetEntry {
  id: string;
  role: AuthRole;
  subject: string;
  displayName: string;
  channel: 'email' | 'whatsapp' | 'sms';
  codeHash: string;
  requestedAt: string;
  expiresAt: number;
  attempts: number;
}

interface VerifiedSession {
  jti: string;
  role: AuthRole;
  subject: string;
  displayName: string;
  exp: number;
}

const credentialStore = new Map<string, StoredCredential>();
const pendingResetStore = new Map<string, PendingResetEntry>();
const revokedTokens = new Set<string>();
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

// Server-side persistence storing ONLY scrypt hashes & metadata (never plaintext passwords/keys)
const AUTH_DATA_DIR = path.resolve(__dirname, '.data');
const AUTH_HASHES_FILE = path.resolve(AUTH_DATA_DIR, 'auth-hashes.json');

function loadCredentialStore(): void {
  try {
    if (!fs.existsSync(AUTH_HASHES_FILE)) return;
    const raw = fs.readFileSync(AUTH_HASHES_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, StoredCredential>;
    if (!parsed || typeof parsed !== 'object') return;
    for (const [k, entry] of Object.entries(parsed)) {
      if (
        entry &&
        (entry.role === 'admin' || entry.role === 'livreur' || entry.role === 'client') &&
        typeof entry.subject === 'string' &&
        typeof entry.passwordHash === 'string' &&
        typeof entry.recoveryKeyHash === 'string'
      ) {
        credentialStore.set(k, entry);
      }
    }
  } catch {
    // Start with empty store if unreadable
  }
}

function saveCredentialStore(): void {
  try {
    fs.mkdirSync(AUTH_DATA_DIR, { recursive: true, mode: 0o700 });
    const serialized: Record<string, StoredCredential> = {};
    for (const [k, entry] of credentialStore.entries()) {
      serialized[k] = entry;
    }
    fs.writeFileSync(AUTH_HASHES_FILE, JSON.stringify(serialized, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
  } catch {
    // Non-fatal in read-only runtimes; in-memory Map still operates
  }
}

function generateReadableStrongPassword(): string {
  const words = ['Abidjan', 'Cocody', 'Plateau', 'Lagune', 'Studio', 'Ligne', 'Ivoire', 'Babi'];
  const word = words[crypto.randomInt(0, words.length)];
  const digits = String(crypto.randomInt(1000, 9999));
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${word}-${digits}-${suffix}!`;
}

loadCredentialStore();

function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptSecret(secret: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const expected = Buffer.from(keyHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyConstantTimeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function generateRecoveryKey(): string {
  const partA = crypto.randomBytes(2).toString('hex').toUpperCase();
  const partB = crypto.randomBytes(2).toString('hex').toUpperCase();
  const partC = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LIGN-${partA}-${partB}-${partC}`;
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

function normalizeSubject(role: AuthRole, identifier: string): string {
  const clean = identifier.trim();
  if (role === 'admin') return 'admin';
  if (role === 'client') {
    const digits = clean.replace(/\D/g, '');
    return digits.length >= 8 ? digits : clean.toLowerCase();
  }
  return clean.toLowerCase();
}

function accountKey(role: AuthRole, subject: string): string {
  return `${role}:${subject}`;
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvAdminRecoveryKey(): string {
  return (process.env.ADMIN_RECOVERY_KEY || '').trim();
}

function checkRateLimit(bucketKey: string, maxAttempts = 8, windowMs = 5 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = rateLimitBuckets.get(bucketKey);
  if (!bucket || now > bucket.resetAt) {
    rateLimitBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxAttempts) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function resetRateLimit(bucketKey: string): void {
  rateLimitBuckets.delete(bucketKey);
}

function signSessionToken(payload: Omit<VerifiedSession, 'jti' | 'exp'>): {
  token: string;
  expiresAt: number;
} {
  const exp = Date.now() + SESSION_TTL_MS;
  const sessionData: VerifiedSession = {
    jti: crypto.randomBytes(16).toString('hex'),
    role: payload.role,
    subject: payload.subject,
    displayName: payload.displayName,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(sessionData), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt: exp };
}

function verifyBearerSession(req: Request): VerifiedSession | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!verifyConstantTimeEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as VerifiedSession;
    if (!parsed.jti || !parsed.role || !parsed.subject || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    if (revokedTokens.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isValidRole(value: unknown): value is AuthRole {
  return value === 'admin' || value === 'livreur' || value === 'client';
}

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Le mot de passe doit contenir au moins 8 caractères.';
  }
  if (password.length > 128) {
    return 'Le mot de passe est trop long (maximum 128 caractères).';
  }
  return null;
}

interface SupportOrderContext {
  orderId: string;
  status: string;
  totalFcfa: number;
  amountPaidFcfa: number;
  amountDueFcfa: number;
  isTryOn3070: boolean;
  itemsSummary: string;
  commune: string;
  createdAt?: string;
}

interface SupportHistoryItem {
  sender: 'CLIENT' | 'AI' | 'ADMIN';
  text: string;
}

interface AiSavResponse {
  reply: string;
  aiSummary: string;
  suggestedAction: 'NONE' | 'EXCHANGE_48H' | 'STORE_CREDIT_PLUS_10' | 'ESCALATE_ADMIN';
  needsHumanEscalation: boolean;
  calculatedCreditFcfa: number;
}

const SAV_SYSTEM_INSTRUCTION = `Tu es l'assistant SAV officiel de LIGN Abidjan (lign.ci — Vestiaire Streetwear & Urbain à Abidjan, Côte d'Ivoire).
Tu réponds en français clair, courtois, concis (2 à 4 phrases maximum par réponse) et parfaitement aligné avec les règles LIGN :
1. Livraison toujours OFFERTE sur les 4 zones du Grand Abidjan (Vagues 11h00 et 15h30 GMT).
2. Paiement 100 % électronique (Wave, Orange Money, MTN MoMo, Moov, Visa/Mastercard) — règle stricte Zéro Espèces.
3. Option Essai 30/70 (chaussures) : acompte 30 % pour essayer 15 minutes avec pointure de secours gratuite. En cas de refus après essai, le solde 70 % est annulé et l'acompte 30 % est convertible à 100 % en Avoir Boutique valable 60 jours.
4. Échange de taille gratuit sous 48h ouvrables si l'article est strictement neuf dans son emballage scellé.
5. Avoir Boutique majoré de +10 % : calcul exact = arrondi(totalFcfa * 1.1) FCFA, utilisable immédiatement sur lign.ci pendant 6 mois.
6. Escalade humaine (needsHumanEscalation = true et suggestedAction = "ESCALATE_ADMIN") : obligatoire si le client signale un défaut matériel avéré avec photo, conteste un paiement, demande explicitement un conseiller humain ou reste insatisfait.

Tu dois TOUJOURS retourner un objet JSON strict respectant le schéma fourni :
- reply : ta réponse directe au client (en français, sans markdown lourd).
- aiSummary : un résumé opérationnel d'une phrase (max 140 caractères) destiné à la console Admin LIGN.
- suggestedAction : "NONE", "EXCHANGE_48H", "STORE_CREDIT_PLUS_10" ou "ESCALATE_ADMIN".
- needsHumanEscalation : true si un humain Admin doit reprendre la main, sinon false.
- calculatedCreditFcfa : montant exact en FCFA de l'avoir (+10 % sur totalFcfa, ou montant acompte si refus 30/70), ou 0 si non applicable.`;

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function createAppServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lign-abidjan-api' });
  });

  // =========================================================================
  // AUTHENTICATION & PASSWORD RESET API (ADMIN / LIVREUR / CLIENT)
  // =========================================================================

  app.get('/api/v1/auth/status', (req: Request, res: Response) => {
    const roleRaw = req.query.role;
    if (!isValidRole(roleRaw)) {
      return res.status(400).json({ error: 'Rôle invalide.' });
    }
    const adminEnvActive = getEnvAdminPasscode().length > 0;
    if (roleRaw === 'admin') {
      const existing = credentialStore.get(accountKey('admin', 'admin'));
      return res.json({
        role: 'admin',
        adminEnvPasscodeActive: adminEnvActive,
        hasAccount: adminEnvActive || Boolean(existing),
        accountLabel: existing?.email || (adminEnvActive ? 'Admin (Secret serveur)' : undefined),
      });
    }

    const identifier = sanitizeText(req.query.identifier, 120);
    if (!identifier) {
      return res.json({
        role: roleRaw,
        adminEnvPasscodeActive: adminEnvActive,
        hasAccount: false,
      });
    }
    const subject = normalizeSubject(roleRaw, identifier);
    const existing = credentialStore.get(accountKey(roleRaw, subject));
    return res.json({
      role: roleRaw,
      adminEnvPasscodeActive: adminEnvActive,
      hasAccount: Boolean(existing),
      accountLabel: existing?.displayName,
    });
  });

  // One-time setup / first-run claim (locks automatically once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/v1/auth/setup', (req: Request, res: Response) => {
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      displayName?: unknown;
      password?: unknown;
      email?: unknown;
    };

    if (!isValidRole(body?.role)) {
      return res.status(400).json({ error: 'Rôle d’authentification invalide.' });
    }

    const role = body.role;
    const password = typeof body.password === 'string' ? body.password : '';
    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    if (role === 'admin' && getEnvAdminPasscode().length > 0) {
      return res.status(409).json({
        error:
          'Un mot de passe Admin serveur (ADMIN_PASSCODE) est déjà configuré. Connectez-vous directement.',
      });
    }

    const rawIdentifier = sanitizeText(body.identifier, 120);
    if (role !== 'admin' && !rawIdentifier) {
      return res.status(400).json({ error: 'Identifiant requis pour créer votre accès.' });
    }

    const subject = normalizeSubject(role, rawIdentifier || 'admin');
    const key = accountKey(role, subject);
    if (credentialStore.has(key)) {
      return res.status(409).json({
        error:
          'Un mot de passe est déjà configuré pour ce compte. Connectez-vous ou utilisez la réinitialisation.',
      });
    }

    const email = sanitizeText(body.email, 160) || (role === 'admin' ? rawIdentifier : undefined);
    const displayName =
      sanitizeText(body.displayName, 120) ||
      (role === 'admin' ? email || 'Administrateur LIGN' : rawIdentifier);

    const recoveryKey = generateRecoveryKey();
    const now = Date.now();
    credentialStore.set(key, {
      role,
      subject,
      displayName,
      email,
      passwordHash: hashSecret(password),
      recoveryKeyHash: hashSecret(recoveryKey),
      createdAt: now,
      updatedAt: now,
    });
    saveCredentialStore();

    const { token, expiresAt } = signSessionToken({ role, subject, displayName });
    return res.status(201).json({
      token,
      role,
      subject,
      displayName,
      expiresAt,
      recoveryKey,
    });
  });

  app.post('/api/v1/auth/login', (req: Request, res: Response) => {
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      password?: unknown;
    };

    if (!isValidRole(body?.role)) {
      return res.status(400).json({ error: 'Rôle invalide.' });
    }

    const role = body.role;
    const rawIdentifier = sanitizeText(body.identifier, 120);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!password) {
      return res.status(400).json({ error: 'Saisissez votre mot de passe.' });
    }

    const subject = normalizeSubject(role, rawIdentifier || 'admin');
    const bucket = `login:${req.ip || 'local'}:${role}:${subject}`;
    if (!checkRateLimit(bucket, 8, 5 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Trop de tentatives. Patientez 5 minutes ou utilisez la réinitialisation.',
      });
    }

    if (role === 'admin') {
      const envPasscode = getEnvAdminPasscode();
      if (envPasscode.length > 0) {
        if (!verifyConstantTimeEqual(password, envPasscode)) {
          return res.status(401).json({ error: 'Mot de passe administrateur incorrect.' });
        }
        resetRateLimit(bucket);
        const existing = credentialStore.get(accountKey('admin', 'admin'));
        const displayName = existing?.email || rawIdentifier || 'Administrateur LIGN';
        const { token, expiresAt } = signSessionToken({
          role: 'admin',
          subject: 'admin',
          displayName,
        });
        return res.json({ token, role: 'admin', subject: 'admin', displayName, expiresAt });
      }
    }

    const stored = credentialStore.get(accountKey(role, subject));
    if (!stored || !verifyScryptSecret(password, stored.passwordHash)) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    resetRateLimit(bucket);
    const { token, expiresAt } = signSessionToken({
      role: stored.role,
      subject: stored.subject,
      displayName: stored.displayName,
    });
    return res.json({
      token,
      role: stored.role,
      subject: stored.subject,
      displayName: stored.displayName,
      expiresAt,
    });
  });

  app.get('/api/v1/auth/me', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      role: session.role,
      subject: session.subject,
      displayName: session.displayName,
      expiresAt: session.exp,
    });
  });

  app.post('/api/v1/auth/logout', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (session) {
      revokedTokens.add(session.jti);
    }
    return res.json({ ok: true });
  });

  app.post('/api/v1/auth/change-password', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
    }

    if (session.role === 'admin' && getEnvAdminPasscode().length > 0) {
      return res.status(400).json({
        error:
          'Le mot de passe Admin est géré par le secret serveur ADMIN_PASSCODE (modifiez-le dans les paramètres Secrets).',
      });
    }

    const body = req.body as { currentPassword?: unknown; newPassword?: unknown };
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    const key = accountKey(session.role, session.subject);
    const stored = credentialStore.get(key);
    if (!stored || !verifyScryptSecret(currentPassword, stored.passwordHash)) {
      return res.status(401).json({ error: 'Le mot de passe actuel est incorrect.' });
    }

    const newRecoveryKey = generateRecoveryKey();
    credentialStore.set(key, {
      ...stored,
      passwordHash: hashSecret(newPassword),
      recoveryKeyHash: hashSecret(newRecoveryKey),
      updatedAt: Date.now(),
    });
    saveCredentialStore();

    return res.json({
      message: 'Mot de passe modifié avec succès. Conservez votre nouvelle clé de récupération.',
      recoveryKey: newRecoveryKey,
    });
  });

  // Request a password reset (never returns OTP in unauthenticated response)
  app.post('/api/v1/auth/reset/request', (req: Request, res: Response) => {
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      displayName?: unknown;
      channel?: unknown;
    };

    if (!isValidRole(body?.role)) {
      return res.status(400).json({ error: 'Rôle invalide.' });
    }

    const role = body.role;
    const rawIdentifier = sanitizeText(body.identifier, 120);
    if (role !== 'admin' && !rawIdentifier) {
      return res.status(400).json({ error: 'Renseignez votre identifiant.' });
    }

    const channel =
      body.channel === 'email' || body.channel === 'whatsapp' || body.channel === 'sms'
        ? body.channel
        : role === 'admin'
          ? 'email'
          : 'whatsapp';

    if (role === 'admin' && getEnvAdminPasscode().length > 0) {
      return res.json({
        usesEnvPasscode: true,
        message:
          'Le compte Admin utilise la variable serveur ADMIN_PASSCODE. Mettez à jour ce secret dans les paramètres de déploiement pour réinitialiser l’accès.',
      });
    }

    const subject = normalizeSubject(role, rawIdentifier || 'admin');
    const bucket = `resetreq:${req.ip || 'local'}:${role}:${subject}`;
    if (!checkRateLimit(bucket, 6, 10 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Trop de demandes de réinitialisation. Patientez quelques minutes.',
      });
    }

    const key = accountKey(role, subject);
    const code = generateSixDigitCode();
    const nowDate = new Date();
    const hh = String(nowDate.getUTCHours()).padStart(2, '0');
    const mm = String(nowDate.getUTCMinutes()).padStart(2, '0');

    pendingResetStore.set(key, {
      id: `RST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      role,
      subject,
      displayName: sanitizeText(body.displayName, 120) || rawIdentifier || 'Compte LIGN',
      channel,
      codeHash: hashSecret(code),
      requestedAt: `${hh}h${mm} GMT`,
      expiresAt: Date.now() + RESET_CODE_TTL_MS,
      attempts: 0,
    });

    return res.json({
      usesEnvPasscode: false,
      message:
        role === 'admin'
          ? 'Utilisez votre clé de récupération Admin (générée lors de la création ou ADMIN_RECOVERY_KEY) pour définir un nouveau mot de passe.'
          : 'Demande enregistrée. Utilisez votre clé de récupération personnelle ou demandez votre code temporaire à 6 chiffres à l’administrateur LIGN.',
    });
  });

  // Confirm password reset using Recovery Key OR Admin-issued 6-digit reset code
  app.post('/api/v1/auth/reset/confirm', (req: Request, res: Response) => {
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      method?: unknown;
      proof?: unknown;
      newPassword?: unknown;
    };

    if (!isValidRole(body?.role)) {
      return res.status(400).json({ error: 'Rôle invalide.' });
    }

    const role = body.role;
    const rawIdentifier = sanitizeText(body.identifier, 120);
    const method = body.method === 'reset_code' ? 'reset_code' : 'recovery_key';
    const proof = sanitizeText(body.proof, 120);
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (role !== 'admin' && !rawIdentifier) {
      return res.status(400).json({ error: 'Identifiant requis.' });
    }
    if (!proof) {
      return res.status(400).json({
        error:
          method === 'recovery_key'
            ? 'Saisissez votre clé de récupération.'
            : 'Saisissez le code de réinitialisation à 6 chiffres.',
      });
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      return res.status(400).json({ error: strengthErr });
    }

    if (role === 'admin' && getEnvAdminPasscode().length > 0) {
      return res.status(400).json({
        error:
          'ADMIN_PASSCODE est défini dans les secrets serveur : modifiez-le dans les paramètres pour changer le mot de passe Admin.',
      });
    }

    const subject = normalizeSubject(role, rawIdentifier || 'admin');
    const key = accountKey(role, subject);
    const bucket = `resetconfirm:${req.ip || 'local'}:${key}`;
    if (!checkRateLimit(bucket, 6, 10 * 60 * 1000)) {
      return res.status(429).json({
        error: 'Trop de tentatives de réinitialisation. Patientez 10 minutes.',
      });
    }

    const stored = credentialStore.get(key);

    if (method === 'recovery_key') {
      const normalizedProof = proof.toUpperCase();
      const envAdminRec = role === 'admin' ? getEnvAdminRecoveryKey() : '';
      const envMatch = envAdminRec.length > 0 && verifyConstantTimeEqual(proof, envAdminRec);
      const storedMatch =
        Boolean(stored) &&
        (verifyScryptSecret(normalizedProof, stored!.recoveryKeyHash) ||
          verifyScryptSecret(proof, stored!.recoveryKeyHash));

      if (!envMatch && !storedMatch) {
        return res.status(401).json({ error: 'Clé de récupération invalide.' });
      }
    } else {
      const pending = pendingResetStore.get(key);
      if (!pending || Date.now() > pending.expiresAt) {
        pendingResetStore.delete(key);
        return res.status(401).json({
          error: 'Code de réinitialisation introuvable ou expiré (validité 15 min).',
        });
      }
      if (pending.attempts >= 5) {
        pendingResetStore.delete(key);
        return res.status(429).json({
          error: 'Nombre maximal d’essais atteint. Demandez un nouveau code.',
        });
      }
      pending.attempts += 1;
      if (!verifyScryptSecret(proof, pending.codeHash)) {
        return res.status(401).json({ error: 'Code de réinitialisation incorrect.' });
      }
      pendingResetStore.delete(key);
    }

    resetRateLimit(bucket);
    const nextRecoveryKey = generateRecoveryKey();
    const now = Date.now();
    credentialStore.set(key, {
      role,
      subject,
      displayName: stored?.displayName || rawIdentifier || 'Administrateur LIGN',
      email: stored?.email,
      passwordHash: hashSecret(newPassword),
      recoveryKeyHash: hashSecret(nextRecoveryKey),
      createdAt: stored?.createdAt || now,
      updatedAt: now,
    });
    saveCredentialStore();

    return res.json({
      message:
        'Mot de passe réinitialisé avec succès. Conservez précieusement votre nouvelle clé de récupération.',
      recoveryKey: nextRecoveryKey,
    });
  });

  // Admin-only: view pending password reset requests from Livreur / Client
  app.get('/api/v1/auth/admin/reset-requests', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Accès réservé à l’administrateur authentifié.' });
    }
    const now = Date.now();
    const active = [];
    for (const [k, entry] of pendingResetStore.entries()) {
      if (now > entry.expiresAt) {
        pendingResetStore.delete(k);
        continue;
      }
      if (entry.role !== 'admin') {
        active.push({
          id: entry.id,
          role: entry.role,
          subject: entry.subject,
          displayName: entry.displayName,
          channel: entry.channel,
          requestedAt: entry.requestedAt,
          expiresAt: entry.expiresAt,
        });
      }
    }
    return res.json({ requests: active });
  });

  // Admin-only: issue a 15-min one-time 6-digit reset code for a Livreur or Client
  app.post('/api/v1/auth/admin/issue-reset-code', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Accès réservé à l’administrateur authentifié.' });
    }
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      displayName?: unknown;
    };
    if (body?.role !== 'livreur' && body?.role !== 'client') {
      return res.status(400).json({ error: 'Rôle cible invalide (livreur ou client).' });
    }
    const rawIdentifier = sanitizeText(body.identifier, 120);
    if (!rawIdentifier) {
      return res.status(400).json({ error: 'Identifiant du compte requis.' });
    }

    const subject = normalizeSubject(body.role, rawIdentifier);
    const key = accountKey(body.role, subject);
    const resetCode = generateSixDigitCode();
    const nowDate = new Date();
    const hh = String(nowDate.getUTCHours()).padStart(2, '0');
    const mm = String(nowDate.getUTCMinutes()).padStart(2, '0');

    pendingResetStore.set(key, {
      id: `RST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      role: body.role,
      subject,
      displayName: sanitizeText(body.displayName, 120) || rawIdentifier,
      channel: 'whatsapp',
      codeHash: hashSecret(resetCode),
      requestedAt: `${hh}h${mm} GMT`,
      expiresAt: Date.now() + RESET_CODE_TTL_MS,
      attempts: 0,
    });

    return res.json({
      resetCode,
      expiresInMinutes: 15,
      subject,
    });
  });

  // Admin-only: list all configured accounts (metadata only, never hashes)
  app.get('/api/v1/auth/admin/accounts', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Accès réservé à l’administrateur authentifié.' });
    }
    const accounts = Array.from(credentialStore.values())
      .map((entry) => ({
        role: entry.role,
        subject: entry.subject,
        displayName: entry.displayName,
        email: entry.email,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
    return res.json({ accounts });
  });

  // Admin-only: create or reset a Livreur or Client account password in 1 click
  app.post('/api/v1/auth/admin/provision-account', (req: Request, res: Response) => {
    const session = verifyBearerSession(req);
    if (!session || session.role !== 'admin') {
      return res.status(403).json({ error: 'Accès réservé à l’administrateur authentifié.' });
    }
    const body = req.body as {
      role?: unknown;
      identifier?: unknown;
      displayName?: unknown;
      password?: unknown;
    };
    if (body?.role !== 'livreur' && body?.role !== 'client') {
      return res.status(400).json({ error: 'Rôle cible invalide (livreur ou client).' });
    }
    const rawIdentifier = sanitizeText(body.identifier, 120);
    if (!rawIdentifier) {
      return res.status(400).json({ error: 'Identifiant du compte requis.' });
    }

    const customPassword = typeof body.password === 'string' ? body.password.trim() : '';
    let finalPassword = customPassword;
    if (finalPassword) {
      const strengthErr = validatePasswordStrength(finalPassword);
      if (strengthErr) {
        return res.status(400).json({ error: strengthErr });
      }
    } else {
      finalPassword = generateReadableStrongPassword();
    }

    const subject = normalizeSubject(body.role, rawIdentifier);
    const key = accountKey(body.role, subject);
    const existing = credentialStore.get(key);
    const recoveryKey = generateRecoveryKey();
    const now = Date.now();
    const displayName =
      sanitizeText(body.displayName, 120) || existing?.displayName || rawIdentifier;

    credentialStore.set(key, {
      role: body.role,
      subject,
      displayName,
      email: existing?.email,
      passwordHash: hashSecret(finalPassword),
      recoveryKeyHash: hashSecret(recoveryKey),
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
    saveCredentialStore();
    pendingResetStore.delete(key);

    return res.status(201).json({
      role: body.role,
      subject,
      displayName,
      temporaryPassword: finalPassword,
      recoveryKey,
      created: !existing,
    });
  });

  app.post('/api/v1/support/ai-reply', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            "La clé GEMINI_API_KEY n'est pas configurée côté serveur. Votre message reste enregistré pour reprise par l'équipe Admin LIGN.",
        });
      }

      const body = req.body as {
        orderContext?: Partial<SupportOrderContext>;
        history?: unknown;
        message?: unknown;
        hasPhotoAttachment?: unknown;
      };

      const message = sanitizeText(body?.message, 1500);
      if (!message) {
        return res.status(400).json({ error: 'Le message SAV ne peut pas être vide.' });
      }

      const rawCtx = body?.orderContext ?? {};
      const orderId = sanitizeText(rawCtx.orderId, 40) || 'LG-INCONNU';
      const status = sanitizeText(rawCtx.status, 40) || 'OUT_FOR_DELIVERY';
      const totalFcfa = Number.isFinite(Number(rawCtx.totalFcfa))
        ? Math.max(0, Math.round(Number(rawCtx.totalFcfa)))
        : 0;
      const amountPaidFcfa = Number.isFinite(Number(rawCtx.amountPaidFcfa))
        ? Math.max(0, Math.round(Number(rawCtx.amountPaidFcfa)))
        : 0;
      const amountDueFcfa = Number.isFinite(Number(rawCtx.amountDueFcfa))
        ? Math.max(0, Math.round(Number(rawCtx.amountDueFcfa)))
        : 0;
      const isTryOn3070 = Boolean(rawCtx.isTryOn3070);
      const itemsSummary = sanitizeText(rawCtx.itemsSummary, 400) || 'Article LIGN';
      const commune = sanitizeText(rawCtx.commune, 120) || 'Grand Abidjan';
      const hasPhotoAttachment = Boolean(body?.hasPhotoAttachment);

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const history: SupportHistoryItem[] = rawHistory
        .slice(-12)
        .map((entry) => {
          const item = entry as Partial<SupportHistoryItem>;
          const sender =
            item.sender === 'ADMIN' || item.sender === 'AI' || item.sender === 'CLIENT'
              ? item.sender
              : 'CLIENT';
          return {
            sender,
            text: sanitizeText(item.text, 800),
          };
        })
        .filter((h) => h.text.length > 0);

      const creditPlus10 = Math.round(totalFcfa * 1.1);

      const conversationTranscript =
        history.length > 0
          ? history.map((h) => `[${h.sender}]: ${h.text}`).join('\n')
          : '(Début de conversation)';

      const userPrompt = `CONTEXTE COMMANDE LIGN :
- Numéro : #${orderId}
- Statut : ${status}
- Articles : ${itemsSummary}
- Commune : ${commune}
- Total TTC : ${totalFcfa} FCFA (Avoir +10 % exact = ${creditPlus10} FCFA)
- Déjà payé : ${amountPaidFcfa} FCFA · Solde restant : ${amountDueFcfa} FCFA
- Mode Essai 30/70 : ${isTryOn3070 ? 'Oui' : 'Non'}
- Photo preuve jointe avec ce message : ${hasPhotoAttachment ? 'Oui' : 'Non'}

HISTORIQUE RÉCENT :
${conversationTranscript}

NOUVEAU MESSAGE CLIENT :
${message}`;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: SAV_SYSTEM_INSTRUCTION,
        input: userPrompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              aiSummary: { type: 'string' },
              suggestedAction: {
                type: 'string',
                enum: ['NONE', 'EXCHANGE_48H', 'STORE_CREDIT_PLUS_10', 'ESCALATE_ADMIN'],
              },
              needsHumanEscalation: { type: 'boolean' },
              calculatedCreditFcfa: { type: 'number' },
            },
            required: [
              'reply',
              'aiSummary',
              'suggestedAction',
              'needsHumanEscalation',
              'calculatedCreditFcfa',
            ],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        return res.status(502).json({
          error: "L'assistant IA n'a renvoyé aucune réponse. Votre message reste transmis à l'équipe Admin.",
        });
      }

      const parsed = JSON.parse(rawOutput) as Partial<AiSavResponse>;
      const safeResponse: AiSavResponse = {
        reply:
          sanitizeText(parsed.reply, 2000) ||
          'Votre demande a bien été prise en compte par le SAV LIGN.',
        aiSummary:
          sanitizeText(parsed.aiSummary, 180) ||
          `Demande SAV sur #${orderId} en cours de traitement.`,
        suggestedAction:
          parsed.suggestedAction === 'EXCHANGE_48H' ||
          parsed.suggestedAction === 'STORE_CREDIT_PLUS_10' ||
          parsed.suggestedAction === 'ESCALATE_ADMIN'
            ? parsed.suggestedAction
            : 'NONE',
        needsHumanEscalation: Boolean(parsed.needsHumanEscalation),
        calculatedCreditFcfa:
          typeof parsed.calculatedCreditFcfa === 'number' &&
          Number.isFinite(parsed.calculatedCreditFcfa)
            ? Math.max(0, Math.round(parsed.calculatedCreditFcfa))
            : parsed.suggestedAction === 'STORE_CREDIT_PLUS_10'
              ? creditPlus10
              : 0,
      };

      return res.json(safeResponse);
    } catch (error) {
      console.error('[LIGN SAV AI ERROR]', error);
      return res.status(502).json({
        error:
          "Le service d'assistant IA est momentanément indisponible. Votre message est conservé et visible par l'équipe Admin LIGN.",
      });
    }
  });

  // =========================================================================
  // LIGN AI PERSONAL SHOPPER & SITE GUIDE ASSISTANT (SERVER-SIDE GEMINI API)
  // =========================================================================
  app.post('/api/v1/assistant/shop', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({
          error:
            "L'assistant IA n'est pas encore activé (clé GEMINI_API_KEY manquante dans Settings > Secrets).",
        });
      }

      const bucket = `ai-shop:${req.ip || 'local'}`;
      if (!checkRateLimit(bucket, 25, 5 * 60 * 1000)) {
        return res.status(429).json({
          error: 'Trop de requêtes envoyées à l’assistant. Patientez quelques instants.',
        });
      }

      interface CatalogInputItem {
        id: string;
        sku: string;
        name: string;
        category: string;
        dropLabel: string;
        priceFcfa: number;
        sizes: string[];
        availableSizes: string[];
        description: string;
        eligibleTryOn3070: boolean;
      }

      interface ShopAssistantResponse {
        reply: string;
        mode: 'CART_BUILD' | 'SITE_GUIDE' | 'BOTH';
        cartAction: 'ADD' | 'REPLACE' | 'NONE';
        itemsToAdd: Array<{
          productId: string;
          size: string;
          quantity: number;
          isTryOn3070: boolean;
          reason: string;
        }>;
        suggestedPrompts: string[];
      }

      const body = req.body as {
        message?: unknown;
        history?: unknown;
        catalog?: unknown;
        currentCartSummary?: unknown;
      };

      const message = sanitizeText(body?.message, 1200);
      if (!message) {
        return res.status(400).json({ error: 'Votre message ne peut pas être vide.' });
      }

      const rawCatalog = Array.isArray(body?.catalog) ? body.catalog : [];
      const catalog: CatalogInputItem[] = rawCatalog
        .slice(0, 60)
        .map((entry) => {
          const item = entry as Partial<CatalogInputItem> & {
            stockBySize?: Record<string, number>;
          };
          const sizes = Array.isArray(item.sizes)
            ? item.sizes.map((s) => sanitizeText(s, 20)).filter(Boolean)
            : [];
          const availableSizes = Array.isArray(item.availableSizes)
            ? item.availableSizes.map((s) => sanitizeText(s, 20)).filter(Boolean)
            : item.stockBySize && typeof item.stockBySize === 'object'
              ? sizes.filter((s) => Number(item.stockBySize?.[s] ?? 0) > 0)
              : sizes;
          return {
            id: sanitizeText(item.id, 80),
            sku: sanitizeText(item.sku, 40),
            name: sanitizeText(item.name, 140),
            category: sanitizeText(item.category, 40),
            dropLabel: sanitizeText(item.dropLabel, 80),
            priceFcfa: Number.isFinite(Number(item.priceFcfa))
              ? Math.max(0, Math.round(Number(item.priceFcfa)))
              : 0,
            sizes,
            availableSizes,
            description: sanitizeText(item.description, 240),
            eligibleTryOn3070: Boolean(item.eligibleTryOn3070),
          };
        })
        .filter((p) => p.id && p.name);

      const catalogById = new Map(catalog.map((p) => [p.id, p]));

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const historyLines = rawHistory
        .slice(-10)
        .map((entry) => {
          const h = entry as { role?: unknown; text?: unknown };
          const role = h.role === 'assistant' ? 'ASSISTANT' : 'CLIENT';
          const text = sanitizeText(h.text, 600);
          return text ? `[${role}]: ${text}` : '';
        })
        .filter(Boolean);

      const currentCartSummary = sanitizeText(body?.currentCartSummary, 500) || 'Panier vide';

      const catalogText =
        catalog.length > 0
          ? catalog
              .map(
                (p) =>
                  `- ID: "${p.id}" | ${p.name} (${p.category} · ${p.dropLabel}) | ${p.priceFcfa} FCFA | Tailles en stock: ${
                    p.availableSizes.length > 0 ? p.availableSizes.join(', ') : 'RUPTURE'
                  } | Essai 30/70: ${p.eligibleTryOn3070 ? 'Oui' : 'Non'} | ${p.description}`
              )
              .join('\n')
          : '(Catalogue vide)';

      const SHOP_SYSTEM_INSTRUCTION = `Tu es Lya, Personal Shopper & Guide Officiel de LIGN Abidjan (lign.ci — Vestiaire Streetwear & Urbain à Abidjan, Côte d'Ivoire).
Tu as DEUX super-pouvoirs principaux :
1. COMPOSER ET AJOUTER AUTOMATIQUEMENT AU PANIER : Quand le client décrit un besoin, un style, une occasion (sortie Cocody, bureau, streetwear, soirée, cadeau, budget en FCFA, taille/pointure, homme ou femme), tu sélectionnes les meilleures pièces EN STOCK du catalogue fourni et tu les retournes dans "itemsToAdd". Elles seront ajoutées AUTOMATIQUEMENT à son panier afin qu'il n'ait plus qu'à payer !
   - Respecte strictement le budget si un budget est précisé.
   - Choisis UNIQUEMENT des "productId" existant dans le catalogue ci-dessous et des "size" présentes dans "Tailles en stock" (ne choisis JAMAIS un produit en RUPTURE).
   - Si le client n'indique pas sa taille, choisis une taille standard disponible (ex: L ou M pour vêtements, 42 ou 43 pour chaussures homme, 38 ou 39 pour femme, Unique pour accessoires) et mentionne-lui brièvement qu'il peut l'ajuster.
   - Si le client demande un "nouveau panier", "remplace mon panier" ou "recommence", mets cartAction = "REPLACE", sinon "ADD".
   - Active isTryOn3070 = true uniquement si le produit est éligible ET que le client souhaite essayer ses chaussures (ou mentionne 30/70).

2. EXPLIQUER LES THÈMES & LE FONCTIONNEMENT DU SITE LIGN :
   - Thèmes & esthétique : LIGN mêle streetwear abidjanais, coupes architecturales boxy/lourdes (coton 280–450 GSM), pièces urbaines élégantes (Homme & Femme) photographiées dans notre studio à Cocody à 5600K sans retouche couleur trompeuse.
   - Navigation sur le site :
     * Page d'accueil : Bannières d'annonces (glisser à gauche/droite pour changer, cliquer pour voir les détails ou accéder aux Nouveautés / Best-sellers), raccourcis catégories (Vêtements, Chaussures, Accessoires), Exposition interactive des deux mannequins (glisser pour passer d'un look à l'autre, cliquer sur chaque numéro 01–04 pour inspecter la pièce ou sur « Ce Outfit est à ... » pour acheter le look complet).
     * Studio : Catalogue complet filtrable (Tout, Nouveautés, Best-sellers, Vêtements, Chaussures, Accessoires) avec fiche produit multi-angles et vue 360° sur chaussures.
     * Panier & Checkout Invité : Aucun compte requis, livraison 100 % OFFERTE sur les 4 zones du Grand Abidjan (Vagues 11h00 et 15h30 GMT), possibilité de partager sa position GPS directement dans « Repère géographique précis », paiement 100 % électronique (Wave, Orange Money, MTN MoMo, Moov Money, Visa/Mastercard — règle Zéro Espèces).
     * Essai 30/70 Chaussures : Acompte 30 % en ligne + pointure de secours offerte, 15 minutes d'essayage à la livraison, solde 70 % par QR marchand si validé (sinon acompte converti en Avoir Boutique 60 jours).
     * Payeur Délégué (Partager ce panier) : Génère un lien sécurisé valable 72h à envoyer sur WhatsApp pour qu'un proche règle le panier.
     * Sécurité & SAV : Double preuve PIN + QR Code à la remise, échange gratuit sous 48h ou Avoir Boutique majoré +10 %, et suivi en direct dans l'onglet « Suivi & SAV ».
     * Tous les pop-ups du site se ferment par glissement vers le bas, clic à l'extérieur ou bouton ×.

TON STYLE : Français naturel, chaleureux, concis (3 à 6 phrases max), orienté action, sans jargon technique.
Retourne TOUJOURS un JSON strict respectant exactement le schéma fourni.`;

      const userPrompt = `CATALOGUE LIVE LIGN (EN STOCK À ABIDJAN) :
${catalogText}

PANIER ACTUEL DU CLIENT :
${currentCartSummary}

HISTORIQUE RÉCENT :
${historyLines.length > 0 ? historyLines.join('\n') : '(Début de conversation)'}

DEMANDE DU CLIENT :
${message}`;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: SHOP_SYSTEM_INSTRUCTION,
        input: userPrompt,
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Réponse claire et concise en français pour le client.',
              },
              mode: {
                type: 'string',
                enum: ['CART_BUILD', 'SITE_GUIDE', 'BOTH'],
              },
              cartAction: {
                type: 'string',
                enum: ['ADD', 'REPLACE', 'NONE'],
              },
              itemsToAdd: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    productId: { type: 'string' },
                    size: { type: 'string' },
                    quantity: { type: 'integer' },
                    isTryOn3070: { type: 'boolean' },
                    reason: { type: 'string' },
                  },
                  required: ['productId', 'size', 'quantity', 'isTryOn3070', 'reason'],
                },
              },
              suggestedPrompts: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['reply', 'mode', 'cartAction', 'itemsToAdd', 'suggestedPrompts'],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        return res.status(502).json({
          error: "L'assistant IA n'a renvoyé aucune réponse. Réessayez dans un instant.",
        });
      }

      const parsed = JSON.parse(rawOutput) as Partial<ShopAssistantResponse>;

      // Strictly verify every proposed cart item against the live in-stock catalog
      const rawItems = Array.isArray(parsed.itemsToAdd) ? parsed.itemsToAdd : [];
      const verifiedItems: ShopAssistantResponse['itemsToAdd'] = [];
      for (const entry of rawItems.slice(0, 8)) {
        if (!entry || typeof entry.productId !== 'string') continue;
        const catalogProduct = catalogById.get(entry.productId);
        if (!catalogProduct || catalogProduct.availableSizes.length === 0) continue;

        const requestedSize = sanitizeText(entry.size, 20);
        const chosenSize = catalogProduct.availableSizes.includes(requestedSize)
          ? requestedSize
          : catalogProduct.availableSizes[0];

        const qty =
          typeof entry.quantity === 'number' && Number.isFinite(entry.quantity)
            ? Math.max(1, Math.min(3, Math.round(entry.quantity)))
            : 1;

        verifiedItems.push({
          productId: catalogProduct.id,
          size: chosenSize,
          quantity: qty,
          isTryOn3070: Boolean(entry.isTryOn3070) && catalogProduct.eligibleTryOn3070,
          reason: sanitizeText(entry.reason, 140) || 'Sélectionné pour votre demande',
        });
      }

      const safeCartAction: ShopAssistantResponse['cartAction'] =
        verifiedItems.length === 0
          ? 'NONE'
          : parsed.cartAction === 'REPLACE'
            ? 'REPLACE'
            : 'ADD';

      const safeSuggestedPrompts = Array.isArray(parsed.suggestedPrompts)
        ? parsed.suggestedPrompts
            .map((s) => sanitizeText(s, 72))
            .filter(Boolean)
            .slice(0, 3)
        : [];

      const safeResponse: ShopAssistantResponse = {
        reply:
          sanitizeText(parsed.reply, 2400) ||
          'Voici ma sélection LIGN prête dans votre panier.',
        mode:
          parsed.mode === 'CART_BUILD' || parsed.mode === 'SITE_GUIDE' || parsed.mode === 'BOTH'
            ? parsed.mode
            : verifiedItems.length > 0
              ? 'CART_BUILD'
              : 'SITE_GUIDE',
        cartAction: safeCartAction,
        itemsToAdd: verifiedItems,
        suggestedPrompts: safeSuggestedPrompts,
      };

      return res.json(safeResponse);
    } catch (error) {
      console.error('[LIGN AI SHOPPER ERROR]', error);
      return res.status(502).json({
        error:
          "L'assistant IA est momentanément indisponible. Vérifiez la connexion ou réessayez dans quelques secondes.",
      });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (!IS_PROD || !fs.existsSync(distIndex)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LIGN server listening on http://0.0.0.0:${PORT}`);
  });
}

createAppServer().catch((err) => {
  console.error('Failed to start LIGN server:', err);
  process.exit(1);
});
