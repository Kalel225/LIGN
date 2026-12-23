import React, { useEffect, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, Lock, ShieldCheck, Wand2 } from 'lucide-react';
import {
  AuthSession,
  fetchAuthStatus,
  generateStrongPassword,
  loginWithPassword,
  setupAccountPassword,
} from '../utils/authClient';
import { PasswordResetPanel } from './PasswordResetPanel';

interface AdminAuthGateProps {
  onAuthenticated: (session: AuthSession, initialRecoveryKey?: string) => void;
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({ onAuthenticated }) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [hasAccount, setHasAccount] = useState(false);
  const [envPasscodeActive, setEnvPasscodeActive] = useState(false);
  const [accountHint, setAccountHint] = useState<string | undefined>(undefined);
  const [mode, setMode] = useState<'login' | 'setup' | 'reset'>('login');

  const [email, setEmail] = useState('admin@lign.ci');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedGenerated, setCopiedGenerated] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = async () => {
    setLoadingStatus(true);
    setError('');
    try {
      const status = await fetchAuthStatus('admin');
      setHasAccount(status.hasAccount);
      setEnvPasscodeActive(status.adminEnvPasscodeActive);
      setAccountHint(status.accountLabel);
      setMode(status.hasAccount ? 'login' : 'setup');
    } catch {
      setError('Impossible de joindre le serveur d’authentification.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleGeneratePassword = () => {
    const pwd = generateStrongPassword();
    setPassword(pwd);
    setConfirmPassword(pwd);
    setShowPassword(true);
    setCopiedGenerated(false);
    setError('');
  };

  const handleCopyPassword = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopiedGenerated(true);
      window.setTimeout(() => setCopiedGenerated(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Le mot de passe administrateur doit contenir au moins 8 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await setupAccountPassword({
        role: 'admin',
        identifier: email.trim() || 'admin@lign.ci',
        email: email.trim() || 'admin@lign.ci',
        displayName: email.trim() || 'Administrateur LIGN',
        password,
      });
      onAuthenticated(
        {
          token: res.token,
          role: res.role,
          subject: res.subject,
          displayName: res.displayName,
          expiresAt: res.expiresAt,
        },
        res.recoveryKey
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création de l’accès.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!password) {
      setError('Saisissez votre mot de passe administrateur.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginWithPassword({
        role: 'admin',
        identifier: email.trim() || 'admin',
        password,
      });
      onAuthenticated({
        token: res.token,
        role: res.role,
        subject: res.subject,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Identifiants administrateur invalides.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
      <div className="max-w-[560px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="rounded-[26px] ios-surface-card p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-[#14213D]/10">
            <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
              LIGN COMMERCE CI SARL · Accès Protégé
            </p>
            <h1 className="lign-text-h1 font-extrabold tracking-[-0.02em] text-[#14213D] mt-1">
              {mode === 'setup'
                ? 'Activer l’accès Admin'
                : mode === 'reset'
                  ? 'Réinitialisation Admin'
                  : 'Connexion Admin'}
            </h1>
            <p className="text-xs text-[#3A4966] mt-1.5 leading-relaxed">
              {mode === 'setup'
                ? 'Aucun réglage technique requis : générez ou choisissez votre mot de passe Administrateur ci-dessous. Il reste enregistré de façon sécurisée avec une clé de récupération personnelle.'
                : mode === 'reset'
                  ? 'Réinitialisez l’accès administrateur à l’aide de votre clé de récupération sécurisée.'
                  : envPasscodeActive
                    ? 'L’accès Administrateur est protégé par le secret serveur configuré.'
                    : `Connectez-vous pour gérer le catalogue Studio, la flotte livreurs, les commandes et la console SAV IA.${accountHint ? ` (${accountHint})` : ''}`}
            </p>
          </div>

          {loadingStatus ? (
            <div className="py-8 text-center text-xs font-mono-tabular text-[#3A4966]">
              Vérification de l’accès sécurisé…
            </div>
          ) : mode === 'reset' ? (
            <PasswordResetPanel
              role="admin"
              identifier="admin"
              identifierLabel={accountHint || 'Administrateur LIGN'}
              onBackToLogin={() => {
                setMode(hasAccount ? 'login' : 'setup');
                setPassword('');
                setError('');
              }}
              onResetSuccess={() => {
                setHasAccount(true);
              }}
            />
          ) : mode === 'setup' ? (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-setup-email"
                  className="block text-xs font-semibold text-[#14213D] mb-1.5"
                >
                  Email Administrateur
                </label>
                <input
                  id="admin-setup-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@lign.ci"
                  className="w-full px-3.5 py-3 rounded-[13px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-sm focus:outline-none focus:border-[#14213D]/50 lign-transition"
                  required
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="admin-setup-password"
                    className="block text-xs font-semibold text-[#14213D]"
                  >
                    Mot de passe Administrateur (min. 8 car.)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[10px] border border-[#14213D]/25 bg-[#F5F0E6]/80 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[11px] font-semibold lign-transition"
                    >
                      <Wand2 className="w-3 h-3" strokeWidth={1.75} />
                      Générer automatiquement
                    </button>
                    {password && (
                      <button
                        type="button"
                        onClick={() => void handleCopyPassword()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] border border-[#14213D]/15 bg-[#F5F0E6]/80 text-[#14213D] text-[11px] font-semibold lign-transition"
                      >
                        {copiedGenerated ? (
                          <>
                            <Check className="w-3 h-3 text-[#15803D]" strokeWidth={2} />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" strokeWidth={1.6} />
                            Copier
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <input
                    id="admin-setup-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Cliquez sur « Générer automatiquement » ou saisissez le vôtre"
                    className="w-full pl-3.5 pr-11 py-3 rounded-[13px] border border-[#14213D]/25 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] focus:border-[#14213D] text-sm font-mono-tabular focus:outline-none lign-transition"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="ios-no-scale absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] flex items-center justify-center lign-transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-setup-confirm"
                  className="block text-xs font-semibold text-[#14213D] mb-1.5"
                >
                  Confirmer le mot de passe
                </label>
                <input
                  id="admin-setup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Répétez le mot de passe"
                  className="w-full px-3.5 py-3 rounded-[13px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-sm font-mono-tabular focus:outline-none focus:border-[#14213D]/50 lign-transition"
                  required
                />
              </div>

              {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-[14px] shadow-[0_8px_22px_-6px_rgba(20,33,61,0.4)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                {submitting ? 'Activation…' : 'Activer et ouvrir la console Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {!envPasscodeActive && (
                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-semibold text-[#14213D] mb-1.5"
                  >
                    Email / Identifiant Admin
                  </label>
                  <input
                    id="admin-login-email"
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={accountHint || 'admin@lign.ci'}
                    className="w-full px-3.5 py-3 rounded-[13px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-sm focus:outline-none focus:border-[#14213D]/50 lign-transition"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-semibold text-[#14213D]"
                  >
                    Mot de passe Administrateur
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-2"
                  >
                    <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-11 py-3 rounded-[13px] border border-[#14213D]/25 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] focus:border-[#14213D] text-sm focus:outline-none lign-transition"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="ios-no-scale absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] flex items-center justify-center lign-transition"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>

              {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-[14px] shadow-[0_8px_22px_-6px_rgba(20,33,61,0.4)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
              >
                <Lock className="w-4 h-4" strokeWidth={1.75} />
                {submitting ? 'Vérification…' : 'Ouvrir la console Admin'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
