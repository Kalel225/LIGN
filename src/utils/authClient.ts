export type AuthRole = 'admin' | 'livreur' | 'client';

export interface AuthSession {
  token: string;
  role: AuthRole;
  subject: string;
  displayName: string;
  expiresAt: number;
}

export interface AuthStatusResponse {
  role: AuthRole;
  adminEnvPasscodeActive: boolean;
  hasAccount: boolean;
  accountLabel?: string;
}

export interface AuthSuccessResponse {
  token: string;
  role: AuthRole;
  subject: string;
  displayName: string;
  expiresAt: number;
  recoveryKey?: string;
}

export interface PendingResetRequestSummary {
  id: string;
  role: AuthRole;
  subject: string;
  displayName: string;
  channel: 'email' | 'whatsapp' | 'sms';
  requestedAt: string;
  expiresAt: number;
}

async function parseJsonSafe<T>(res: Response): Promise<T & { error?: string }> {
  try {
    return (await res.json()) as T & { error?: string };
  } catch {
    return {} as T & { error?: string };
  }
}

export async function fetchAuthStatus(
  role: AuthRole,
  identifier?: string
): Promise<AuthStatusResponse> {
  const params = new URLSearchParams({ role });
  if (identifier && identifier.trim()) {
    params.set('identifier', identifier.trim());
  }
  const res = await fetch(`/api/v1/auth/status?${params.toString()}`);
  const data = await parseJsonSafe<AuthStatusResponse>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Impossible de vérifier le statut du compte.');
  }
  return data;
}

export async function setupAccountPassword(payload: {
  role: AuthRole;
  identifier: string;
  displayName?: string;
  password: string;
  email?: string;
}): Promise<AuthSuccessResponse> {
  const res = await fetch('/api/v1/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<AuthSuccessResponse>(res);
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Échec de l’initialisation du mot de passe.');
  }
  return data;
}

export async function loginWithPassword(payload: {
  role: AuthRole;
  identifier: string;
  password: string;
}): Promise<AuthSuccessResponse> {
  const res = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<AuthSuccessResponse>(res);
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Identifiants invalides.');
  }
  return data;
}

export async function logoutSession(token: string): Promise<void> {
  try {
    await fetch('/api/v1/auth/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Best-effort server revocation
  }
}

export async function changeOwnPassword(
  token: string,
  payload: { currentPassword: string; newPassword: string }
): Promise<{ recoveryKey?: string; message: string }> {
  const res = await fetch('/api/v1/auth/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{ recoveryKey?: string; message?: string }>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Impossible de modifier le mot de passe.');
  }
  return {
    recoveryKey: data.recoveryKey,
    message: data.message || 'Mot de passe mis à jour.',
  };
}

export async function requestPasswordReset(payload: {
  role: AuthRole;
  identifier: string;
  displayName?: string;
  channel: 'email' | 'whatsapp' | 'sms';
}): Promise<{ message: string; usesEnvPasscode?: boolean }> {
  const res = await fetch('/api/v1/auth/reset/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{ message?: string; usesEnvPasscode?: boolean }>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Impossible d’enregistrer la demande de réinitialisation.');
  }
  return {
    message:
      data.message ||
      'Demande enregistrée. Utilisez votre clé de récupération ou le code à 6 chiffres fourni.',
    usesEnvPasscode: data.usesEnvPasscode,
  };
}

export async function confirmPasswordReset(payload: {
  role: AuthRole;
  identifier: string;
  method: 'recovery_key' | 'reset_code';
  proof: string;
  newPassword: string;
}): Promise<{ message: string; recoveryKey?: string }> {
  const res = await fetch('/api/v1/auth/reset/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{ message?: string; recoveryKey?: string }>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Réinitialisation refusée. Vérifiez votre code ou clé.');
  }
  return {
    message: data.message || 'Mot de passe réinitialisé avec succès.',
    recoveryKey: data.recoveryKey,
  };
}

export async function adminFetchResetRequests(
  adminToken: string
): Promise<PendingResetRequestSummary[]> {
  const res = await fetch('/api/v1/auth/admin/reset-requests', {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
  const data = await parseJsonSafe<{ requests?: PendingResetRequestSummary[] }>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Accès Admin requis.');
  }
  return data.requests ?? [];
}

export async function adminIssueResetCode(
  adminToken: string,
  payload: { role: 'livreur' | 'client'; identifier: string; displayName?: string }
): Promise<{ resetCode: string; expiresInMinutes: number; subject: string }> {
  const res = await fetch('/api/v1/auth/admin/issue-reset-code', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{
    resetCode?: string;
    expiresInMinutes?: number;
    subject?: string;
  }>(res);
  if (!res.ok || !data.resetCode) {
    throw new Error(data.error || 'Impossible de générer le code de réinitialisation.');
  }
  return {
    resetCode: data.resetCode,
    expiresInMinutes: data.expiresInMinutes ?? 15,
    subject: data.subject ?? payload.identifier,
  };
}

export interface AuthAccountSummary {
  role: AuthRole;
  subject: string;
  displayName: string;
  email?: string;
  createdAt: number;
  updatedAt: number;
}

export async function adminFetchAccounts(adminToken: string): Promise<AuthAccountSummary[]> {
  const res = await fetch('/api/v1/auth/admin/accounts', {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
  });
  const data = await parseJsonSafe<{ accounts?: AuthAccountSummary[] }>(res);
  if (!res.ok) {
    throw new Error(data.error || 'Impossible de charger la liste des comptes.');
  }
  return data.accounts ?? [];
}

export async function adminProvisionAccount(
  adminToken: string,
  payload: {
    role: 'livreur' | 'client';
    identifier: string;
    displayName?: string;
    password?: string;
  }
): Promise<{
  role: 'livreur' | 'client';
  subject: string;
  displayName: string;
  temporaryPassword: string;
  recoveryKey: string;
  created: boolean;
}> {
  const res = await fetch('/api/v1/auth/admin/provision-account', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe<{
    role?: 'livreur' | 'client';
    subject?: string;
    displayName?: string;
    temporaryPassword?: string;
    recoveryKey?: string;
    created?: boolean;
  }>(res);
  if (!res.ok || !data.temporaryPassword || !data.recoveryKey) {
    throw new Error(data.error || 'Impossible de créer ou réinitialiser cet accès.');
  }
  return {
    role: data.role ?? payload.role,
    subject: data.subject ?? payload.identifier,
    displayName: data.displayName ?? payload.displayName ?? payload.identifier,
    temporaryPassword: data.temporaryPassword,
    recoveryKey: data.recoveryKey,
    created: Boolean(data.created),
  };
}

export function generateStrongPassword(): string {
  const words = ['Abidjan', 'Cocody', 'Plateau', 'Lagune', 'Studio', 'Ligne', 'Ivoire', 'Babi'];
  const buf = new Uint32Array(3);
  window.crypto.getRandomValues(buf);
  const word = words[buf[0] % words.length];
  const digits = String(1000 + (buf[1] % 9000));
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const suffixBuf = new Uint8Array(3);
  window.crypto.getRandomValues(suffixBuf);
  for (let i = 0; i < suffixBuf.length; i += 1) {
    suffix += chars[suffixBuf[i] % chars.length];
  }
  return `${word}-${digits}-${suffix}!`;
}

