import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  Package,
  Phone,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { Order, PaymentProvider, SavConversation } from '../types/lign';
import {
  AuthSession,
  changeOwnPassword,
  fetchAuthStatus,
  loginWithPassword,
  setupAccountPassword,
} from '../utils/authClient';
import { buildQrMatrix, generateShortBackupCode } from '../utils/qrCodeSvg';
import { formatFCFA, playLignLockSound } from '../utils/sonicBranding';
import { PasswordResetPanel } from './PasswordResetPanel';
import { PWAInstallButton } from './PWAInstallButton';
import { RatingFiveStarsModal } from './RatingFiveStarsModal';

interface MagicLinkTrackingViewProps {
  orders: Order[];
  connectedPhone: string;
  clientSession?: AuthSession | null;
  onConnectPhone: (phone: string, session?: AuthSession) => void;
  onDisconnectPhone: () => void;
  activeOrderId: string;
  storeCreditFcfa: number;
  savConversations: Record<string, SavConversation>;
  onSelectOrder: (orderId: string) => void;
  onPayTryOnBalance: (orderId: string, provider: PaymentProvider) => void;
  onPayRedeliveryFee: (orderId: string) => void;
  onSendMessage: (orderId: string, sender: 'CLIENT' | 'LIVREUR', text: string) => void;
  onRequestSav: (
    orderId: string,
    type: 'EXCHANGE_48H' | 'STORE_CREDIT_PLUS_10' | 'TRYON_DEPOSIT_CREDIT',
    note: string
  ) => void;
  onSendSavAiMessage: (
    orderId: string,
    text: string,
    photoUrl?: string
  ) => Promise<{ error?: string }>;
  onRateCourier: (
    orderId: string,
    payload: { score: number; criteria: string[]; comment: string }
  ) => void;
  onOpenStudio: () => void;
}

const PROVIDERS: PaymentProvider[] = ['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'];

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

const STATUS_META: Record<Order['status'], { label: string; colorClass: string; stepIndex: number }> = {
  PREPARING_WAREHOUSE: {
    label: 'Préparation Dépôt Abidjan',
    colorClass: 'text-[#3A4966]',
    stepIndex: 0,
  },
  OUT_FOR_DELIVERY: {
    label: 'En tournée Grand Abidjan',
    colorClass: 'text-[#14213D]',
    stepIndex: 1,
  },
  TRYON_IN_PROGRESS: {
    label: 'Essai 30/70 en cours (15 min)',
    colorClass: 'text-[#B45309]',
    stepIndex: 1,
  },
  DELIVERED_OTP: {
    label: 'Livré · Double Validation Certifiée',
    colorClass: 'text-[#15803D]',
    stepIndex: 2,
  },
  REFUSED_AFTER_TRYON: {
    label: 'Refusé après essayage (Solde 70 % annulé)',
    colorClass: 'text-[#B45309]',
    stepIndex: 2,
  },
  REFUSED_DEFECT_AT_DOOR: {
    label: 'Refus défaut constaté · SAV Prioritaire',
    colorClass: 'text-[#DC2626]',
    stepIndex: 2,
  },
  FAILED_ABSENT: {
    label: 'Client absent · Retour Dépôt (FAILED_ABSENT)',
    colorClass: 'text-[#B45309]',
    stepIndex: 2,
  },
};

export const MagicLinkTrackingView: React.FC<MagicLinkTrackingViewProps> = ({
  orders,
  connectedPhone,
  clientSession,
  onConnectPhone,
  onDisconnectPhone,
  activeOrderId,
  storeCreditFcfa,
  savConversations,
  onSelectOrder,
  onPayTryOnBalance,
  onPayRedeliveryFee,
  onSendMessage,
  onRequestSav,
  onSendSavAiMessage,
  onRateCourier,
  onOpenStudio,
}) => {
  const [phoneInput, setPhoneInput] = useState(connectedPhone || '');
  const [phoneError, setPhoneError] = useState('');
  const [clientAuthStep, setClientAuthStep] = useState<'phone' | 'setup' | 'login' | 'reset'>(
    'phone'
  );
  const [verifiedPhone, setVerifiedPhone] = useState('');
  const [clientPassword, setClientPassword] = useState('');
  const [clientConfirmPassword, setClientConfirmPassword] = useState('');
  const [showClientPwd, setShowClientPwd] = useState(false);
  const [clientAuthBusy, setClientAuthBusy] = useState(false);
  const [clientRecoveryKey, setClientRecoveryKey] = useState<string | null>(null);
  const [copiedClientKey, setCopiedClientKey] = useState(false);
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [curClientPwd, setCurClientPwd] = useState('');
  const [newClientPwd, setNewClientPwd] = useState('');
  const [confirmNewClientPwd, setConfirmNewClientPwd] = useState('');
  const [clientPwdMsg, setClientPwdMsg] = useState('');
  const [clientPwdErr, setClientPwdErr] = useState('');
  const [clientPwdBusy, setClientPwdBusy] = useState(false);

  const [balanceProvider, setBalanceProvider] = useState<PaymentProvider>('Wave');
  const [draftMsg, setDraftMsg] = useState('');
  const [savNote, setSavNote] = useState('');
  const [rightTab, setRightTab] = useState<'livreur' | 'sav_ai'>('sav_ai');
  const [savDraft, setSavDraft] = useState('');
  const [savPhotoPreview, setSavPhotoPreview] = useState<string>('');
  const [savSending, setSavSending] = useState(false);
  const [savApiError, setSavApiError] = useState('');
  const [pwaBannerDismissed, setPwaBannerDismissed] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [maskedCallActive, setMaskedCallActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedConnected = useMemo(
    () => (connectedPhone ? normalizePhoneDigits(connectedPhone) : ''),
    [connectedPhone]
  );

  const userOrders = useMemo(() => {
    if (!normalizedConnected) return [];
    return orders.filter((o) => normalizePhoneDigits(o.whatsapp) === normalizedConnected);
  }, [orders, normalizedConnected]);

  const activeOrder = useMemo(
    () => userOrders.find((o) => o.id === activeOrderId) || userOrders[0] || null,
    [userOrders, activeOrderId]
  );

  const qrToken = activeOrder?.deliveryQrToken || (activeOrder ? `LIGN-QR-${activeOrder.id}` : '');
  const shortCode =
    activeOrder?.deliveryShortCode || (activeOrder ? generateShortBackupCode(activeOrder.id) : '');
  const qrMatrix = useMemo(() => (qrToken ? buildQrMatrix(qrToken) : []), [qrToken]);

  const knownPhones = useMemo(() => {
    const map = new Map<string, { label: string; whatsapp: string; count: number }>();
    for (const o of orders) {
      const key = normalizePhoneDigits(o.whatsapp);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { label: o.customerName, whatsapp: o.whatsapp, count: 1 });
      }
    }
    return Array.from(map.values());
  }, [orders]);

  const proceedWithPhone = async (rawPhone: string) => {
    const digits = normalizePhoneDigits(rawPhone);
    if (digits.length < 8) {
      setPhoneError(
        'Veuillez saisir un numéro WhatsApp ivoirien valide (ex : +225 07 48 92 11 04).'
      );
      return;
    }
    setPhoneError('');
    setClientAuthBusy(true);
    setVerifiedPhone(rawPhone.trim());
    setClientPassword('');
    setClientConfirmPassword('');
    try {
      const status = await fetchAuthStatus('client', rawPhone.trim());
      setClientAuthStep(status.hasAccount ? 'login' : 'setup');
    } catch {
      setPhoneError('Impossible de vérifier votre compte auprès du serveur.');
    } finally {
      setClientAuthBusy(false);
    }
  };

  const handlePhoneStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await proceedWithPhone(phoneInput);
  };

  const handleClientSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    if (clientPassword.length < 8) {
      setPhoneError('Choisissez un mot de passe d’au moins 8 caractères.');
      return;
    }
    if (clientPassword !== clientConfirmPassword) {
      setPhoneError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setClientAuthBusy(true);
    try {
      const res = await setupAccountPassword({
        role: 'client',
        identifier: verifiedPhone,
        displayName: verifiedPhone,
        password: clientPassword,
      });
      if (res.recoveryKey) {
        setClientRecoveryKey(res.recoveryKey);
      }
      setClientPassword('');
      setClientConfirmPassword('');
      setClientAuthStep('phone');
      onConnectPhone(verifiedPhone, {
        token: res.token,
        role: res.role,
        subject: res.subject,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Erreur création mot de passe.');
    } finally {
      setClientAuthBusy(false);
    }
  };

  const handleClientPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    if (!clientPassword) {
      setPhoneError('Saisissez votre mot de passe.');
      return;
    }
    setClientAuthBusy(true);
    try {
      const res = await loginWithPassword({
        role: 'client',
        identifier: verifiedPhone,
        password: clientPassword,
      });
      setClientPassword('');
      setClientAuthStep('phone');
      onConnectPhone(verifiedPhone, {
        token: res.token,
        role: res.role,
        subject: res.subject,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Mot de passe incorrect.');
    } finally {
      setClientAuthBusy(false);
    }
  };

  const handleConnectedClientPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClientPwdErr('');
    setClientPwdMsg('');
    if (newClientPwd.length < 8) {
      setClientPwdErr('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (newClientPwd !== confirmNewClientPwd) {
      setClientPwdErr('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setClientPwdBusy(true);
    try {
      if (clientSession) {
        const res = await changeOwnPassword(clientSession.token, {
          currentPassword: curClientPwd,
          newPassword: newClientPwd,
        });
        setClientPwdMsg(res.message);
        if (res.recoveryKey) setClientRecoveryKey(res.recoveryKey);
      } else {
        const res = await setupAccountPassword({
          role: 'client',
          identifier: connectedPhone,
          displayName: connectedPhone,
          password: newClientPwd,
        });
        setClientPwdMsg('Mot de passe activé pour vos prochaines connexions.');
        if (res.recoveryKey) setClientRecoveryKey(res.recoveryKey);
        onConnectPhone(connectedPhone, {
          token: res.token,
          role: res.role,
          subject: res.subject,
          displayName: res.displayName,
          expiresAt: res.expiresAt,
        });
      }
      setCurClientPwd('');
      setNewClientPwd('');
      setConfirmNewClientPwd('');
    } catch (err) {
      setClientPwdErr(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setClientPwdBusy(false);
    }
  };

  // STEP 0: CLIENT AUTHENTICATION GATE (WHATSAPP + MOT DE PASSE + RESET)
  if (!connectedPhone) {
    return (
      <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-10 sm:py-16 text-[#14213D]">
        <div className="rounded-[26px] ios-surface-card p-6 sm:p-8 space-y-6">
          <div>
            <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
              Accès Privé · Suivi &amp; SAV
            </p>
            <h1 className="lign-text-h1 font-extrabold tracking-[-0.02em] text-[#14213D] mt-1.5">
              {clientAuthStep === 'reset'
                ? 'Réinitialiser mon accès'
                : clientAuthStep === 'setup'
                  ? 'Sécurisez votre espace Client'
                  : 'Connectez votre numéro WhatsApp'}
            </h1>
            <p className="text-xs sm:text-sm text-[#3A4966] mt-2 leading-relaxed">
              Retrouvez votre suivi temps réel, votre Code PIN + QR Code de remise, votre
              assistant SAV IA persistant et vos avoirs +10 %.
            </p>
          </div>

          {clientAuthStep === 'reset' ? (
            <PasswordResetPanel
              role="client"
              identifier={verifiedPhone}
              identifierLabel={verifiedPhone || undefined}
              editableIdentifier={!verifiedPhone}
              identifierPlaceholder="+225 07 48 92 11 04"
              onBackToLogin={() => {
                setClientAuthStep(verifiedPhone ? 'login' : 'phone');
                setPhoneError('');
              }}
            />
          ) : clientAuthStep === 'setup' ? (
            <form onSubmit={handleClientSetupPassword} className="space-y-4">
              <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular font-bold text-[#14213D]">{verifiedPhone}</span>
                <button
                  type="button"
                  onClick={() => {
                    setClientAuthStep('phone');
                    setPhoneError('');
                  }}
                  className="text-[11px] font-semibold underline text-[#3A4966] hover:text-[#14213D]"
                >
                  Changer
                </button>
              </div>
              <p className="text-xs text-[#3A4966]">
                Première connexion : définissez un mot de passe (min. 8 caractères) pour protéger
                votre suivi et vos avoirs.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">
                  Mot de passe (min. 8 caractères)
                </label>
                <div className="relative">
                  <input
                    type={showClientPwd ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={clientPassword}
                    onChange={(e) => setClientPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-11 py-3 text-sm rounded-[13px] bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/25 focus:border-[#14213D] outline-none lign-transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowClientPwd((v) => !v)}
                    aria-label={showClientPwd ? 'Masquer' : 'Afficher'}
                    className="ios-no-scale absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/[0.07] text-[#3A4966] flex items-center justify-center lign-transition"
                  >
                    {showClientPwd ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14213D] mb-1">
                  Confirmer le mot de passe
                </label>
                <input
                  type={showClientPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={clientConfirmPassword}
                  onChange={(e) => setClientConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-3 text-sm rounded-[13px] bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/14 focus:border-[#14213D]/50 outline-none lign-transition"
                  required
                />
              </div>
              {phoneError && <p className="text-xs font-semibold text-[#DC2626]">{phoneError}</p>}
              <button
                type="submit"
                disabled={clientAuthBusy}
                className="w-full min-h-[48px] px-5 py-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.38)] lign-transition disabled:opacity-50"
              >
                {clientAuthBusy ? 'Création…' : 'Activer et accéder à mes commandes'}
              </button>
            </form>
          ) : clientAuthStep === 'login' ? (
            <form onSubmit={handleClientPasswordLogin} className="space-y-4">
              <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular font-bold text-[#14213D]">{verifiedPhone}</span>
                <button
                  type="button"
                  onClick={() => {
                    setClientAuthStep('phone');
                    setPhoneError('');
                  }}
                  className="text-[11px] font-semibold underline text-[#3A4966] hover:text-[#14213D]"
                >
                  Changer
                </button>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-[#14213D]">
                    Mot de passe Client
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setClientAuthStep('reset');
                      setPhoneError('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-2"
                  >
                    <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showClientPwd ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={clientPassword}
                    onChange={(e) => setClientPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 pr-11 py-3 text-sm rounded-[13px] bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/25 focus:border-[#14213D] outline-none lign-transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowClientPwd((v) => !v)}
                    aria-label={showClientPwd ? 'Masquer' : 'Afficher'}
                    className="ios-no-scale absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/[0.07] text-[#3A4966] flex items-center justify-center lign-transition"
                  >
                    {showClientPwd ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.6} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.6} />
                    )}
                  </button>
                </div>
              </div>
              {phoneError && <p className="text-xs font-semibold text-[#DC2626]">{phoneError}</p>}
              <button
                type="submit"
                disabled={clientAuthBusy}
                className="w-full min-h-[48px] px-5 py-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.38)] lign-transition disabled:opacity-50"
              >
                {clientAuthBusy ? 'Vérification…' : 'Accéder à mes commandes'}
              </button>
            </form>
          ) : (
            <>
              <form onSubmit={handlePhoneStepSubmit} className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#14213D]">
                    Numéro WhatsApp utilisé lors de la commande
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setVerifiedPhone('');
                      setClientAuthStep('reset');
                      setPhoneError('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-2"
                  >
                    <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                    Mot de passe oublié ?
                  </button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Smartphone
                      className="w-4 h-4 text-[#3A4966] absolute left-3.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.6}
                    />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="+225 07 48 92 11 04"
                      className="w-full pl-10 pr-3.5 py-3 text-sm font-mono-tabular rounded-[13px] bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/14 focus:border-[#14213D]/50 outline-none lign-transition"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={clientAuthBusy}
                    className="px-6 py-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[13px] shadow-[0_6px_16px_-6px_rgba(20,33,61,0.35)] lign-transition whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {clientAuthBusy ? 'Vérification…' : 'Continuer'}
                  </button>
                </div>
                {phoneError && <p className="text-xs font-semibold text-[#B45309]">{phoneError}</p>}
              </form>

              {knownPhones.length > 0 && (
                <div className="pt-5 border-t border-[#14213D]/10 space-y-2.5">
                  <p className="text-[11px] font-semibold text-[#3A4966]">
                    Accès rapide (commandes actives sur cet appareil) :
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {knownPhones.map((entry) => (
                      <button
                        key={entry.whatsapp}
                        type="button"
                        onClick={() => void proceedWithPhone(entry.whatsapp)}
                        className="px-3.5 py-2.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/12 hover:border-[#14213D]/40 text-left lign-transition"
                      >
                        <span className="block text-xs font-semibold text-[#14213D]">
                          {entry.label}
                        </span>
                        <span className="block font-mono-tabular text-[11px] text-[#3A4966]">
                          {entry.whatsapp} · {entry.count} commande{entry.count > 1 ? 's' : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // CONNECTED BUT NO ORDERS
  if (!activeOrder) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-10 sm:py-16 text-[#14213D]">
        <div className="rounded-[26px] ios-surface-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#14213D]/10">
            <div className="inline-flex items-center gap-2 text-xs font-mono-tabular font-semibold text-[#14213D]">
              <UserCheck className="w-4 h-4 text-[#15803D]" strokeWidth={1.6} />
              Connecté : {connectedPhone}
            </div>
            <button
              type="button"
              onClick={onDisconnectPhone}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3A4966] hover:text-[#14213D]"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Changer de numéro
            </button>
          </div>

          <h2 className="lign-text-h2 font-bold text-[#14213D]">
            Aucune commande associée à ce numéro
          </h2>
          <p className="text-xs sm:text-sm text-[#3A4966] leading-relaxed">
            Seules les commandes passées avec le numéro{' '}
            <strong className="font-mono-tabular text-[#14213D]">{connectedPhone}</strong> sont
            visibles ici.
          </p>

          <button
            type="button"
            onClick={onOpenStudio}
            className="px-6 py-3.5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-[14px] shadow-[0_6px_18px_-6px_rgba(20,33,61,0.35)] lign-transition"
          >
            Explorer la Boutique
          </button>
        </div>
      </div>
    );
  }

  const meta = STATUS_META[activeOrder.status];
  const isChatLocked = Boolean(activeOrder.chatLockedAt);
  const canRevealHandoffCodes =
    activeOrder.amountDueFcfa === 0 &&
    activeOrder.status !== 'FAILED_ABSENT' &&
    activeOrder.status !== 'REFUSED_AFTER_TRYON' &&
    activeOrder.status !== 'REFUSED_DEFECT_AT_DOOR';

  const currentSavConv = savConversations[activeOrder.id];

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMsg.trim() || isChatLocked) return;
    onSendMessage(activeOrder.id, 'CLIENT', draftMsg.trim());
    setDraftMsg('');
  };

  const handleSavPhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSavPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavSubmit = async (e: React.FormEvent, quickPrompt?: string) => {
    e.preventDefault();
    const messageToSend = (quickPrompt ?? savDraft).trim();
    if (!messageToSend || savSending) return;
    setSavSending(true);
    setSavApiError('');
    const photo = savPhotoPreview || undefined;
    if (!quickPrompt) setSavDraft('');
    setSavPhotoPreview('');

    const result = await onSendSavAiMessage(activeOrder.id, messageToSend, photo);
    if (result.error) {
      setSavApiError(result.error);
    }
    setSavSending(false);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 text-[#14213D]">
      {/* DISCRETE POST-ORDER CLIENT PWA INSTALL BANNER */}
      {!pwaBannerDismissed && (
        <div className="mb-5 rounded-[18px] ios-surface-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Smartphone className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.75} />
            <span>
              <strong>Suivez vos livraisons &amp; Drops en 1 clic :</strong> ajoutez l’application
              LIGN à votre écran d’accueil.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton appLabel="LIGN" startPath="/" />
            <button
              type="button"
              onClick={() => setPwaBannerDismissed(true)}
              aria-label="Masquer la bannière d’installation"
              className="w-8 h-8 rounded-full bg-[#14213D]/[0.06] hover:bg-[#14213D]/[0.12] text-[#3A4966] hover:text-[#14213D] flex items-center justify-center lign-transition"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}

      {/* ONE-TIME CLIENT RECOVERY KEY BANNER */}
      {clientRecoveryKey && (
        <div className="mb-5 rounded-[18px] border border-[#14213D]/25 ios-surface-card px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <p className="font-mono-tabular font-bold uppercase text-[#14213D] inline-flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
              Clé de récupération Client (affichage unique)
            </p>
            <p className="text-[#3A4966]">
              Conservez cette clé pour réinitialiser votre mot de passe si besoin :{' '}
              <code className="font-mono-tabular font-extrabold text-[#14213D] px-2 py-0.5 rounded-[8px] bg-[#F5F0E6] border border-[#14213D]/20">
                {clientRecoveryKey}
              </code>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(clientRecoveryKey);
                  setCopiedClientKey(true);
                  window.setTimeout(() => setCopiedClientKey(false), 2500);
                } catch {
                  // ignore
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] text-xs font-semibold rounded-[10px] lign-transition"
            >
              {copiedClientKey ? (
                <>
                  <Check className="w-3 h-3" strokeWidth={2} />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" strokeWidth={1.6} />
                  Copier
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setClientRecoveryKey(null)}
              className="px-3 py-1.5 rounded-[10px] border border-[#14213D]/15 bg-[#F5F0E6]/80 text-xs font-semibold text-[#14213D] lign-transition"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* TOP BAR: CONNECTED NUMBER + PERSONAL ORDERS SWITCHER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#14213D]/10 mb-6 sm:mb-8">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-[#15803D]">
              <UserCheck className="w-3.5 h-3.5" strokeWidth={1.6} />
              {connectedPhone}
            </span>
            <button
              type="button"
              onClick={() => {
                setShowPasswordPanel((v) => !v);
                setClientPwdErr('');
                setClientPwdMsg('');
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-4"
            >
              <KeyRound className="w-3 h-3" strokeWidth={1.5} />
              {clientSession ? 'Modifier mon mot de passe' : 'Définir un mot de passe'}
            </button>
            <button
              type="button"
              onClick={onDisconnectPhone}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-4"
            >
              <LogOut className="w-3 h-3" strokeWidth={1.5} />
              Déconnexion
            </button>
          </div>
          {showPasswordPanel && (
            <form
              onSubmit={handleConnectedClientPasswordSubmit}
              className="mt-3 p-4 rounded-[18px] ios-surface-card grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs max-w-2xl"
            >
              {clientSession && (
                <div>
                  <label className="block font-semibold mb-1">Mot de passe actuel</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={curClientPwd}
                    onChange={(e) => setCurClientPwd(e.target.value)}
                    className="w-full px-3 py-2 rounded-[10px] border border-[#14213D]/14 bg-[#F5F0E6]/90"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold mb-1">Nouveau (min. 8 car.)</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newClientPwd}
                  onChange={(e) => setNewClientPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#14213D]/14 bg-[#F5F0E6]/90"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Confirmer</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmNewClientPwd}
                  onChange={(e) => setConfirmNewClientPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] border border-[#14213D]/14 bg-[#F5F0E6]/90"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={clientPwdBusy}
                className="px-3.5 py-2 bg-[#14213D] text-[#F5F1E8] font-semibold rounded-[10px] disabled:opacity-50 lign-transition"
              >
                {clientPwdBusy ? 'Validation…' : 'Enregistrer'}
              </button>
              {(clientPwdErr || clientPwdMsg) && (
                <p
                  className={`sm:col-span-4 font-semibold ${
                    clientPwdErr ? 'text-[#DC2626]' : 'text-[#15803D]'
                  }`}
                >
                  {clientPwdErr || clientPwdMsg}
                </p>
              )}
            </form>
          )}
          <h1 className="lign-text-h1 font-extrabold tracking-[-0.02em] text-[#14213D] mt-1.5">
            Suivi &amp; SAV — #{activeOrder.id}
          </h1>
          <p className="text-xs text-[#3A4966] mt-1">
            {activeOrder.customerName} · {activeOrder.commune} ({activeOrder.landmark})
            {activeOrder.paidByThirdParty && (
              <span className="ml-2 font-semibold text-[#15803D]">
                · Réglé par {activeOrder.payerName || 'un proche'}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {userOrders.map((order) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelectOrder(order.id)}
              className={`px-3.5 py-2 font-mono-tabular text-xs font-semibold rounded-[12px] border lign-transition whitespace-nowrap ${
                order.id === activeOrder.id
                  ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_4px_12px_-4px_rgba(20,33,61,0.35)]'
                  : 'ios-surface-card text-[#14213D] hover:border-[#14213D]/35'
              }`}
            >
              #{order.id}
            </button>
          ))}
          {storeCreditFcfa > 0 && (
            <div className="px-3.5 py-2 rounded-[12px] border border-[#15803D]/30 bg-[#15803D]/[0.07] text-xs font-mono-tabular font-bold text-[#15803D]">
              Avoir : {formatFCFA(storeCreditFcfa)}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* LEFT 7 COLS: TIMELINE, DUAL PIN+QR HANDOFF, PAYMENT, RATING & SAV ACTIONS */}
        <div className="lg:col-span-7 space-y-6">
          {/* STATUS & PROGRESS */}
          <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#3A4966]">Statut en temps réel</p>
                <p className={`text-base font-bold mt-0.5 ${meta.colorClass}`}>{meta.label}</p>
              </div>
              <span className="font-mono-tabular text-xs font-semibold text-[#3A4966]">
                {activeOrder.wave === 'VAGUE_11H00' ? 'Vague 11h00 GMT' : 'Vague 15h30 GMT'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {['Scellé Dépôt', 'Tournée Abidjan', 'Remise PIN + QR'].map((label, idx) => {
                const reached = idx <= meta.stepIndex;
                return (
                  <div key={label} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full lign-transition ${
                        reached ? 'bg-[#14213D]' : 'bg-[#14213D]/15'
                      }`}
                    />
                    <p
                      className={`text-[11px] font-medium ${
                        reached ? 'text-[#14213D]' : 'text-[#5A6780]'
                      }`}
                    >
                      0{idx + 1}. {label}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#14213D]/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[#3A4966]">Livreur Flotte Interne</p>
                <p className="font-semibold text-[#14213D] mt-0.5">{activeOrder.courierName}</p>
                <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                  {activeOrder.courierVehicle}
                </p>
              </div>
              <div>
                <p className="text-[#3A4966]">Transaction Électronique</p>
                <p className="font-semibold text-[#14213D] mt-0.5">
                  {activeOrder.paymentProvider} · {activeOrder.providerTxId}
                </p>
                <p className="font-mono-tabular text-[11px] text-[#15803D]">
                  Encaissé : {formatFCFA(activeOrder.amountPaidFcfa)} · Livraison offerte
                </p>
              </div>
            </div>
          </div>

          {/* 70% TRY-ON BALANCE PAYMENT CARD */}
          {activeOrder.amountDueFcfa > 0 && activeOrder.status !== 'FAILED_ABSENT' && (
            <div className="rounded-[22px] border border-[#B45309]/35 ios-surface-card p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono-tabular text-xs font-bold text-[#B45309]">
                    ESSAI LIGN 30/70 ZERO-TOUCH · SOLDE EN ATTENTE
                  </p>
                  <h2 className="lign-text-h2 font-bold text-[#14213D] mt-1">
                    Régler le solde 70 % : {formatFCFA(activeOrder.amountDueFcfa)}
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-1 leading-relaxed">
                    Dès que la paire vous convient (15 min d’essayage), réglez le solde 70 % pour
                    déverrouiller votre Code PIN et votre QR Code de remise.
                  </p>
                </div>
                <CreditCard className="w-6 h-6 text-[#B45309] shrink-0" strokeWidth={1.6} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PROVIDERS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setBalanceProvider(p)}
                    className={`py-2.5 px-2.5 text-xs font-semibold rounded-[12px] border lign-transition ${
                      balanceProvider === p
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_4px_12px_-4px_rgba(20,33,61,0.35)]'
                        : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  playLignLockSound();
                  onPayTryOnBalance(activeOrder.id, balanceProvider);
                }}
                className="w-full min-h-[48px] py-3.5 px-5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold font-mono-tabular rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.4)] lign-transition"
              >
                SOLDER {formatFCFA(activeOrder.amountDueFcfa)} VIA {balanceProvider.toUpperCase()}{' '}
                &amp; DÉVERROUILLER PIN + QR
              </button>
            </div>
          )}

          {/* FAILED_ABSENT REDELIVERY MODULE */}
          {activeOrder.status === 'FAILED_ABSENT' && (
            <div className="rounded-[22px] border border-[#B45309]/35 ios-surface-card p-5 sm:p-6 space-y-3">
              <p className="font-mono-tabular text-xs font-bold text-[#B45309]">
                PROTOCOLE ABSENCE · FAILED_ABSENT
              </p>
              <p className="text-xs text-[#3A4966] leading-relaxed">
                Passage horodaté à {activeOrder.absenceProof?.timestamp} ({activeOrder.absenceProof?.gps}
                ). Colis sécurisé au dépôt Cocody.
              </p>
              <button
                type="button"
                onClick={() => {
                  playLignLockSound();
                  onPayRedeliveryFee(activeOrder.id);
                }}
                className="px-5 py-3 bg-[#14213D] text-[#F5F1E8] text-xs font-bold font-mono-tabular rounded-[13px] hover:bg-[#0D172B] lign-transition"
              >
                REPROGRAMMER LA LIVRAISON — FORFAIT 1 500 FCFA (WAVE)
              </button>
            </div>
          )}

          {/* DOUBLE VALIDATION HANDOFF CARD (STEP 1 PIN + STEP 2 DYNAMIC QR + SHORT BACKUP CODE) */}
          <div className="rounded-[24px] border border-white/10 bg-[#14213D] text-[#F5F1E8] p-5 sm:p-6 space-y-5 shadow-[0_18px_40px_-14px_rgba(20,33,61,0.5)]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/12">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#22C55E]" strokeWidth={1.75} />
                <span className="font-mono-tabular text-xs font-bold tracking-wide">
                  DOUBLE VALIDATION DE REMISE (PIN + QR)
                </span>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#CBD5E1]">
                {activeOrder.status === 'DELIVERED_OTP'
                  ? `Validé · ${activeOrder.qrVerifiedAt || activeOrder.otpValidatedAt}`
                  : canRevealHandoffCodes
                    ? 'Solde dû : 0 FCFA'
                    : 'Verrouillé jusqu’à Solde 0 FCFA'}
              </span>
            </div>

            {canRevealHandoffCodes ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                {/* STEP 1: 4-DIGIT SECRET PIN */}
                <div className="sm:col-span-6 space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-bold text-[#22C55E]">
                    <span>ÉTAPE 1 · CODE SECRET PIN</span>
                    {activeOrder.otpStepVerified && <span>✓ VÉRIFIÉ</span>}
                  </div>
                  <p className="lign-text-otp text-white tracking-[0.22em]">
                    {activeOrder.otpCode}
                  </p>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    Dictez ces 4 chiffres au livreur uniquement en sa présence physique après
                    vérification du scellé LIGN — ABJ.
                  </p>
                  {activeOrder.smsOfflineFallbackUsed && (
                    <div className="mt-2 p-2.5 rounded-[12px] border border-[#F59E0B]/60 bg-[#F59E0B]/10 text-[11px] text-[#F59E0B] font-mono-tabular">
                      Mode Secours SMS GSM activé · Code SMS : {activeOrder.smsOfflineOtpCode}
                    </div>
                  )}
                </div>

                {/* STEP 2: DYNAMIC QR CODE + 4-CHAR BACKUP SHORT CODE */}
                <div className="sm:col-span-6 flex flex-col items-center sm:items-end gap-2.5">
                  <div className="bg-white p-3.5 rounded-[18px] shadow-[0_8px_24px_-6px_rgba(0,0,0,0.35)] text-[#14213D] flex flex-col items-center">
                    <svg
                      viewBox="0 0 21 21"
                      className="w-32 h-32"
                      role="img"
                      aria-label={`QR Code dynamique de remise pour ${activeOrder.id}`}
                    >
                      <rect width="21" height="21" fill="#FFFFFF" />
                      {qrMatrix.map((row, r) =>
                        row.map((cell, c) =>
                          cell ? (
                            <rect
                              key={`${r}-${c}`}
                              x={c}
                              y={r}
                              width={1}
                              height={1}
                              fill="#14213D"
                            />
                          ) : null
                        )
                      )}
                    </svg>
                    <p className="font-mono-tabular text-[10px] font-bold text-[#14213D] mt-2">
                      ÉTAPE 2 · SCAN LIVREUR
                    </p>
                    <p className="font-mono-tabular text-xs font-extrabold text-[#15803D] tracking-[0.2em] mt-0.5">
                      SECOURS : {shortCode}
                    </p>
                  </div>
                  <p className="text-[10px] text-[#CBD5E1] text-center sm:text-right max-w-[200px]">
                    Écran fissuré ? Communiquez le code court 4 car. ({shortCode}) après le PIN.
                  </p>
                </div>
              </div>
            ) : (
              <div className="py-3 flex items-center gap-3 text-xs text-[#CBD5E1]">
                <Lock className="w-4 h-4 text-[#F59E0B] shrink-0" strokeWidth={1.6} />
                <span>
                  Votre Code PIN et votre QR Code dynamique se débloquent automatiquement dès que
                  le solde dû atteint 0 FCFA.
                </span>
              </div>
            )}
          </div>

          {/* CLIENT 5-STAR RATING OF COURIER (ONCE DELIVERED) */}
          {activeOrder.status === 'DELIVERED_OTP' && (
            <div className="rounded-[22px] border border-[#15803D]/35 ios-surface-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#15803D]">
                  Qualité de Livraison · Flotte LIGN
                </p>
                {activeOrder.clientRating ? (
                  <div className="mt-1 space-y-1">
                    <p className="text-sm font-bold text-[#14213D] flex items-center gap-1.5">
                      <span>Note attribuée à {activeOrder.courierName} :</span>
                      <span className="font-mono-tabular text-[#B45309]">
                        {activeOrder.clientRating.score} / 5 ★
                      </span>
                    </p>
                    {activeOrder.clientRating.criteria.length > 0 && (
                      <p className="text-xs text-[#3A4966]">
                        {activeOrder.clientRating.criteria.join(' · ')}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm font-semibold text-[#14213D] mt-1">
                    Comment s’est passée votre remise avec {activeOrder.courierName} ?
                  </p>
                )}
              </div>

              {!activeOrder.clientRating && (
                <button
                  type="button"
                  onClick={() => setRatingModalOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold rounded-[13px] whitespace-nowrap shrink-0 lign-transition"
                >
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" strokeWidth={1.5} />
                  Noter le livreur (5★)
                </button>
              )}
            </div>
          )}

          {/* ARTICLES IN ORDER */}
          <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-bold text-[#14213D] flex items-center gap-2">
              <Package className="w-4 h-4" strokeWidth={1.6} />
              Contenu du colis scellé
            </h2>
            {activeOrder.items.map((item) => (
              <div
                key={item.cartKey}
                className="flex items-center gap-3.5 p-3 rounded-[16px] bg-[#EFE8DC]/85 border border-[#14213D]/10"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 rounded-[10px] object-cover papier-mache-surface shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#14213D] truncate">
                    {item.product.name}
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                    {item.product.sku} · Taille {item.size}
                    {item.backupSize ? ` + Secours ${item.backupSize}` : ''} · Qté {item.quantity}
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-[#14213D] shrink-0">
                  {formatFCFA(item.product.priceFcfa * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* SAV 48H & +10% STORE CREDIT PORTAL */}
          <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#14213D] flex items-center gap-2">
                <RefreshCw className="w-4 h-4" strokeWidth={1.6} />
                Portail SAV — Échange 48h ou Avoir Boutique +10 %
              </h2>
              <span className="font-mono-tabular text-[11px] text-[#15803D] font-semibold">
                Automatisé
              </span>
            </div>

            {activeOrder.savTicket ? (
              <div className="p-4 rounded-[16px] border border-[#15803D]/35 bg-[#15803D]/[0.06] space-y-1.5 text-xs">
                <p className="font-mono-tabular font-bold text-[#15803D] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={1.6} />
                  Ticket {activeOrder.savTicket.id} · {activeOrder.savTicket.status}
                </p>
                <p className="text-[#14213D]">{activeOrder.savTicket.note}</p>
                {activeOrder.savTicket.creditAmountFcfa > 0 && (
                  <p className="font-mono-tabular font-bold text-[#14213D]">
                    Avoir crédité : {formatFCFA(activeOrder.savTicket.creditAmountFcfa)} (utilisable
                    immédiatement sur lign.ci)
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  type="text"
                  value={savNote}
                  onChange={(e) => setSavNote(e.target.value)}
                  placeholder="Motif ou taille souhaitée (ex : Échange taille 42 → 43, article neuf scellé)"
                  className="w-full px-3.5 py-2.5 text-xs rounded-[12px] bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/14 focus:border-[#14213D]/50 outline-none lign-transition"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestSav(
                        activeOrder.id,
                        'EXCHANGE_48H',
                        savNote.trim() || 'Demande d’échange de taille gratuit sous 48h ouvrables.'
                      )
                    }
                    className="py-3 px-4 rounded-[13px] border border-[#14213D]/25 bg-[#F5F0E6]/80 text-[#14213D] hover:bg-[#14213D]/[0.06] text-xs font-semibold lign-transition"
                  >
                    Échange de taille gratuit (48h)
                  </button>

                  {activeOrder.status === 'REFUSED_AFTER_TRYON' ? (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestSav(
                          activeOrder.id,
                          'TRYON_DEPOSIT_CREDIT',
                          'Conversion de l’acompte 30 % en Avoir Boutique valable 60 jours.'
                        )
                      }
                      className="py-3 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[13px] lign-transition"
                    >
                      Convertir acompte 30 % en Avoir ({formatFCFA(activeOrder.amountPaidFcfa)})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestSav(
                          activeOrder.id,
                          'STORE_CREDIT_PLUS_10',
                          savNote.trim() || 'Option Avoir Boutique bonifié +10 % (valable 6 mois).'
                        )
                      }
                      className="py-3 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[13px] lign-transition"
                    >
                      Avoir Boutique +10 % ({formatFCFA(Math.round(activeOrder.totalFcfa * 1.1))})
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT 5 COLS: SWITCHABLE PERSISTENT AI SAV & COURIER CHAT */}
        <div className="lg:col-span-5">
          <div className="rounded-[24px] ios-surface-card overflow-hidden flex flex-col h-[560px] lg:h-[680px]">
            {/* iOS Segmented Tab Header */}
            <div className="p-2 border-b border-[#14213D]/10 ios-glass-bar">
              <div className="grid grid-cols-2 gap-1 p-1 ios-segmented-tray">
                <button
                  type="button"
                  onClick={() => setRightTab('sav_ai')}
                  className={`py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 lign-transition ${
                    rightTab === 'sav_ai' ? 'ios-segmented-active' : 'ios-segmented-idle'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Assistant SAV IA
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('livreur')}
                  className={`py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 lign-transition ${
                    rightTab === 'livreur' ? 'ios-segmented-active' : 'ios-segmented-idle'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Chat Livreur
                </button>
              </div>
            </div>

            {rightTab === 'sav_ai' ? (
              <>
                <div className="px-4 py-3 border-b border-[#14213D]/10 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#14213D] flex items-center gap-1.5">
                      <Bot className="w-4 h-4 text-[#15803D]" strokeWidth={1.75} />
                      SAV IA Persistant · #{activeOrder.id}
                    </p>
                    <p className="text-[11px] text-[#3A4966]">
                      Historique conservé &amp; synchronisé avec l’Admin LIGN
                    </p>
                  </div>
                  {currentSavConv?.needsHumanEscalation && (
                    <span className="font-mono-tabular text-[10px] font-bold text-[#B45309]">
                      ESCALADE HUMAINE
                    </span>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 papier-mache-bg">
                  {(!currentSavConv || currentSavConv.messages.length === 0) && (
                    <div className="p-4 rounded-[18px] ios-surface-card text-xs space-y-2.5">
                      <p className="font-semibold text-[#14213D]">
                        Bonjour {activeOrder.customerName}, je suis l’assistant SAV LIGN.
                      </p>
                      <p className="text-[#3A4966] leading-relaxed">
                        Posez une question sur votre commande #{activeOrder.id}, joignez une photo
                        en cas de défaut ou demandez un calcul d’Avoir +10 % (
                        {formatFCFA(Math.round(activeOrder.totalFcfa * 1.1))}).
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {[
                          'Comment faire un échange de taille sous 48h ?',
                          'Calcule mon Avoir Boutique +10 %',
                          'Je souhaite parler à un conseiller humain',
                        ].map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            disabled={savSending}
                            onClick={(e) => handleSavSubmit(e, prompt)}
                            className="px-3 py-1.5 rounded-full border border-[#14213D]/14 bg-[#F5F0E6]/90 hover:border-[#14213D]/40 text-[11px] font-medium text-left lign-transition"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentSavConv?.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'CLIENT' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[86%] px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.sender === 'CLIENT'
                            ? 'bg-[#14213D] text-[#F5F1E8] rounded-[18px] rounded-br-[6px]'
                            : msg.sender === 'ADMIN'
                              ? 'bg-[#15803D] text-white rounded-[18px] rounded-bl-[6px]'
                              : 'ios-surface-card text-[#14213D] rounded-[18px] rounded-bl-[6px]'
                        }`}
                      >
                        {msg.photoUrl && (
                          <img
                            src={msg.photoUrl}
                            alt="Preuve photo SAV"
                            className="w-full max-h-40 rounded-[12px] object-cover mb-2 border border-white/20"
                          />
                        )}
                        <p>{msg.text}</p>
                      </div>
                      <span className="font-mono-tabular text-[10px] text-[#3A4966] mt-1 px-1">
                        {msg.sender === 'CLIENT'
                          ? 'Vous'
                          : msg.sender === 'ADMIN'
                            ? 'Conseiller Admin LIGN'
                            : 'Assistant SAV IA'}{' '}
                        · {msg.timestamp}
                      </span>
                    </div>
                  ))}

                  {savSending && (
                    <div className="flex items-start">
                      <div className="px-3.5 py-2.5 rounded-[18px] rounded-bl-[6px] ios-surface-card text-xs font-mono-tabular text-[#3A4966]">
                        Analyse de votre dossier #{activeOrder.id}...
                      </div>
                    </div>
                  )}

                  {savApiError && (
                    <div className="p-3 rounded-[14px] border border-[#DC2626]/35 bg-[#DC2626]/[0.06] text-[11px] text-[#991B1B] flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                      <span>{savApiError}</span>
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleSavSubmit}
                  className="p-3 border-t border-[#14213D]/10 ios-glass-bar space-y-2"
                >
                  {savPhotoPreview && (
                    <div className="flex items-center justify-between gap-2 p-2 rounded-[12px] bg-[#EFE8DC]/90 border border-[#14213D]/10">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={savPhotoPreview}
                          alt="Aperçu photo SAV"
                          className="w-8 h-8 rounded-[8px] object-cover shrink-0"
                        />
                        <span className="text-[11px] truncate">Photo preuve prête à l’envoi</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSavPhotoPreview('')}
                        className="w-7 h-7 rounded-full hover:bg-[#14213D]/[0.08] text-[#3A4966] hover:text-[#14213D] flex items-center justify-center"
                      >
                        <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSavPhotoPick}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Joindre une photo SAV"
                      className="w-10 h-10 rounded-full border border-[#14213D]/14 bg-[#F5F0E6]/90 hover:border-[#14213D]/35 text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
                    >
                      <ImagePlus className="w-4 h-4" strokeWidth={1.6} />
                    </button>
                    <input
                      type="text"
                      value={savDraft}
                      onChange={(e) => setSavDraft(e.target.value)}
                      placeholder="Écrire au SAV IA (échange, avoir, défaut)…"
                      className="flex-1 px-4 py-2.5 text-xs rounded-full bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/14 focus:border-[#14213D]/45 outline-none lign-transition"
                    />
                    <button
                      type="submit"
                      disabled={savSending || !savDraft.trim()}
                      aria-label="Envoyer au SAV IA"
                      className="w-10 h-10 rounded-full bg-[#14213D] hover:bg-[#0D172B] disabled:opacity-45 text-[#F5F1E8] flex items-center justify-center shrink-0 lign-transition"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-[#14213D]/10 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold text-[#14213D] flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.6} />
                      {activeOrder.courierName}
                    </h2>
                    <p className="text-[11px] text-[#3A4966] mt-0.5">
                      {isChatLocked
                        ? `Lecture seule (ARTCI · H+15 min)`
                        : 'Canal sécurisé · Numéro masqué'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isChatLocked}
                    onClick={() => setMaskedCallActive((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-[#14213D]/25 bg-[#F5F0E6]/80 text-[11px] font-semibold disabled:opacity-40 hover:bg-[#14213D] hover:text-[#F5F1E8] lign-transition"
                  >
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.6} />
                    {maskedCallActive ? 'Relais #ABJ actif' : 'Appel masqué'}
                  </button>
                </div>

                {maskedCallActive && !isChatLocked && (
                  <div className="px-4 py-2 bg-[#14213D] text-[#F5F1E8] font-mono-tabular text-[11px] flex items-center justify-between">
                    <span>Relais vocal masqué LIGN connecté (Zéro partage numéro)</span>
                    <button
                      type="button"
                      onClick={() => setMaskedCallActive(false)}
                      className="underline text-[#F59E0B]"
                    >
                      Raccrocher
                    </button>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto p-4 space-y-3 papier-mache-bg">
                  {activeOrder.chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.sender === 'CLIENT'
                          ? 'items-end'
                          : msg.sender === 'SYSTEM'
                            ? 'items-center'
                            : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed ${
                          msg.sender === 'CLIENT'
                            ? 'bg-[#14213D] text-[#F5F1E8] rounded-[18px] rounded-br-[6px]'
                            : msg.sender === 'SYSTEM'
                              ? 'bg-[#EFE8DC]/90 border border-[#14213D]/10 text-[#3A4966] text-center rounded-[14px]'
                              : 'ios-surface-card text-[#14213D] rounded-[18px] rounded-bl-[6px]'
                        }`}
                      >
                        <p>{msg.text}</p>
                      </div>
                      <span className="font-mono-tabular text-[10px] text-[#3A4966] mt-1 px-1">
                        {msg.sender} · {msg.timestamp}
                      </span>
                    </div>
                  ))}
                </div>

                {isChatLocked ? (
                  <div className="p-4 border-t border-[#14213D]/10 bg-[#EFE8DC]/85 text-xs text-[#3A4966] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.6} />
                    <span>
                      Conversation verrouillée (ARTCI). Utilisez l’onglet Assistant SAV IA pour
                      toute demande après-vente.
                    </span>
                  </div>
                ) : (
                  <form
                    onSubmit={handleChatSubmit}
                    className="p-3 border-t border-[#14213D]/10 ios-glass-bar flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder="Indiquer un repère ou message au livreur…"
                      className="flex-1 px-4 py-2.5 text-xs rounded-full bg-[#F5F0E6]/90 focus:bg-[#FAF6EE] border border-[#14213D]/14 focus:border-[#14213D]/45 outline-none lign-transition"
                    />
                    <button
                      type="submit"
                      aria-label="Envoyer le message"
                      className="w-10 h-10 rounded-full bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] flex items-center justify-center shrink-0 lign-transition"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* CLIENT -> COURIER 5-STAR RATING MODAL */}
      <RatingFiveStarsModal
        isOpen={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        title={`Évaluer ${activeOrder.courierName}`}
        subtitle={`Commande #${activeOrder.id} · ${activeOrder.courierVehicle}`}
        criteriaOptions={[
          'Ponctualité',
          'Courtoisie',
          'Colis scellé intact',
          'Respect Zéro Espèces',
        ]}
        onSubmit={(payload) => onRateCourier(activeOrder.id, payload)}
      />
    </div>
  );
};
