import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Delete,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageSquareWarning,
  PackageCheck,
  QrCode,
  ScanLine,
  ShieldAlert,
  Star,
  Upload,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Courier, Order, PaymentProvider } from '../types/lign';
import {
  AuthSession,
  changeOwnPassword,
  fetchAuthStatus,
  loginWithPassword,
  setupAccountPassword,
} from '../utils/authClient';
import { generateShortBackupCode } from '../utils/qrCodeSvg';
import { formatFCFA, playKeypadTick, playLignLockSound } from '../utils/sonicBranding';
import { PasswordResetPanel } from './PasswordResetPanel';
import { RatingFiveStarsModal } from './RatingFiveStarsModal';

interface LivreurPwaViewProps {
  orders: Order[];
  couriers: Courier[];
  connectedCourierId: string;
  livreurSession?: AuthSession | null;
  onConnectCourier: (courierId: string, session: AuthSession) => void;
  onDisconnectCourier: () => void;
  activeOrderId: string;
  onSelectOrder: (orderId: string) => void;
  onToggleSeal: (orderId: string) => void;
  onToggleDepotPackages: (orderId: string) => void;
  onStartTryOn: (orderId: string) => void;
  onClientScanQrPay70: (orderId: string, provider: PaymentProvider) => void;
  onVerifyPinStep: (orderId: string, enteredOtp: string) => boolean;
  onCompleteQrHandoff: (orderId: string, scannedOrShortCode: string) => boolean;
  onTriggerOfflineSmsOtp: (orderId: string) => string | null;
  onCompleteOfflineSmsHandoff: (orderId: string, smsCode: string) => boolean;
  onRefuseOrder: (
    orderId: string,
    reason: 'REFUSED_AFTER_TRYON' | 'REFUSED_DEFECT_AT_DOOR',
    payload: { boxesReturnedIntact?: boolean; defectPhotoUrl?: string; note?: string }
  ) => void;
  onMarkAbsent: (orderId: string, gps: string, landmarkNote: string) => void;
  onRateClient: (
    orderId: string,
    payload: { score: number; criteria: string[]; comment: string }
  ) => void;
}

function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export const LivreurPwaView: React.FC<LivreurPwaViewProps> = ({
  orders,
  couriers,
  connectedCourierId,
  livreurSession,
  onConnectCourier,
  onDisconnectCourier,
  activeOrderId,
  onSelectOrder,
  onToggleSeal,
  onToggleDepotPackages,
  onStartTryOn,
  onClientScanQrPay70,
  onVerifyPinStep,
  onCompleteQrHandoff,
  onTriggerOfflineSmsOtp,
  onCompleteOfflineSmsHandoff,
  onRefuseOrder,
  onMarkAbsent,
  onRateClient,
}) => {
  const [identifierInput, setIdentifierInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [selectedCourierForAuth, setSelectedCourierForAuth] = useState<Courier | null>(null);
  const [authStep, setAuthStep] = useState<'identify' | 'setup' | 'login' | 'reset'>('identify');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [newRecoveryKey, setNewRecoveryKey] = useState<string | null>(null);
  const [copiedRecoveryKey, setCopiedRecoveryKey] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [confirmNextPwd, setConfirmNextPwd] = useState('');
  const [changePwdMsg, setChangePwdMsg] = useState('');
  const [changePwdErr, setChangePwdErr] = useState('');
  const [changePwdBusy, setChangePwdBusy] = useState(false);

  const connectedCourier = useMemo(
    () => couriers.find((c) => c.id === connectedCourierId) || null,
    [couriers, connectedCourierId]
  );

  // Strictly personal orders for the connected courier only
  const personalOrders = useMemo(() => {
    if (!connectedCourier) return [];
    return orders.filter(
      (o) =>
        o.courierId === connectedCourier.id ||
        o.courierName.toLowerCase() === connectedCourier.fullName.toLowerCase()
    );
  }, [orders, connectedCourier]);

  const activeOrder =
    personalOrders.find((o) => o.id === activeOrderId) || personalOrders[0] || null;

  const [otpInput, setOtpInput] = useState('');
  const [otpFeedback, setOtpFeedback] = useState<'idle' | 'error' | 'pin_ok'>('idle');
  const [manualShortCodeMode, setManualShortCodeMode] = useState(false);
  const [shortCodeInput, setShortCodeInput] = useState('');
  const [qrError, setQrError] = useState('');
  const [smsCodeInput, setSmsCodeInput] = useState('');
  const [smsError, setSmsError] = useState('');

  const [tryOnSecondsLeft, setTryOnSecondsLeft] = useState<number>(900); // 15:00
  const [absenceSecondsLeft, setAbsenceSecondsLeft] = useState<number>(600);
  const [absenceTimerActive, setAbsenceTimerActive] = useState<boolean>(false);
  const [absencePhotoTaken, setAbsencePhotoTaken] = useState<boolean>(false);

  // Strict Refusal Qualification modal
  const [refusalModalOpen, setRefusalModalOpen] = useState(false);
  const [refusalType, setRefusalType] = useState<'REFUSED_AFTER_TRYON' | 'REFUSED_DEFECT_AT_DOOR'>(
    'REFUSED_AFTER_TRYON'
  );
  const [boxesIntactChecked, setBoxesIntactChecked] = useState(false);
  const [defectPhotoUrl, setDefectPhotoUrl] = useState('');
  const [defectNote, setDefectNote] = useState('');
  const [refusalError, setRefusalError] = useState('');
  const defectPhotoRef = useRef<HTMLInputElement | null>(null);

  // Reciprocal 5-Star Client Rating Modal
  const [clientRatingModalOpen, setClientRatingModalOpen] = useState(false);

  useEffect(() => {
    setOtpInput('');
    setOtpFeedback('idle');
    setManualShortCodeMode(false);
    setShortCodeInput('');
    setQrError('');
    setSmsCodeInput('');
    setSmsError('');
    setAbsenceTimerActive(false);
    setAbsenceSecondsLeft(600);
    setAbsencePhotoTaken(false);
    setTryOnSecondsLeft(900);
    setRefusalModalOpen(false);
    setBoxesIntactChecked(false);
    setDefectPhotoUrl('');
    setDefectNote('');
    setRefusalError('');
  }, [activeOrder?.id]);

  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'TRYON_IN_PROGRESS') return;
    const id = window.setInterval(() => {
      setTryOnSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeOrder?.status]);

  useEffect(() => {
    if (!absenceTimerActive) return;
    const id = window.setInterval(() => {
      setAbsenceSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [absenceTimerActive]);

  const matchCourierByInput = (raw: string): Courier | null => {
    const queryLower = raw.trim().toLowerCase();
    const queryDigits = normalizeDigits(raw);
    return (
      couriers.find((c) => {
        const phoneDigits = normalizeDigits(c.phone);
        const phoneMatch =
          queryDigits.length >= 6 &&
          (phoneDigits === queryDigits ||
            phoneDigits.endsWith(queryDigits) ||
            queryDigits.endsWith(phoneDigits));
        const codeMatch = c.code.toLowerCase().includes(queryLower);
        const nameMatch = c.fullName.toLowerCase() === queryLower;
        return phoneMatch || codeMatch || nameMatch;
      }) || null
    );
  };

  const selectCourierForAuthFlow = async (courier: Courier) => {
    setLoginError('');
    setAuthBusy(true);
    setSelectedCourierForAuth(courier);
    setAuthPassword('');
    setAuthConfirmPassword('');
    try {
      const status = await fetchAuthStatus('livreur', courier.id);
      setAuthStep(status.hasAccount ? 'login' : 'setup');
    } catch {
      setLoginError('Impossible de vérifier le compte auprès du serveur.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCourierIdentify = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = identifierInput.trim();
    if (!raw) {
      setLoginError('Saisissez votre numéro de téléphone ou votre matricule flotte.');
      return;
    }
    const matched = matchCourierByInput(raw);
    if (!matched) {
      setLoginError(
        'Aucun livreur trouvé pour cet identifiant. Vérifiez votre numéro ou matricule enregistré dans Admin.'
      );
      return;
    }
    await selectCourierForAuthFlow(matched);
  };

  const handleCourierSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourierForAuth) return;
    setLoginError('');
    if (authPassword.length < 8) {
      setLoginError('Votre mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      setLoginError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await setupAccountPassword({
        role: 'livreur',
        identifier: selectedCourierForAuth.id,
        displayName: `${selectedCourierForAuth.fullName} (${selectedCourierForAuth.code})`,
        password: authPassword,
      });
      if (res.recoveryKey) {
        setNewRecoveryKey(res.recoveryKey);
      }
      setAuthPassword('');
      setAuthConfirmPassword('');
      setIdentifierInput('');
      setAuthStep('identify');
      onConnectCourier(selectedCourierForAuth.id, {
        token: res.token,
        role: res.role,
        subject: res.subject,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Erreur d’activation du mot de passe.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCourierPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourierForAuth) return;
    setLoginError('');
    if (!authPassword) {
      setLoginError('Saisissez votre mot de passe.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await loginWithPassword({
        role: 'livreur',
        identifier: selectedCourierForAuth.id,
        password: authPassword,
      });
      setAuthPassword('');
      setIdentifierInput('');
      setAuthStep('identify');
      onConnectCourier(selectedCourierForAuth.id, {
        token: res.token,
        role: res.role,
        subject: res.subject,
        displayName: res.displayName,
        expiresAt: res.expiresAt,
      });
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Mot de passe incorrect.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCourierChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!livreurSession) return;
    setChangePwdErr('');
    setChangePwdMsg('');
    if (nextPwd.length < 8) {
      setChangePwdErr('Le nouveau mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    if (nextPwd !== confirmNextPwd) {
      setChangePwdErr('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setChangePwdBusy(true);
    try {
      const res = await changeOwnPassword(livreurSession.token, {
        currentPassword: curPwd,
        newPassword: nextPwd,
      });
      setChangePwdMsg(res.message);
      if (res.recoveryKey) {
        setNewRecoveryKey(res.recoveryKey);
      }
      setCurPwd('');
      setNextPwd('');
      setConfirmNextPwd('');
    } catch (err) {
      setChangePwdErr(err instanceof Error ? err.message : 'Erreur lors de la modification.');
    } finally {
      setChangePwdBusy(false);
    }
  };

  // =========================================================================
  // PERSONAL COURIER AUTHENTICATION GATE (IDENTIFIANT + MOT DE PASSE + RESET)
  // =========================================================================
  if (!connectedCourier) {
    return (
      <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
          <div className="rounded-[26px] ios-surface-card p-5 sm:p-7 space-y-5">
            <div className="pb-4 border-b border-[#14213D]/10">
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                Livreur · Espace Personnel Terrain Sécurisé
              </p>
              <h1 className="lign-text-h1 font-extrabold text-[#14213D] mt-1">
                {authStep === 'reset'
                  ? 'Réinitialiser mon accès'
                  : authStep === 'setup'
                    ? 'Activer mon mot de passe'
                    : 'Connexion Livreur'}
              </h1>
            </div>

            {authStep === 'reset' ? (
              <PasswordResetPanel
                role="livreur"
                identifier={selectedCourierForAuth?.id || ''}
                identifierLabel={
                  selectedCourierForAuth
                    ? `${selectedCourierForAuth.fullName} (${selectedCourierForAuth.code})`
                    : undefined
                }
                editableIdentifier={!selectedCourierForAuth}
                identifierPlaceholder="Numéro ou matricule flotte (ex: Flotte LIGN #04)"
                onResolveIdentifier={(raw) => {
                  const found = matchCourierByInput(raw);
                  return found ? { id: found.id, label: `${found.fullName} (${found.code})` } : null;
                }}
                onBackToLogin={() => {
                  setAuthStep(selectedCourierForAuth ? 'login' : 'identify');
                  setLoginError('');
                }}
              />
            ) : authStep === 'setup' && selectedCourierForAuth ? (
              <form onSubmit={handleCourierSetupPassword} className="space-y-4">
                <div className="p-3.5 rounded-[14px] border border-[#14213D]/12 papier-mache-card flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#14213D]">{selectedCourierForAuth.fullName}</p>
                    <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                      {selectedCourierForAuth.code} · {selectedCourierForAuth.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourierForAuth(null);
                      setAuthStep('identify');
                      setLoginError('');
                    }}
                    className="text-[11px] font-semibold underline text-[#3A4966] hover:text-[#14213D]"
                  >
                    Changer
                  </button>
                </div>

                <p className="text-xs text-[#3A4966] leading-relaxed">
                  Première connexion sur cet espace : choisissez votre mot de passe personnel
                  (min. 8 caractères). Une clé de récupération unique vous sera remise.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#14213D] mb-1.5">
                    Nouveau mot de passe (min. 8 caractères)
                  </label>
                  <div className="relative">
                    <input
                      type={showAuthPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-3.5 pr-11 py-3 border border-[#14213D]/25 papier-mache-bg text-sm rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((v) => !v)}
                      aria-label={showAuthPassword ? 'Masquer' : 'Afficher'}
                      className="ios-no-scale absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/10 flex items-center justify-center text-[#3A4966]"
                    >
                      {showAuthPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14213D] mb-1.5">
                    Confirmer le mot de passe
                  </label>
                  <input
                    type={showAuthPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-3 border border-[#14213D]/20 papier-mache-bg text-sm rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    required
                  />
                </div>

                {loginError && <p className="text-xs font-semibold text-[#DC2626]">{loginError}</p>}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" strokeWidth={1.75} />
                  {authBusy ? 'Activation…' : 'Activer et ouvrir ma tournée'}
                </button>
              </form>
            ) : authStep === 'login' && selectedCourierForAuth ? (
              <form onSubmit={handleCourierPasswordLogin} className="space-y-4">
                <div className="p-3.5 rounded-[14px] border border-[#14213D]/12 papier-mache-card flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#14213D]">{selectedCourierForAuth.fullName}</p>
                    <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                      {selectedCourierForAuth.code} · {selectedCourierForAuth.phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourierForAuth(null);
                      setAuthStep('identify');
                      setLoginError('');
                    }}
                    className="text-[11px] font-semibold underline text-[#3A4966] hover:text-[#14213D]"
                  >
                    Changer
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="livreur-password"
                      className="block text-xs font-semibold text-[#14213D]"
                    >
                      Mot de passe Livreur
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthStep('reset');
                        setLoginError('');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-2"
                    >
                      <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                      Mot de passe oublié ?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="livreur-password"
                      type={showAuthPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-3.5 pr-11 py-3 border border-[#14213D]/25 papier-mache-bg text-sm rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAuthPassword((v) => !v)}
                      aria-label={showAuthPassword ? 'Masquer' : 'Afficher'}
                      className="ios-no-scale absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#14213D]/10 flex items-center justify-center text-[#3A4966]"
                    >
                      {showAuthPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                {loginError && <p className="text-xs font-semibold text-[#DC2626]">{loginError}</p>}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
                >
                  <UserCheck className="w-4 h-4" strokeWidth={1.75} />
                  {authBusy ? 'Connexion…' : 'Ouvrir mon espace livreur'}
                </button>
              </form>
            ) : (
              <>
                <p className="text-xs sm:text-sm text-[#3A4966] leading-relaxed">
                  Identifiez-vous avec votre numéro de téléphone ou matricule flotte puis saisissez
                  votre mot de passe personnel pour accéder à votre tournée.
                </p>

                <form onSubmit={handleCourierIdentify} className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="livreur-identifier"
                        className="block text-xs font-semibold text-[#14213D]"
                      >
                        Numéro de téléphone ou matricule flotte
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourierForAuth(null);
                          setAuthStep('reset');
                          setLoginError('');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3A4966] hover:text-[#14213D] underline underline-offset-2"
                      >
                        <KeyRound className="w-3 h-3" strokeWidth={1.5} />
                        Mot de passe oublié ?
                      </button>
                    </div>
                    <input
                      id="livreur-identifier"
                      type="text"
                      value={identifierInput}
                      onChange={(e) => {
                        setIdentifierInput(e.target.value);
                        if (loginError) setLoginError('');
                      }}
                      placeholder="Ex : +225 07 58 31 09 42 ou Flotte LIGN #04"
                      className="w-full px-3.5 py-3 border border-[#14213D]/25 papier-mache-bg text-sm font-mono-tabular rounded-[13px] focus:outline-none focus:border-[#14213D] focus:ring-2 focus:ring-[#14213D]/10"
                    />
                  </div>

                  {loginError && (
                    <p className="text-xs font-semibold text-[#B45309]">{loginError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] inline-flex items-center justify-center gap-2 lign-transition disabled:opacity-50"
                  >
                    <UserCheck className="w-4 h-4" strokeWidth={1.75} />
                    {authBusy ? 'Vérification…' : 'Continuer'}
                  </button>
                </form>

                <div className="pt-4 border-t border-[#14213D]/10 space-y-2.5">
                  <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                    Comptes livreurs enregistrés ({couriers.length})
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {couriers.map((c) => {
                      const assignedCount = orders.filter(
                        (o) =>
                          o.courierId === c.id ||
                          o.courierName.toLowerCase() === c.fullName.toLowerCase()
                      ).length;
                      const approval = c.approvalStatus || 'APPROVED';
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => void selectCourierForAuthFlow(c)}
                          className="text-left p-3.5 border border-[#14213D]/15 papier-mache-card hover:border-[#14213D]/45 hover:bg-[#DDD3C2] rounded-[15px] lign-transition"
                        >
                          <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px] font-bold text-[#14213D]">
                            <span>{c.code}</span>
                            <span
                              className={
                                approval === 'PENDING'
                                  ? 'text-[#B45309]'
                                  : approval === 'SUSPENDED' || c.status === 'SUSPENDU'
                                    ? 'text-[#DC2626]'
                                    : 'text-[#15803D]'
                              }
                            >
                              {approval === 'PENDING'
                                ? 'EN ATTENTE'
                                : approval === 'SUSPENDED' || c.status === 'SUSPENDU'
                                  ? 'SUSPENDU'
                                  : `${assignedCount} course${assignedCount > 1 ? 's' : ''}`}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-[#14213D] mt-1">{c.fullName}</p>
                          <p className="font-mono-tabular text-[11px] text-[#3A4966] mt-0.5">
                            {c.phone} · {(c.ratingAvg ?? 5).toFixed(1)}★
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // APPROVAL GOVERNANCE LOCK SCREEN (PENDING / SUSPENDED)
  // =========================================================================
  const approvalStatus = connectedCourier.approvalStatus || 'APPROVED';
  if (approvalStatus !== 'APPROVED' || connectedCourier.status === 'SUSPENDU') {
    const isPending = approvalStatus === 'PENDING' && connectedCourier.status !== 'SUSPENDU';
    return (
      <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
        <div className="max-w-[640px] mx-auto px-4 sm:px-6 py-10 sm:py-16">
          <div className="rounded-[26px] ios-surface-card p-6 sm:p-8 space-y-5 text-center">
            <Lock className="w-10 h-10 mx-auto text-[#B45309]" strokeWidth={1.5} />
            <p className="font-mono-tabular text-xs font-bold uppercase text-[#B45309]">
              {isPending ? 'STATUT : EN ATTENTE D’APPROBATION ADMIN' : 'COMPTE FLOTTE SUSPENDU'}
            </p>
            <h1 className="lign-text-h1 font-extrabold text-[#14213D]">
              {connectedCourier.fullName} ({connectedCourier.code})
            </h1>
            <p className="text-xs sm:text-sm text-[#3A4966] leading-relaxed">
              {isPending
                ? 'Votre dossier livreur et la signature de votre Charte Zero-Touch doivent être validés par un administrateur LIGN (onglet Livreurs → Approuver) avant l’ouverture de votre tournée.'
                : 'Votre accès terrain est temporairement suspendu. Contactez le responsable Flotte LIGN à Cocody.'}
            </p>
            <button
              type="button"
              onClick={onDisconnectCourier}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] lign-transition"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
              Changer de compte livreur
            </button>
          </div>
        </div>
      </div>
    );
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleDigit = (digit: string) => {
    if (!activeOrder || activeOrder.amountDueFcfa > 0 || activeOrder.otpStepVerified) {
      return;
    }
    if (otpInput.length >= 4) return;
    playKeypadTick();
    setOtpFeedback('idle');
    setOtpInput((prev) => prev + digit);
  };

  const handleBackspace = () => {
    playKeypadTick();
    setOtpFeedback('idle');
    setOtpInput((prev) => prev.slice(0, -1));
  };

  const handleSubmitPinStep = () => {
    if (!activeOrder || otpInput.length !== 4) return;
    const ok = onVerifyPinStep(activeOrder.id, otpInput);
    if (ok) {
      playLignLockSound();
      setOtpFeedback('pin_ok');
      setOtpInput('');
    } else {
      setOtpFeedback('error');
    }
  };

  const handleCompleteQrScan = (code: string) => {
    if (!activeOrder) return;
    const ok = onCompleteQrHandoff(activeOrder.id, code);
    if (ok) {
      playLignLockSound();
      setQrError('');
      setShortCodeInput('');
    } else {
      setQrError('Code QR ou code court de secours invalide. Vérifiez sur l’écran du client.');
    }
  };

  const handleCompleteSmsOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    const ok = onCompleteOfflineSmsHandoff(activeOrder.id, smsCodeInput.trim());
    if (ok) {
      playLignLockSound();
      setSmsError('');
      setSmsCodeInput('');
    } else {
      setSmsError(
        `Code SMS 6 chiffres incorrect (code envoyé : ${activeOrder.smsOfflineOtpCode}).`
      );
    }
  };

  const handleDefectPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDefectPhotoUrl(reader.result);
        setRefusalError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleConfirmRefusal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    if (refusalType === 'REFUSED_AFTER_TRYON' && !boxesIntactChecked) {
      setRefusalError(
        'Confirmez physiquement que la boîte principale et la pointure de secours sont restituées intactes.'
      );
      return;
    }
    if (refusalType === 'REFUSED_DEFECT_AT_DOOR' && !defectPhotoUrl) {
      setRefusalError('Une photo preuve du défaut constaté est obligatoire pour ouvrir le SAV.');
      return;
    }
    onRefuseOrder(activeOrder.id, refusalType, {
      boxesReturnedIntact: boxesIntactChecked,
      defectPhotoUrl: defectPhotoUrl || undefined,
      note: defectNote.trim() || undefined,
    });
    setRefusalModalOpen(false);
  };

  const isClosed =
    activeOrder?.status === 'DELIVERED_OTP' ||
    activeOrder?.status === 'REFUSED_AFTER_TRYON' ||
    activeOrder?.status === 'REFUSED_DEFECT_AT_DOOR' ||
    activeOrder?.status === 'FAILED_ABSENT';

  const expectedQrToken =
    activeOrder?.deliveryQrToken || (activeOrder ? `LIGN-QR-${activeOrder.id}` : '');
  const expectedShortCode =
    activeOrder?.deliveryShortCode || (activeOrder ? generateShortBackupCode(activeOrder.id) : '');

  return (
    <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* One-time Recovery Key Banner */}
        {newRecoveryKey && (
          <div className="mb-5 rounded-[20px] ios-surface-card border border-[#14213D]/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <p className="font-mono-tabular font-bold uppercase text-[#14213D] inline-flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                Clé de récupération personnelle (affichage unique)
              </p>
              <p className="text-[#3A4966]">
                Notez cette clé pour réinitialiser votre mot de passe en autonomie :{' '}
                <code className="font-mono-tabular font-extrabold text-[#14213D] px-2 py-0.5 rounded-[8px] papier-mache-card border border-[#14213D]/20">
                  {newRecoveryKey}
                </code>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newRecoveryKey);
                    setCopiedRecoveryKey(true);
                    window.setTimeout(() => setCopiedRecoveryKey(false), 2500);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#14213D] text-[#F5F1E8] text-xs font-semibold rounded-[10px]"
              >
                {copiedRecoveryKey ? (
                  <>
                    <Check className="w-3 h-3" strokeWidth={2} />
                    Copié
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" strokeWidth={1.5} />
                    Copier
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setNewRecoveryKey(null)}
                className="px-3 py-1.5 border border-[#14213D]/20 text-xs font-semibold text-[#14213D] rounded-[10px]"
              >
                Fermer
              </button>
            </div>
          </div>
        )}

        {/* PERSONAL COURIER HEADER + DASHBOARD METRICS */}
        <div className="rounded-[24px] ios-surface-card p-4 sm:p-6 space-y-4 mb-6 sm:mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="font-mono-tabular text-[11px] sm:text-xs font-bold uppercase text-[#3A4966]">
                Livreur Approuvé · {connectedCourier.code} · {connectedCourier.vehicle} ·{' '}
                {connectedCourier.zone.replace('_', ' ')}
              </p>
              <h1 className="lign-text-h1 font-extrabold text-[#14213D] mt-1">
                Tournée de {connectedCourier.fullName}
              </h1>
              <p className="font-mono-tabular text-xs text-[#3A4966] mt-1">
                {connectedCourier.phone} ·{' '}
                {connectedCourier.wave === 'VAGUE_11H00' ? 'Vague 11h00 GMT' : 'Vague 15h30 GMT'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-mono-tabular">
              <span className="px-3 py-2 rounded-[11px] border border-[#B45309]/40 bg-[#B45309]/8 text-[#B45309] font-bold">
                ZÉRO ESPÈCES STRICT
              </span>
              <span className="px-3 py-2 rounded-[11px] papier-mache-card border border-[#14213D]/12">
                Retour dépôt &lt; 18h30
              </span>
              {livreurSession && (
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePwd((v) => !v);
                    setChangePwdErr('');
                    setChangePwdMsg('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 papier-mache-bg hover:border-[#14213D] text-[#14213D] font-bold rounded-[12px] lign-transition"
                >
                  <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Mot de passe
                </button>
              )}
              <button
                type="button"
                onClick={onDisconnectCourier}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/30 papier-mache-bg hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] font-bold rounded-[12px] lign-transition"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                Déconnexion
              </button>
            </div>
          </div>

          {showChangePwd && livreurSession && (
            <form
              onSubmit={handleCourierChangePassword}
              className="pt-3 border-t border-[#14213D]/10 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Mot de passe actuel</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={curPwd}
                  onChange={(e) => setCurPwd(e.target.value)}
                  className="w-full px-3 py-2 border border-[#14213D]/20 papier-mache-bg rounded-[11px] focus:outline-none focus:border-[#14213D]"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Nouveau (min. 8 car.)</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={nextPwd}
                  onChange={(e) => setNextPwd(e.target.value)}
                  className="w-full px-3 py-2 border border-[#14213D]/20 papier-mache-bg rounded-[11px] focus:outline-none focus:border-[#14213D]"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Confirmer</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmNextPwd}
                  onChange={(e) => setConfirmNextPwd(e.target.value)}
                  className="w-full px-3 py-2 border border-[#14213D]/20 papier-mache-bg rounded-[11px] focus:outline-none focus:border-[#14213D]"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={changePwdBusy}
                className="px-3.5 py-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[11px] disabled:opacity-50"
              >
                {changePwdBusy ? 'Enregistrement…' : 'Mettre à jour'}
              </button>
              {(changePwdErr || changePwdMsg) && (
                <p
                  className={`sm:col-span-4 font-semibold ${
                    changePwdErr ? 'text-[#DC2626]' : 'text-[#15803D]'
                  }`}
                >
                  {changePwdErr || changePwdMsg}
                </p>
              )}
            </form>
          )}

          {/* 4 Personal Performance KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-[#14213D]/10">
            <div className="p-3.5 rounded-[16px] papier-mache-card border border-[#14213D]/10">
              <p className="text-[10px] uppercase font-bold text-[#3A4966]">Courses du jour</p>
              <p className="font-mono-tabular text-base font-extrabold text-[#14213D] mt-0.5">
                {personalOrders.length} affectée{personalOrders.length > 1 ? 's' : ''}
              </p>
            </div>
            <div className="p-3.5 rounded-[16px] papier-mache-card border border-[#14213D]/10">
              <p className="text-[10px] uppercase font-bold text-[#3A4966]">Gains du jour</p>
              <p className="font-mono-tabular text-base font-extrabold text-[#15803D] mt-0.5">
                {formatFCFA(connectedCourier.dailyEarningsFcfa ?? 0)}
              </p>
            </div>
            <div className="p-3.5 rounded-[16px] papier-mache-card border border-[#14213D]/10">
              <p className="text-[10px] uppercase font-bold text-[#3A4966]">Note Moyenne</p>
              <p className="font-mono-tabular text-base font-extrabold text-[#B45309] mt-0.5 flex items-center gap-1">
                <span>{(connectedCourier.ratingAvg ?? 5).toFixed(1)} / 5</span>
                <Star className="w-3.5 h-3.5 fill-[#B45309] text-[#B45309]" strokeWidth={1.5} />
              </p>
            </div>
            <div className="p-3.5 rounded-[16px] papier-mache-card border border-[#14213D]/10">
              <p className="text-[10px] uppercase font-bold text-[#3A4966]">SMS Hors-Ligne</p>
              <p className="font-mono-tabular text-base font-extrabold text-[#14213D] mt-0.5">
                {connectedCourier.offlineSmsUsageCount ?? 0} utilisé(s)
              </p>
            </div>
          </div>
        </div>

        {personalOrders.length === 0 || !activeOrder ? (
          <div className="rounded-[24px] ios-surface-card p-6 sm:p-8 text-center space-y-3">
            <p className="font-mono-tabular text-xs font-bold uppercase text-[#3A4966]">
              Bordereau personnel · 0 course affectée
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#14213D]">
              Aucune livraison en attente pour {connectedCourier.fullName}
            </h2>
            <p className="text-xs sm:text-sm text-[#3A4966] max-w-md mx-auto">
              Seules les courses qui vous sont personnellement attribuées depuis l’interface Admin
              apparaissent dans votre espace livreur.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* LEFT 5 COLS: PERSONAL MANIFEST & DEPOT LOADING CHECKLIST */}
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#14213D]">
                Mon Bordereau ({personalOrders.length} course{personalOrders.length > 1 ? 's' : ''})
              </h2>

              <div className="space-y-3">
                {personalOrders.map((order) => {
                  const selected = order.id === activeOrder.id;
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => onSelectOrder(order.id)}
                      className={`w-full text-left p-4 rounded-[18px] border lign-transition ${
                        selected
                          ? 'border-[#14213D] bg-[#14213D] text-[#F5F1E8] shadow-[0_8px_20px_rgba(20,33,61,0.2)]'
                          : 'ios-surface-card text-[#14213D] hover:bg-[#DDD3C2]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-tabular text-xs font-bold">
                        <span>#{order.id}</span>
                        <span>
                          {order.amountDueFcfa === 0
                            ? 'SOLDE 0 FCFA'
                            : `DÛ ${formatFCFA(order.amountDueFcfa)}`}
                        </span>
                      </div>
                      <p className="text-sm font-bold mt-1.5">{order.customerName}</p>
                      <p
                        className={`text-xs mt-0.5 ${
                          selected ? 'text-[#F5F1E8]/80' : 'text-[#3A4966]'
                        }`}
                      >
                        {order.commune} · {order.landmark}
                      </p>
                      <div className="mt-2 pt-2 border-t border-current/15 flex items-center justify-between text-[11px] font-mono-tabular">
                        <span>{order.isTryOn3070 ? 'ESSAI 30/70' : 'PAYÉ 100 %'}</span>
                        <span>{order.status}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* DEPOT CHECKLIST: SEAL + BOXES */}
              <div className="rounded-[22px] ios-surface-card p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-[#14213D]" strokeWidth={1.5} />
                  <h3 className="text-sm font-bold">Checklist Chargement Dépôt Cocody</h3>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => onToggleDepotPackages(activeOrder.id)}
                    className={`w-full px-3.5 py-2.5 text-left font-mono-tabular text-xs font-bold rounded-[13px] border flex items-center justify-between gap-2 lign-transition ${
                      activeOrder.depotPackagesChecked
                        ? 'bg-[#15803D] text-white border-[#15803D] shadow-[0_4px_12px_rgba(21,128,61,0.22)]'
                        : 'papier-mache-bg text-[#14213D] border-[#14213D]/20 hover:border-[#14213D]/50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CheckSquare className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                      Colis principal
                      {activeOrder.items.some((i) => i.backupSize)
                        ? ` + Boîte secours EU ${activeOrder.items.find((i) => i.backupSize)?.backupSize}`
                        : ''}
                    </span>
                    <span>{activeOrder.depotPackagesChecked ? 'CHARGÉ ✓' : 'COCHER'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSeal(activeOrder.id)}
                    className={`w-full px-3.5 py-2.5 text-left font-mono-tabular text-xs font-bold rounded-[13px] border flex items-center justify-between gap-2 lign-transition ${
                      activeOrder.sealVerified
                        ? 'bg-[#15803D] text-white border-[#15803D] shadow-[0_4px_12px_rgba(21,128,61,0.22)]'
                        : 'papier-mache-bg text-[#14213D] border-[#14213D]/20 hover:border-[#14213D]/50'
                    }`}
                  >
                    <span>Scellé « LIGN — ABJ » intact</span>
                    <span>{activeOrder.sealVerified ? 'INTACT ✓' : 'VÉRIFIER'}</span>
                  </button>
                </div>

                <div className="p-3.5 rounded-[14px] bg-[#14213D] text-[#F5F1E8] font-mono-tabular text-[11px]">
                  LIGN — ABJ | SCELLÉ DE SÉCURITÉ | NE PAS ACCEPTER SI BRISÉ
                  <div className="mt-1 opacity-80">
                    SKU: {activeOrder.items.map((i) => `${i.product.sku}-${i.size}`).join(', ')}
                    {activeOrder.items.some((i) => i.backupSize)
                      ? ` + SECOURS EU ${activeOrder.items.find((i) => i.backupSize)?.backupSize}`
                      : ''}
                  </div>
                </div>

                <div className="flex items-start gap-2 text-xs text-[#B45309] font-medium">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>
                    Charte Livreur : zéro espèces, double validation PIN + QR obligatoire devant le
                    client.
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT 7 COLS: ACTIVE DELIVERY EXECUTION */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-[24px] ios-surface-card p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#14213D]/12">
                  <div>
                    <p className="font-mono-tabular text-xs font-bold text-[#3A4966]">
                      COURSE ACTIVE #{activeOrder.id} · {activeOrder.whatsapp}
                    </p>
                    <h2 className="lign-text-h1 font-extrabold mt-1">{activeOrder.customerName}</h2>
                    <p className="text-xs sm:text-sm font-medium mt-1 flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <span>
                        {activeOrder.commune} — {activeOrder.landmark}
                      </span>
                    </p>
                  </div>
                  <div className="text-left sm:text-right font-mono-tabular">
                    <p className="text-xs text-[#3A4966]">MONTANT DÛ</p>
                    <p
                      className={`text-xl sm:text-2xl font-bold ${
                        activeOrder.amountDueFcfa === 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                      }`}
                    >
                      {formatFCFA(activeOrder.amountDueFcfa)}
                    </p>
                  </div>
                </div>

                {/* TRY-ON 30/70 (15 MIN TIMER) */}
                {activeOrder.amountDueFcfa > 0 && !isClosed && (
                  <div className="rounded-[20px] border border-[#B45309]/45 papier-mache-bg p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono-tabular text-xs font-bold text-[#B45309]">
                          PROTOCOLE ESSAI 30/70 ZERO-TOUCH (15 MIN)
                        </p>
                        <p className="text-sm font-bold text-[#14213D] mt-0.5">
                          Encaisser le solde 70 % ({formatFCFA(activeOrder.amountDueFcfa)}) par QR
                          Marchand avant PIN + QR
                        </p>
                      </div>
                      {activeOrder.status === 'TRYON_IN_PROGRESS' && (
                        <div className="px-3.5 py-2 rounded-[12px] bg-[#14213D] text-[#F5F1E8] font-mono-tabular text-base font-bold flex items-center gap-1.5 shrink-0">
                          <Clock className="w-4 h-4 text-[#F59E0B]" strokeWidth={1.5} />
                          {formatTimer(tryOnSecondsLeft)}
                        </div>
                      )}
                    </div>

                    {activeOrder.status !== 'TRYON_IN_PROGRESS' ? (
                      <button
                        type="button"
                        onClick={() => onStartTryOn(activeOrder.id)}
                        className="w-full min-h-[54px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-bold text-sm rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] lign-transition"
                      >
                        Démarrer l’essayage encadré (15 min max)
                      </button>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5 rounded-[18px] ios-surface-card p-4 flex flex-col items-center text-center">
                          <QrCode className="w-24 h-24 text-[#14213D]" strokeWidth={1.25} />
                          <p className="font-mono-tabular text-[11px] font-bold mt-2">
                            QR MARCHAND LIGN CI
                          </p>
                          <p className="font-mono-tabular text-xs text-[#B45309] font-bold">
                            {formatFCFA(activeOrder.amountDueFcfa)}
                          </p>
                        </div>

                        <div className="sm:col-span-7 space-y-3">
                          <button
                            type="button"
                            onClick={() => {
                              playLignLockSound();
                              onClientScanQrPay70(activeOrder.id, 'Wave');
                            }}
                            className="w-full min-h-[52px] px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-bold text-xs sm:text-sm rounded-[14px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] lign-transition"
                          >
                            Simuler Scan Client QR (Wave 70 % OK)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRefusalType('REFUSED_AFTER_TRYON');
                              setRefusalModalOpen(true);
                            }}
                            className="w-full min-h-[52px] px-4 papier-mache-surface border border-[#14213D]/25 text-[#14213D] hover:bg-[#DDD3C2] font-bold text-xs sm:text-sm rounded-[14px] flex items-center justify-center gap-2 lign-transition"
                          >
                            <XCircle className="w-4 h-4" strokeWidth={1.5} />
                            Qualifier un Refus / Retour (Essai ou Défaut)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* =========================================================
                    2-STEP DOUBLE VALIDATION PROTOCOL (STEP 1 PIN -> STEP 2 QR)
                    + OFFLINE GSM SMS FALLBACK (SINGLE USE)
                    ========================================================= */}
                {!isClosed && (
                  <div
                    className={`rounded-[20px] border p-4 sm:p-5 space-y-5 ${
                      activeOrder.amountDueFcfa > 0
                        ? 'border-[#14213D]/12 papier-mache-card opacity-70'
                        : 'border-[#14213D]/20 papier-mache-bg'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#14213D]/10">
                      <div className="flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-[#14213D]" strokeWidth={1.75} />
                        <p className="font-mono-tabular text-xs font-bold text-[#14213D]">
                          DOUBLE VALIDATION REMISE : ÉTAPE 1 PIN → ÉTAPE 2 QR
                        </p>
                      </div>
                      <span
                        className={`font-mono-tabular text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          activeOrder.otpStepVerified
                            ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D]'
                            : 'border-[#14213D]/20 text-[#3A4966]'
                        }`}
                      >
                        {activeOrder.otpStepVerified ? 'ÉTAPE 1 PIN OK ✓' : 'ÉTAPE 1/2'}
                      </span>
                    </div>

                    {/* STEP 1: PIN KEYPAD */}
                    {!activeOrder.otpStepVerified ? (
                      <div className="space-y-4">
                        <p className="text-xs text-[#3A4966]">
                          {activeOrder.amountDueFcfa > 0
                            ? 'Pavé verrouillé : encaissez d’abord le solde 70 % par QR Code.'
                            : `Étape 1 : saisissez le Code PIN 4 chiffres dicté par le client (test : ${activeOrder.otpCode}).`}
                        </p>

                        <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-xs sm:max-w-sm mx-auto py-1">
                          {[0, 1, 2, 3].map((idx) => (
                            <div
                              key={idx}
                              className="h-[60px] sm:h-[68px] rounded-[16px] border border-[#14213D]/22 papier-mache-surface shadow-[inset_0_1px_2px_rgba(20,33,61,0.06)] flex items-center justify-center lign-text-otp text-[#14213D]"
                            >
                              {otpInput[idx] || '·'}
                            </div>
                          ))}
                        </div>

                        {otpFeedback === 'error' && (
                          <p className="text-center text-xs font-bold text-[#B45309]">
                            Code PIN incorrect. Attendu :{' '}
                            <span className="font-mono-tabular">{activeOrder.otpCode}</span>.
                          </p>
                        )}

                        <div className="grid grid-cols-3 gap-2.5 max-w-xs sm:max-w-sm mx-auto">
                          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
                            <button
                              key={n}
                              type="button"
                              disabled={activeOrder.amountDueFcfa > 0}
                              onClick={() => handleDigit(n)}
                              className="min-h-[54px] border border-[#14213D]/15 papier-mache-surface shadow-[0_2px_6px_rgba(20,33,61,0.06)] hover:bg-[#DDD3C2] active:bg-[#14213D] active:text-[#F5F1E8] font-mono-tabular text-lg font-bold rounded-[16px] disabled:cursor-not-allowed lign-transition"
                            >
                              {n}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={activeOrder.amountDueFcfa > 0}
                            onClick={() => setOtpInput('')}
                            className="min-h-[54px] border border-[#14213D]/15 papier-mache-card hover:bg-[#DDD3C2] text-xs font-bold rounded-[16px] lign-transition"
                          >
                            EFFACER
                          </button>
                          <button
                            type="button"
                            disabled={activeOrder.amountDueFcfa > 0}
                            onClick={() => handleDigit('0')}
                            className="min-h-[54px] border border-[#14213D]/15 papier-mache-surface shadow-[0_2px_6px_rgba(20,33,61,0.06)] hover:bg-[#DDD3C2] font-mono-tabular text-lg font-bold rounded-[16px] lign-transition"
                          >
                            0
                          </button>
                          <button
                            type="button"
                            disabled={activeOrder.amountDueFcfa > 0}
                            onClick={handleBackspace}
                            aria-label="Effacer dernier chiffre"
                            className="min-h-[54px] border border-[#14213D]/15 papier-mache-card hover:bg-[#DDD3C2] flex items-center justify-center rounded-[16px] lign-transition"
                          >
                            <Delete className="w-5 h-5" strokeWidth={1.5} />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={activeOrder.amountDueFcfa > 0 || otpInput.length !== 4}
                          onClick={handleSubmitPinStep}
                          className="w-full min-h-[54px] bg-[#14213D] hover:bg-[#0D172B] disabled:opacity-50 text-[#F5F1E8] font-bold text-xs sm:text-sm rounded-[15px] shadow-[0_6px_16px_rgba(20,33,61,0.18)] flex items-center justify-center gap-2 lign-transition"
                        >
                          <Check className="w-5 h-5" strokeWidth={1.5} />
                          Valider Étape 1 (PIN) &amp; Débloquer Scan QR
                        </button>
                      </div>
                    ) : (
                      /* STEP 2: QR SCANNER + 4-CHAR BACKUP SHORT CODE */
                      <div className="space-y-4">
                        <div className="p-3.5 rounded-[14px] border border-[#15803D]/35 bg-[#15803D]/10 text-xs font-semibold text-[#15803D]">
                          Étape 1 PIN vérifiée ✓ — Scannez maintenant le QR Code dynamique sur le
                          téléphone du client pour clôturer définitivement la livraison.
                        </div>

                        {!manualShortCodeMode ? (
                          <div className="rounded-[22px] bg-[#14213D] text-[#F5F1E8] p-5 text-center space-y-4 shadow-[0_12px_28px_rgba(20,33,61,0.22)]">
                            <div className="w-40 h-40 mx-auto rounded-[20px] border-2 border-[#22C55E] flex flex-col items-center justify-center relative">
                              <ScanLine
                                className="w-16 h-16 text-[#22C55E] animate-pulse"
                                strokeWidth={1.5}
                              />
                              <span className="font-mono-tabular text-[10px] text-[#CBD5E1] mt-2">
                                CAMÉRA QR ACTIVE
                              </span>
                            </div>
                            <p className="font-mono-tabular text-[11px] text-[#CBD5E1]">
                              Jeton attendu : {expectedQrToken}
                            </p>
                            <button
                              type="button"
                              onClick={() => handleCompleteQrScan(expectedQrToken)}
                              className="w-full py-3.5 px-4 bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold font-mono-tabular rounded-[14px] lign-transition"
                            >
                              SIMULER SCAN CAMÉRA QR CLIENT &amp; CLÔTURER
                            </button>
                          </div>
                        ) : (
                          <div className="p-4 rounded-[18px] ios-surface-card space-y-3">
                            <p className="text-xs font-bold text-[#14213D]">
                              Saisie manuelle du code court de secours (4 caractères)
                            </p>
                            <p className="text-[11px] text-[#3A4966]">
                              À utiliser si l’écran du client est fissuré ou illisible (code attendu
                              : <strong className="font-mono-tabular">{expectedShortCode}</strong>).
                            </p>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={4}
                                value={shortCodeInput}
                                onChange={(e) => {
                                  setShortCodeInput(e.target.value.toUpperCase());
                                  setQrError('');
                                }}
                                placeholder="Ex: 7K9P"
                                className="flex-1 px-3 py-2.5 border border-[#14213D]/25 papier-mache-bg font-mono-tabular text-base font-bold uppercase tracking-[0.25em] rounded-[12px] focus:outline-none focus:border-[#14213D]"
                              />
                              <button
                                type="button"
                                disabled={shortCodeInput.trim().length < 4}
                                onClick={() => handleCompleteQrScan(shortCodeInput.trim())}
                                className="px-4 py-2.5 bg-[#15803D] disabled:opacity-50 text-white text-xs font-bold rounded-[12px]"
                              >
                                Valider
                              </button>
                            </div>
                          </div>
                        )}

                        {qrError && <p className="text-xs font-bold text-[#DC2626]">{qrError}</p>}

                        <button
                          type="button"
                          onClick={() => {
                            setManualShortCodeMode((prev) => !prev);
                            setQrError('');
                          }}
                          className="text-xs font-semibold text-[#14213D] underline underline-offset-4"
                        >
                          {manualShortCodeMode
                            ? '← Revenir au scanner caméra QR'
                            : 'Écran client fissuré ? Saisir le code court de secours (4 car.)'}
                        </button>
                      </div>
                    )}

                    {/* RED EMERGENCY OFFLINE GSM SMS FALLBACK (STRICTLY 1 USE PER ORDER) */}
                    {activeOrder.amountDueFcfa === 0 && (
                      <div className="pt-4 border-t border-[#14213D]/10 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="text-xs">
                            <p className="font-bold text-[#DC2626] flex items-center gap-1.5">
                              <MessageSquareWarning className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                              Secours Client Sans Connexion Internet (SMS GSM)
                            </p>
                            <p className="text-[11px] text-[#3A4966] mt-0.5">
                              Envoi d’un SMS OTP 6 chiffres (usage unique audité côté Admin).
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(activeOrder.smsOfflineFallbackUsed)}
                            onClick={() => onTriggerOfflineSmsOtp(activeOrder.id)}
                            className="px-3.5 py-2 bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold rounded-[11px] whitespace-nowrap shrink-0"
                          >
                            {activeOrder.smsOfflineFallbackUsed
                              ? 'SMS OTP déjà envoyé (1/1)'
                              : 'Envoyer SMS OTP'}
                          </button>
                        </div>

                        {activeOrder.smsOfflineFallbackUsed && activeOrder.smsOfflineOtpCode && (
                          <form
                            onSubmit={handleCompleteSmsOtp}
                            className="p-3.5 rounded-[16px] border border-[#DC2626]/40 bg-[#DC2626]/6 space-y-2.5"
                          >
                            <p className="text-xs font-semibold text-[#991B1B]">
                              SMS GSM envoyé au {activeOrder.whatsapp} · Code 6 chiffres (test) :{' '}
                              <span className="font-mono-tabular font-extrabold">
                                {activeOrder.smsOfflineOtpCode}
                              </span>
                            </p>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={6}
                                value={smsCodeInput}
                                onChange={(e) => {
                                  setSmsCodeInput(e.target.value.replace(/\D/g, ''));
                                  setSmsError('');
                                }}
                                placeholder="Code SMS 6 chiffres"
                                className="flex-1 px-3 py-2 border border-[#DC2626]/40 papier-mache-surface font-mono-tabular text-sm font-bold tracking-[0.2em] rounded-[11px] focus:outline-none focus:border-[#DC2626]"
                              />
                              <button
                                type="submit"
                                disabled={smsCodeInput.length !== 6}
                                className="px-4 py-2 bg-[#DC2626] disabled:opacity-50 text-white text-xs font-bold rounded-[11px]"
                              >
                                Clôturer via SMS
                              </button>
                            </div>
                            {smsError && (
                              <p className="text-[11px] font-bold text-[#DC2626]">{smsError}</p>
                            )}
                          </form>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* CLOSED ORDER BANNER + RECIPROCAL 5-STAR CLIENT RATING */}
                {isClosed && (
                  <div className="rounded-[20px] border border-[#15803D]/40 papier-mache-bg p-5 sm:p-6 space-y-4">
                    <div className="text-center space-y-1.5">
                      <p className="font-mono-tabular text-xs font-bold text-[#15803D]">
                        COURSE CLÔTURÉE · {activeOrder.status}
                      </p>
                      <p className="text-sm sm:text-base font-bold text-[#14213D]">
                        {activeOrder.status === 'DELIVERED_OTP'
                          ? `Remise certifiée (${activeOrder.smsOfflineFallbackUsed ? 'SMS GSM' : 'Double PIN+QR'}) à ${activeOrder.qrVerifiedAt || activeOrder.otpValidatedAt}.`
                          : activeOrder.status === 'REFUSED_DEFECT_AT_DOOR'
                            ? 'Refus défaut qualifié avec photo preuve · Ticket SAV prioritaire transmis à l’Admin.'
                            : activeOrder.status === 'REFUSED_AFTER_TRYON'
                              ? 'Boîtes principale + secours vérifiées intactes · Retour dépôt Cocody avant 18h30.'
                              : 'Constat FAILED_ABSENT enregistré avec preuve GPS & photo. Retour dépôt requis.'}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#14213D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs">
                        <p className="font-bold text-[#14213D]">
                          Notation Réciproque du Client ({activeOrder.customerName})
                        </p>
                        {activeOrder.courierRating ? (
                          <p className="text-[#15803D] font-mono-tabular font-bold mt-0.5">
                            Note enregistrée : {activeOrder.courierRating.score} / 5 ★ (
                            {activeOrder.courierRating.criteria.join(', ')})
                          </p>
                        ) : (
                          <p className="text-[#3A4966] mt-0.5">
                            Un client noté &lt; 3,0★ passe automatiquement en prépaiement 100 %.
                          </p>
                        )}
                      </div>
                      {!activeOrder.courierRating && (
                        <button
                          type="button"
                          onClick={() => setClientRatingModalOpen(true)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold rounded-[13px] whitespace-nowrap shrink-0"
                        >
                          <Star
                            className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]"
                            strokeWidth={1.5}
                          />
                          Noter le client (5★)
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* DEFECT / REFUSAL QUICK TRIGGER FOR FULL-PAID ORDERS TOO */}
                {!isClosed && activeOrder.amountDueFcfa === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRefusalType('REFUSED_DEFECT_AT_DOOR');
                      setRefusalModalOpen(true);
                    }}
                    className="w-full py-3 px-4 border border-[#DC2626]/40 text-[#DC2626] hover:bg-[#DC2626]/6 text-xs font-bold rounded-[14px] flex items-center justify-center gap-2 lign-transition"
                  >
                    <XCircle className="w-4 h-4" strokeWidth={1.5} />
                    Signaler un défaut constaté à la porte (Photo obligatoire → SAV)
                  </button>
                )}

                {/* FAILED_ABSENT PROTOCOL */}
                {!isClosed && (
                  <div className="rounded-[20px] border border-[#14213D]/15 papier-mache-card p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-[#B45309]" strokeWidth={1.5} />
                        <h3 className="text-xs font-bold uppercase">
                          Protocole Absence Client (FAILED_ABSENT)
                        </h3>
                      </div>
                      {absenceTimerActive && (
                        <span className="font-mono-tabular text-xs font-bold text-[#B45309]">
                          Attente : {formatTimer(absenceSecondsLeft)}
                        </span>
                      )}
                    </div>

                    {!absenceTimerActive ? (
                      <button
                        type="button"
                        onClick={() => setAbsenceTimerActive(true)}
                        className="w-full min-h-[52px] papier-mache-surface border border-[#14213D]/25 text-[#14213D] hover:bg-[#DDD2BF] font-bold text-xs sm:text-sm rounded-[14px] lign-transition"
                      >
                        Signaler Absence — Lancer Timer 10 min &amp; GPS
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <p className="font-mono-tabular text-xs text-[#3A4966]">
                          GPS horodaté : 5.3600° N, 3.9876° W ({activeOrder.commune})
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setAbsencePhotoTaken(true)}
                            className={`min-h-[52px] px-4 border font-bold text-xs rounded-[14px] flex items-center justify-center gap-2 lign-transition ${
                              absencePhotoTaken
                                ? 'bg-[#15803D] text-white border-[#15803D]'
                                : 'papier-mache-surface border-[#14213D]/25'
                            }`}
                          >
                            <Camera className="w-4 h-4" strokeWidth={1.5} />
                            {absencePhotoTaken
                              ? 'Photo Façade Horodatée ✓'
                              : 'Capturer Photo Repère'}
                          </button>
                          <button
                            type="button"
                            disabled={!absencePhotoTaken}
                            onClick={() =>
                              onMarkAbsent(
                                activeOrder.id,
                                '5.3600° N, 3.9876° W',
                                `Façade vérifiée — ${activeOrder.landmark}`
                              )
                            }
                            className="min-h-[52px] px-4 bg-[#14213D] hover:bg-[#0D172B] disabled:opacity-50 text-[#F5F1E8] font-bold text-xs rounded-[14px] lign-transition"
                          >
                            Clôturer FAILED_ABSENT
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STRICT REFUSAL QUALIFICATION MODAL (iOS Sheet) */}
      {refusalModalOpen && activeOrder && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setRefusalModalOpen(false)}
        >
          <div
            className="w-full max-w-lg papier-mache-surface rounded-t-[28px] sm:rounded-[26px] ios-sheet-shadow ios-sheet-enter overflow-hidden max-h-[92dvh] flex flex-col text-[#14213D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="ios-grabber" />
            </div>
            <div className="ios-glass-bar px-5 sm:px-6 py-3.5 border-b border-[#14213D]/10 shrink-0">
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#B45309]">
                Qualification Stricte de Retour · #{activeOrder.id}
              </p>
              <h3 className="text-base font-extrabold mt-0.5">Sélectionner le motif exact</h3>
            </div>

            <form
              onSubmit={handleConfirmRefusal}
              className="p-5 sm:p-6 pb-safe overflow-y-auto space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRefusalType('REFUSED_AFTER_TRYON');
                    setRefusalError('');
                  }}
                  className={`p-3.5 text-left border rounded-[15px] lign-transition ${
                    refusalType === 'REFUSED_AFTER_TRYON'
                      ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_6px_16px_rgba(20,33,61,0.18)]'
                      : 'papier-mache-bg border-[#14213D]/15'
                  }`}
                >
                  <span className="block font-mono-tabular font-bold">REFUSED_AFTER_TRYON</span>
                  <span className="block text-[11px] opacity-80 mt-0.5">
                    Taille / coupe non retenue après essai 15 min
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRefusalType('REFUSED_DEFECT_AT_DOOR');
                    setRefusalError('');
                  }}
                  className={`p-3.5 text-left border rounded-[15px] lign-transition ${
                    refusalType === 'REFUSED_DEFECT_AT_DOOR'
                      ? 'bg-[#DC2626] text-white border-[#DC2626] shadow-[0_6px_16px_rgba(220,38,38,0.22)]'
                      : 'papier-mache-bg border-[#14213D]/15'
                  }`}
                >
                  <span className="block font-mono-tabular font-bold">REFUSED_DEFECT_AT_DOOR</span>
                  <span className="block text-[11px] opacity-80 mt-0.5">
                    Défaut produit constaté à la porte (Photo obligatoire)
                  </span>
                </button>
              </div>

              {refusalType === 'REFUSED_AFTER_TRYON' ? (
                <label className="flex items-start gap-2.5 p-3.5 rounded-[15px] border border-[#14213D]/20 papier-mache-card cursor-pointer">
                  <input
                    type="checkbox"
                    checked={boxesIntactChecked}
                    onChange={(e) => setBoxesIntactChecked(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#14213D]"
                  />
                  <span className="font-semibold leading-relaxed">
                    Je confirme physiquement que la boîte principale et la boîte de secours (si
                    30/70) sont restituées neuves, complètes et intactes.
                  </span>
                </label>
              ) : (
                <div className="space-y-3 p-3.5 rounded-[16px] border border-[#DC2626]/35 papier-mache-bg">
                  <p className="font-semibold text-[#DC2626]">
                    Preuve photographique obligatoire du défaut (ouvre automatiquement un ticket SAV
                    prioritaire Admin) :
                  </p>
                  <input
                    ref={defectPhotoRef}
                    type="file"
                    accept="image/*"
                    onChange={handleDefectPhotoUpload}
                    className="hidden"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => defectPhotoRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14213D] text-[#F5F1E8] font-semibold rounded-[11px]"
                    >
                      <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Importer photo défaut
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDefectPhotoUrl(activeOrder.items[0]?.product.image || '');
                        setRefusalError('');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/25 papier-mache-surface font-semibold rounded-[11px]"
                    >
                      <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Simuler capture caméra
                    </button>
                  </div>
                  {defectPhotoUrl && (
                    <div className="flex items-center gap-2.5 pt-1">
                      <img
                        src={defectPhotoUrl}
                        alt="Preuve défaut"
                        className="w-12 h-12 rounded-[10px] object-cover border border-[#14213D]/20"
                      />
                      <span className="text-[#15803D] font-bold">Photo preuve attachée ✓</span>
                    </div>
                  )}
                  <input
                    type="text"
                    value={defectNote}
                    onChange={(e) => setDefectNote(e.target.value)}
                    placeholder="Décrivez brièvement le défaut constaté (couture, semelle, tache…)"
                    className="w-full px-3 py-2.5 border border-[#14213D]/20 papier-mache-surface rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              )}

              {refusalError && <p className="font-bold text-[#DC2626]">{refusalError}</p>}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#14213D]/10">
                <button
                  type="button"
                  onClick={() => setRefusalModalOpen(false)}
                  className="px-4 py-2.5 border border-[#14213D]/20 font-semibold rounded-[12px]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-bold rounded-[12px]"
                >
                  Confirmer la clôture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECIPROCAL 5-STAR CLIENT RATING MODAL */}
      {activeOrder && (
        <RatingFiveStarsModal
          isOpen={clientRatingModalOpen}
          onClose={() => setClientRatingModalOpen(false)}
          title={`Noter le client — ${activeOrder.customerName}`}
          subtitle={`Commande #${activeOrder.id} · ${activeOrder.commune}`}
          criteriaOptions={[
            'Disponibilité à l’arrivée',
            'Respect Zéro Espèces',
            'Communication fluide',
            'Ponctualité',
          ]}
          onSubmit={(payload) => onRateClient(activeOrder.id, payload)}
        />
      )}
    </div>
  );
};
