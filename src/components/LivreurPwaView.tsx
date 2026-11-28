import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  Clock,
  Delete,
  LogOut,
  MapPin,
  PackageCheck,
  QrCode,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Courier, Order, PaymentProvider } from '../types/lign';
import { formatFCFA, playKeypadTick, playLignLockSound } from '../utils/sonicBranding';
import { PWAInstallButton } from './PWAInstallButton';

interface LivreurPwaViewProps {
  orders: Order[];
  couriers: Courier[];
  connectedCourierId: string;
  onConnectCourier: (courierId: string) => void;
  onDisconnectCourier: () => void;
  activeOrderId: string;
  onSelectOrder: (orderId: string) => void;
  onToggleSeal: (orderId: string) => void;
  onStartTryOn: (orderId: string) => void;
  onClientScanQrPay70: (orderId: string, provider: PaymentProvider) => void;
  onValidateOtp: (orderId: string, enteredOtp: string) => boolean;
  onRefuseAfterTryOn: (orderId: string) => void;
  onMarkAbsent: (orderId: string, gps: string, landmarkNote: string) => void;
}

function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export const LivreurPwaView: React.FC<LivreurPwaViewProps> = ({
  orders,
  couriers,
  connectedCourierId,
  onConnectCourier,
  onDisconnectCourier,
  activeOrderId,
  onSelectOrder,
  onToggleSeal,
  onStartTryOn,
  onClientScanQrPay70,
  onValidateOtp,
  onRefuseAfterTryOn,
  onMarkAbsent,
}) => {
  const [identifierInput, setIdentifierInput] = useState('');
  const [loginError, setLoginError] = useState('');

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
  const [otpFeedback, setOtpFeedback] = useState<'idle' | 'error' | 'success'>('idle');
  const [tryOnSecondsLeft, setTryOnSecondsLeft] = useState<number>(600);
  const [absenceSecondsLeft, setAbsenceSecondsLeft] = useState<number>(600);
  const [absenceTimerActive, setAbsenceTimerActive] = useState<boolean>(false);
  const [absencePhotoTaken, setAbsencePhotoTaken] = useState<boolean>(false);

  useEffect(() => {
    setOtpInput('');
    setOtpFeedback('idle');
    setAbsenceTimerActive(false);
    setAbsenceSecondsLeft(600);
    setAbsencePhotoTaken(false);
    setTryOnSecondsLeft(600);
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

  const handleCourierLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = identifierInput.trim();
    if (!raw) {
      setLoginError('Saisissez votre numéro de téléphone ou votre matricule flotte.');
      return;
    }
    const queryLower = raw.toLowerCase();
    const queryDigits = normalizeDigits(raw);

    const matched = couriers.find((c) => {
      const phoneDigits = normalizeDigits(c.phone);
      const phoneMatch =
        queryDigits.length >= 6 &&
        (phoneDigits === queryDigits ||
          phoneDigits.endsWith(queryDigits) ||
          queryDigits.endsWith(phoneDigits));
      const codeMatch = c.code.toLowerCase().includes(queryLower);
      const nameMatch = c.fullName.toLowerCase() === queryLower;
      return phoneMatch || codeMatch || nameMatch;
    });

    if (!matched) {
      setLoginError(
        'Aucun livreur trouvé pour cet identifiant. Vérifiez votre numéro ou matricule enregistré dans Admin.'
      );
      return;
    }

    if (matched.status === 'SUSPENDU') {
      setLoginError(
        `Le compte ${matched.code} (${matched.fullName}) est actuellement suspendu. Contactez Admin.`
      );
      return;
    }

    setLoginError('');
    setIdentifierInput('');
    onConnectCourier(matched.id);
  };

  // =========================================================================
  // PERSONAL COURIER IDENTIFICATION GATE — EACH COURIER HAS THEIR OWN SPACE
  // =========================================================================
  if (!connectedCourier) {
    return (
      <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
        <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
          <div className="border-[1.5px] border-[#14213D] papier-mache-surface p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#BEB099]">
              <div>
                <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
                  Livreur · Espace Personnel Terrain
                </p>
                <h1 className="lign-text-h1 font-extrabold text-[#14213D] mt-1">
                  Connexion Livreur
                </h1>
              </div>
              <PWAInstallButton appLabel="LIGN Livreur" startPath="/?app=livreur" />
            </div>

            <p className="text-xs sm:text-sm text-[#3A4966] leading-relaxed">
              Chaque livreur dispose de son propre espace personnel sécurisé. Identifiez-vous avec
              votre numéro de téléphone ou votre matricule flotte pour accéder uniquement à vos
              courses affectées.
            </p>

            <form onSubmit={handleCourierLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="livreur-identifier"
                  className="block text-xs font-semibold text-[#14213D] mb-1.5"
                >
                  Numéro de téléphone ou matricule flotte
                </label>
                <input
                  id="livreur-identifier"
                  type="text"
                  value={identifierInput}
                  onChange={(e) => {
                    setIdentifierInput(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="Ex : +225 07 58 31 09 42 ou Flotte LIGN #04"
                  className="w-full px-3.5 py-3 border-[1.5px] border-[#14213D] papier-mache-bg text-sm font-mono-tabular rounded-none focus:outline-none"
                />
              </div>

              {loginError && (
                <p className="text-xs font-semibold text-[#B45309]">{loginError}</p>
              )}

              <button
                type="submit"
                className="w-full min-h-[50px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-sm font-bold rounded-none inline-flex items-center justify-center gap-2 lign-transition"
              >
                <UserCheck className="w-4 h-4" strokeWidth={1.75} />
                Ouvrir mon espace livreur
              </button>
            </form>

            {/* Quick individual courier session switcher for fleet testing */}
            <div className="pt-4 border-t border-[#BEB099] space-y-2.5">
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
                  const suspended = c.status === 'SUSPENDU';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      disabled={suspended}
                      onClick={() => onConnectCourier(c.id)}
                      className="text-left p-3 border border-[#14213D]/40 papier-mache-card hover:border-[#14213D] hover:bg-[#DDD3C2] disabled:opacity-50 disabled:cursor-not-allowed rounded-none lign-transition"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px] font-bold text-[#14213D]">
                        <span>{c.code}</span>
                        <span className="text-[#15803D]">
                          {assignedCount} course{assignedCount > 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#14213D] mt-1">{c.fullName}</p>
                      <p className="font-mono-tabular text-[11px] text-[#3A4966] mt-0.5">
                        {c.phone} · {c.zone.replace('_', ' ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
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
    if (!activeOrder || activeOrder.amountDueFcfa > 0 || activeOrder.status === 'DELIVERED_OTP') {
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

  const handleSubmitOtp = () => {
    if (!activeOrder || otpInput.length !== 4) return;
    const ok = onValidateOtp(activeOrder.id, otpInput);
    if (ok) {
      playLignLockSound();
      setOtpFeedback('success');
      setOtpInput('');
    } else {
      setOtpFeedback('error');
    }
  };

  const isClosed =
    activeOrder?.status === 'DELIVERED_OTP' ||
    activeOrder?.status === 'REFUSED_AFTER_TRYON' ||
    activeOrder?.status === 'FAILED_ABSENT';

  return (
    <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* PERSONAL COURIER HEADER */}
        <div className="border-[1.5px] border-[#14213D] papier-mache-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <p className="font-mono-tabular text-[11px] sm:text-xs font-bold uppercase text-[#3A4966]">
              Livreur · {connectedCourier.code} · {connectedCourier.vehicle} ·{' '}
              {connectedCourier.zone.replace('_', ' ')}
            </p>
            <h1 className="lign-text-h1 font-extrabold text-[#14213D] mt-1">
              Tournée de {connectedCourier.fullName}
            </h1>
            <p className="font-mono-tabular text-xs text-[#3A4966] mt-1">
              {connectedCourier.phone} ·{' '}
              {connectedCourier.wave === 'VAGUE_11H00' ? 'Vague 11h00 GMT' : 'Vague 15h30 GMT'} ·{' '}
              {connectedCourier.deliveriesCompleted} remises validées
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-mono-tabular">
            <PWAInstallButton appLabel="LIGN Livreur" startPath="/?app=livreur" />
            <span className="px-3 py-2 border-[1.5px] border-[#B45309] text-[#B45309] font-bold">
              ZÉRO ESPÈCES STRICT
            </span>
            <span className="px-3 py-2 papier-mache-card border border-[#14213D]/30">
              Retour dépôt &lt; 18h30
            </span>
            <button
              type="button"
              onClick={onDisconnectCourier}
              className="inline-flex items-center gap-1.5 px-3 py-2 border-[1.5px] border-[#14213D] papier-mache-bg hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] font-bold rounded-none lign-transition"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
              Déconnexion
            </button>
          </div>
        </div>

        {personalOrders.length === 0 || !activeOrder ? (
          <div className="border-[1.5px] border-[#14213D] papier-mache-surface p-6 sm:p-8 text-center space-y-3">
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
            {/* LEFT 5 COLS: PERSONAL MANIFEST & SEAL CHECK */}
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
                      className={`w-full text-left p-4 rounded-none border-[1.5px] lign-transition ${
                        selected
                          ? 'border-[#14213D] bg-[#14213D] text-[#F5F1E8]'
                          : 'border-[#14213D] papier-mache-surface text-[#14213D] hover:bg-[#D2C5AF]'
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
                      <div className="mt-2 pt-2 border-t border-current/20 flex items-center justify-between text-[11px] font-mono-tabular">
                        <span>{order.isTryOn3070 ? 'ESSAI 30/70' : 'PAYÉ 100 %'}</span>
                        <span>{order.status}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="border-[1.5px] border-[#14213D] papier-mache-surface p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="w-5 h-5 text-[#14213D]" strokeWidth={1.5} />
                    <h3 className="text-sm font-bold">Contrôle Scellé « LIGN — ABJ »</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSeal(activeOrder.id)}
                    className={`px-3 py-1.5 font-mono-tabular text-xs font-bold rounded-none border-[1.5px] ${
                      activeOrder.sealVerified
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'papier-mache-bg text-[#14213D] border-[#14213D]'
                    }`}
                  >
                    {activeOrder.sealVerified ? 'SCELLÉ INTACT ✓' : 'VÉRIFIER SCELLÉ'}
                  </button>
                </div>
                <div className="p-3 bg-[#14213D] text-[#F5F1E8] font-mono-tabular text-[11px]">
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
                    Charte Livreur : tolérance zéro sur les espèces et transferts personnels. Ne
                    jamais demander le code OTP par téléphone.
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT 7 COLS: ACTIVE DELIVERY EXECUTION */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border-[1.5px] border-[#14213D] papier-mache-surface p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#14213D]/20">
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

                {activeOrder.amountDueFcfa > 0 && !isClosed && (
                  <div className="border-[1.5px] border-[#B45309] papier-mache-bg p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono-tabular text-xs font-bold text-[#B45309]">
                          PROTOCOLE ESSAI 30/70 ZERO-TOUCH
                        </p>
                        <p className="text-sm font-bold text-[#14213D] mt-0.5">
                          Encaisser le solde 70 % ({formatFCFA(activeOrder.amountDueFcfa)}) par QR
                          Marchand avant OTP
                        </p>
                      </div>
                      {activeOrder.status === 'TRYON_IN_PROGRESS' && (
                        <div className="px-3 py-2 bg-[#14213D] text-[#F5F1E8] font-mono-tabular text-base font-bold flex items-center gap-1.5 shrink-0">
                          <Clock className="w-4 h-4 text-[#F59E0B]" strokeWidth={1.5} />
                          {formatTimer(tryOnSecondsLeft)}
                        </div>
                      )}
                    </div>

                    {activeOrder.status !== 'TRYON_IN_PROGRESS' ? (
                      <button
                        type="button"
                        onClick={() => onStartTryOn(activeOrder.id)}
                        className="w-full min-h-[56px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-bold text-sm rounded-none lign-transition"
                      >
                        Démarrer l’essayage encadré (10 min max)
                      </button>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5 papier-mache-surface border-[1.5px] border-[#14213D] p-4 flex flex-col items-center text-center">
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
                            className="w-full min-h-[56px] px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-bold text-xs sm:text-sm rounded-none lign-transition"
                          >
                            Simuler Scan Client QR (Wave 70 % OK)
                          </button>
                          <button
                            type="button"
                            onClick={() => onRefuseAfterTryOn(activeOrder.id)}
                            className="w-full min-h-[56px] px-4 papier-mache-surface border-[1.5px] border-[#14213D] text-[#14213D] hover:bg-[#D2C5AF] font-bold text-xs sm:text-sm rounded-none flex items-center justify-center gap-2 lign-transition"
                          >
                            <XCircle className="w-4 h-4" strokeWidth={1.5} />
                            Clôturer REFUSED_AFTER_TRYON
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {!isClosed && (
                  <div
                    className={`border-[1.5px] p-4 sm:p-5 space-y-4 ${
                      activeOrder.amountDueFcfa > 0
                        ? 'border-[#B4A68E] papier-mache-card opacity-70'
                        : 'border-[#14213D] papier-mache-bg'
                    }`}
                  >
                    <div>
                      <p className="font-mono-tabular text-xs font-bold text-[#14213D]">
                        VALIDATION DE REMISE PAR CODE OTP (4 CHIFFRES)
                      </p>
                      <p className="text-xs text-[#3A4966] mt-0.5">
                        {activeOrder.amountDueFcfa > 0
                          ? 'Pavé verrouillé : encaissez d’abord le solde 70 % par QR Code.'
                          : `Saisie contradictoire en présence du client · Code attendu : ${activeOrder.otpCode}`}
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-xs sm:max-w-sm mx-auto py-2">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className="h-[64px] sm:h-[72px] border-[1.5px] border-[#14213D] papier-mache-surface flex items-center justify-center lign-text-otp text-[#14213D]"
                        >
                          {otpInput[idx] || '·'}
                        </div>
                      ))}
                    </div>

                    {otpFeedback === 'error' && (
                      <p className="text-center text-xs font-bold text-[#B45309]">
                        Code OTP incorrect. Code attendu :{' '}
                        <span className="font-mono-tabular">{activeOrder.otpCode}</span>.
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2 sm:gap-2.5 max-w-xs sm:max-w-sm mx-auto">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={activeOrder.amountDueFcfa > 0}
                          onClick={() => handleDigit(n)}
                          className="min-h-[54px] sm:min-h-[56px] border-[1.5px] border-[#14213D] papier-mache-surface hover:bg-[#D2C5AF] active:bg-[#14213D] active:text-[#F5F1E8] font-mono-tabular text-xl font-bold rounded-none disabled:cursor-not-allowed"
                        >
                          {n}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={activeOrder.amountDueFcfa > 0}
                        onClick={() => setOtpInput('')}
                        className="min-h-[54px] sm:min-h-[56px] border-[1.5px] border-[#14213D] papier-mache-card text-xs font-bold rounded-none"
                      >
                        EFFACER
                      </button>
                      <button
                        type="button"
                        disabled={activeOrder.amountDueFcfa > 0}
                        onClick={() => handleDigit('0')}
                        className="min-h-[54px] sm:min-h-[56px] border-[1.5px] border-[#14213D] papier-mache-surface hover:bg-[#D2C5AF] font-mono-tabular text-xl font-bold rounded-none"
                      >
                        0
                      </button>
                      <button
                        type="button"
                        disabled={activeOrder.amountDueFcfa > 0}
                        onClick={handleBackspace}
                        aria-label="Effacer dernier chiffre"
                        className="min-h-[54px] sm:min-h-[56px] border-[1.5px] border-[#14213D] papier-mache-card flex items-center justify-center rounded-none"
                      >
                        <Delete className="w-5 h-5" strokeWidth={1.5} />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={activeOrder.amountDueFcfa > 0 || otpInput.length !== 4}
                      onClick={handleSubmitOtp}
                      className="w-full min-h-[56px] bg-[#14213D] hover:bg-[#0D172B] disabled:opacity-50 text-[#F5F1E8] font-bold text-sm rounded-none flex items-center justify-center gap-2 lign-transition"
                    >
                      <Check className="w-5 h-5" strokeWidth={1.5} />
                      Valider la Remise Physique (OTP)
                    </button>
                  </div>
                )}

                {isClosed && (
                  <div className="border-[1.5px] border-[#15803D] papier-mache-bg p-5 sm:p-6 text-center space-y-2">
                    <p className="font-mono-tabular text-xs font-bold text-[#15803D]">
                      COURSE CLÔTURÉE · {activeOrder.status}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-[#14213D]">
                      {activeOrder.status === 'DELIVERED_OTP'
                        ? `Remise certifiée par OTP à ${activeOrder.otpValidatedAt}. Responsabilité stock déchargée.`
                        : activeOrder.status === 'REFUSED_AFTER_TRYON'
                          ? 'Article scellé à restituer au dépôt Cocody avant 18h30.'
                          : 'Constat FAILED_ABSENT enregistré avec preuve GPS & photo. Retour dépôt requis.'}
                    </p>
                  </div>
                )}

                {!isClosed && (
                  <div className="border-[1.5px] border-[#14213D] papier-mache-card p-4 sm:p-5 space-y-3">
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
                        className="w-full min-h-[56px] papier-mache-surface border-[1.5px] border-[#14213D] text-[#14213D] hover:bg-[#DDD2BF] font-bold text-xs sm:text-sm rounded-none"
                      >
                        Signaler Absence — Lancer Timer 10 min & GPS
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
                            className={`min-h-[56px] px-4 border-[1.5px] border-[#14213D] font-bold text-xs rounded-none flex items-center justify-center gap-2 ${
                              absencePhotoTaken
                                ? 'bg-[#15803D] text-white border-[#15803D]'
                                : 'papier-mache-surface'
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
                            className="min-h-[56px] px-4 bg-[#14213D] disabled:opacity-50 text-[#F5F1E8] font-bold text-xs rounded-none"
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
    </div>
  );
};
