import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  AuthRole,
  confirmPasswordReset,
  requestPasswordReset,
} from '../utils/authClient';

interface PasswordResetPanelProps {
  role: AuthRole;
  /** Resolved canonical identifier (e.g. 'admin', courier.id, or WhatsApp phone) */
  identifier: string;
  /** Optional human-readable label displayed in the UI */
  identifierLabel?: string;
  /** Allow editing the identifier directly inside the reset form (for Client / Livreur if empty) */
  editableIdentifier?: boolean;
  identifierPlaceholder?: string;
  onResolveIdentifier?: (rawInput: string) => { id: string; label: string } | null;
  onBackToLogin: () => void;
  onResetSuccess?: (newRecoveryKey?: string) => void;
}

export const PasswordResetPanel: React.FC<PasswordResetPanelProps> = ({
  role,
  identifier,
  identifierLabel,
  editableIdentifier = false,
  identifierPlaceholder = 'Identifiant du compte',
  onResolveIdentifier,
  onBackToLogin,
  onResetSuccess,
}) => {
  const [rawIdentifier, setRawIdentifier] = useState(identifierLabel || identifier || '');
  const [method, setMethod] = useState<'recovery_key' | 'reset_code'>(
    role === 'admin' ? 'recovery_key' : 'reset_code'
  );
  const [channel, setChannel] = useState<'email' | 'whatsapp' | 'sms'>(
    role === 'admin' ? 'email' : 'whatsapp'
  );
  const [proof, setProof] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [requestNotice, setRequestNotice] = useState('');
  const [usesEnvPasscode, setUsesEnvPasscode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [completedRecoveryKey, setCompletedRecoveryKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const resolveTarget = (): { id: string; label: string } | null => {
    if (role === 'admin') {
      return { id: 'admin', label: rawIdentifier.trim() || 'Administrateur LIGN' };
    }
    if (!editableIdentifier && identifier) {
      return { id: identifier, label: identifierLabel || identifier };
    }
    const clean = rawIdentifier.trim();
    if (!clean) return null;
    if (onResolveIdentifier) {
      return onResolveIdentifier(clean);
    }
    return { id: clean, label: clean };
  };

  const handleRequestReset = async () => {
    setError('');
    setRequestNotice('');
    const target = resolveTarget();
    if (!target) {
      setError('Renseignez un identifiant valide avant d’envoyer la demande.');
      return;
    }
    setBusy(true);
    try {
      const res = await requestPasswordReset({
        role,
        identifier: target.id,
        displayName: target.label,
        channel,
      });
      setRequestNotice(res.message);
      if (res.usesEnvPasscode) {
        setUsesEnvPasscode(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la demande.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const target = resolveTarget();
    if (!target) {
      setError('Compte introuvable. Vérifiez votre identifiant.');
      return;
    }
    if (!proof.trim()) {
      setError(
        method === 'recovery_key'
          ? 'Saisissez votre clé de récupération (format LIGN-XXXX-XXXX-XXXX).'
          : 'Saisissez le code temporaire à 6 chiffres fourni.'
      );
      return;
    }
    if (newPassword.length < 8) {
      setError('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setBusy(true);
    try {
      const res = await confirmPasswordReset({
        role,
        identifier: target.id,
        method,
        proof: proof.trim(),
        newPassword,
      });
      setCompletedRecoveryKey(res.recoveryKey || '');
      onResetSuccess?.(res.recoveryKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Réinitialisation refusée.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyKey = async () => {
    if (!completedRecoveryKey) return;
    try {
      await navigator.clipboard.writeText(completedRecoveryKey);
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (completedRecoveryKey !== null) {
    return (
      <div className="space-y-4">
        <div className="rounded-[18px] border border-[#15803D]/35 bg-[#15803D]/[0.06] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-[#15803D] font-bold text-xs">
            <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>Mot de passe réinitialisé avec succès</span>
          </div>
          <p className="text-xs text-[#3A4966] leading-relaxed">
            Votre nouveau mot de passe est actif. Notez et conservez votre nouvelle clé de
            récupération unique ci-dessous (elle ne sera plus affichée) :
          </p>
          {completedRecoveryKey && (
            <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[#14213D]/20 bg-[#F5F0E6] px-3 py-2.5">
              <code className="font-mono-tabular text-xs font-extrabold tracking-wider text-[#14213D]">
                {completedRecoveryKey}
              </code>
              <button
                type="button"
                onClick={handleCopyKey}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#14213D] text-[#F5F1E8] text-[11px] font-semibold rounded-[9px] lign-transition"
              >
                {copiedKey ? (
                  <>
                    <Check className="w-3 h-3" strokeWidth={2} />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" strokeWidth={1.75} />
                    Copier
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onBackToLogin}
          className="w-full min-h-[48px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.38)] inline-flex items-center justify-center gap-2 lign-transition"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
          Retour à la connexion
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#14213D]/10">
        <div>
          <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
            Récupération sécurisée
          </p>
          <h2 className="text-base font-extrabold tracking-[-0.015em] text-[#14213D]">
            Réinitialiser votre mot de passe
          </h2>
        </div>
        <button
          type="button"
          onClick={onBackToLogin}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#14213D]/[0.06] hover:bg-[#14213D]/[0.12] text-xs font-semibold text-[#14213D] lign-transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
          Retour
        </button>
      </div>

      {editableIdentifier && role !== 'admin' && (
        <div>
          <label className="block text-xs font-semibold text-[#14213D] mb-1.5">
            Identifiant du compte
          </label>
          <input
            type="text"
            value={rawIdentifier}
            onChange={(e) => setRawIdentifier(e.target.value)}
            placeholder={identifierPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-xs font-mono-tabular focus:outline-none focus:border-[#14213D]/50 lign-transition"
          />
        </div>
      )}

      {!editableIdentifier && identifierLabel && role !== 'admin' && (
        <div className="px-3.5 py-2.5 rounded-[12px] ios-surface-card text-xs flex items-center justify-between">
          <span className="text-[#3A4966]">Compte concerné</span>
          <strong className="font-mono-tabular text-[#14213D]">{identifierLabel}</strong>
        </div>
      )}

      {/* iOS Segmented Control — Reset Method Switch */}
      <div className="grid grid-cols-2 gap-1 p-1 ios-segmented-tray">
        <button
          type="button"
          onClick={() => {
            setMethod('recovery_key');
            setError('');
          }}
          className={`px-3 py-2 text-[11px] font-semibold lign-transition inline-flex items-center justify-center gap-1.5 ${
            method === 'recovery_key' ? 'ios-segmented-active' : 'ios-segmented-idle'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" strokeWidth={1.6} />
          Clé de récupération
        </button>
        {role !== 'admin' ? (
          <button
            type="button"
            onClick={() => {
              setMethod('reset_code');
              setError('');
            }}
            className={`px-3 py-2 text-[11px] font-semibold lign-transition inline-flex items-center justify-center gap-1.5 ${
              method === 'reset_code' ? 'ios-segmented-active' : 'ios-segmented-idle'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" strokeWidth={1.6} />
            Code temporaire 6 chiffres
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMethod('reset_code');
              setError('');
            }}
            className={`px-3 py-2 text-[11px] font-semibold lign-transition inline-flex items-center justify-center gap-1.5 ${
              method === 'reset_code' ? 'ios-segmented-active' : 'ios-segmented-idle'
            }`}
          >
            <Mail className="w-3.5 h-3.5" strokeWidth={1.6} />
            Aide & Secret Serveur
          </button>
        )}
      </div>

      {/* Step 1: Request Reset Code (for Livreur / Client or Admin guidance) */}
      {method === 'reset_code' && (
        <div className="rounded-[18px] ios-surface-card p-4 space-y-2.5 text-xs">
          {role === 'admin' ? (
            <>
              <p className="font-semibold text-[#14213D]">
                Réinitialisation Administrateur sans clé de secours
              </p>
              <p className="text-[11px] text-[#3A4966] leading-relaxed">
                Pour réinitialiser un compte Admin sans votre clé de récupération personnelle,
                définissez ou mettez à jour la variable serveur{' '}
                <code className="font-mono-tabular font-bold text-[#14213D]">ADMIN_PASSCODE</code>{' '}
                (ou <code className="font-mono-tabular font-bold text-[#14213D]">ADMIN_RECOVERY_KEY</code>)
                dans les paramètres <strong>Secrets</strong> de votre environnement.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleRequestReset}
                className="px-3.5 py-2 rounded-[11px] border border-[#14213D]/25 bg-[#F5F0E6]/80 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[11px] font-semibold lign-transition"
              >
                Vérifier la configuration serveur
              </button>
            </>
          ) : (
            <>
              <p className="font-semibold text-[#14213D]">
                1. Signaler votre demande de code temporaire (valable 15 min)
              </p>
              <p className="text-[11px] text-[#3A4966] leading-relaxed">
                Votre demande apparaît instantanément dans la console Sécurité de l’Admin LIGN, qui
                vous transmet un code à usage unique à 6 chiffres par WhatsApp ou SMS.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-0.5 ios-segmented-tray">
                  {(['whatsapp', 'sms'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannel(ch)}
                      className={`px-3 py-1.5 text-[11px] font-semibold uppercase lign-transition ${
                        channel === ch ? 'ios-segmented-active' : 'ios-segmented-idle'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRequestReset}
                  className="px-3.5 py-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-[11px] font-semibold rounded-[11px] lign-transition disabled:opacity-50"
                >
                  {busy ? 'Envoi…' : 'Demander un code à 6 chiffres'}
                </button>
              </div>
            </>
          )}

          {requestNotice && (
            <p className="text-[11px] font-medium text-[#15803D] pt-1">{requestNotice}</p>
          )}
        </div>
      )}

      {/* Step 2: Confirm Reset Form */}
      {!(role === 'admin' && method === 'reset_code') && !usesEnvPasscode && (
        <form onSubmit={handleConfirmReset} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-[#14213D] mb-1">
              {method === 'recovery_key'
                ? 'Clé de récupération (ex : LIGN-A4F2-91C0-7B3E)'
                : 'Code temporaire à 6 chiffres reçu'}
            </label>
            <input
              type="text"
              value={proof}
              onChange={(e) => setProof(e.target.value)}
              placeholder={method === 'recovery_key' ? 'LIGN-XXXX-XXXX-XXXX' : '000000'}
              className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-xs font-mono-tabular focus:outline-none focus:border-[#14213D]/50 lign-transition"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#14213D] mb-1">
                Nouveau mot de passe (min. 8 car.)
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-xs focus:outline-none focus:border-[#14213D]/50 lign-transition"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#14213D] mb-1">
                Confirmer le mot de passe
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-[12px] border border-[#14213D]/14 bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] text-xs focus:outline-none focus:border-[#14213D]/50 lign-transition"
                required
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-[#DC2626]">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[48px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.38)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
          >
            <Lock className="w-4 h-4" strokeWidth={1.75} />
            {busy ? 'Validation en cours…' : 'Définir le nouveau mot de passe'}
          </button>
        </form>
      )}
    </div>
  );
};
