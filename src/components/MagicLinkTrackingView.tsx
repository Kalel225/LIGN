import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  LogOut,
  MessageSquare,
  Phone,
  QrCode,
  RotateCcw,
  Send,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import { Order, PaymentProvider } from '../types/lign';
import { formatFCFA, playLignLockSound } from '../utils/sonicBranding';

interface MagicLinkTrackingViewProps {
  orders: Order[];
  connectedPhone: string;
  onConnectPhone: (phone: string) => void;
  onDisconnectPhone: () => void;
  activeOrderId: string;
  storeCreditFcfa: number;
  onSelectOrder: (orderId: string) => void;
  onPayTryOnBalance: (orderId: string, provider: PaymentProvider) => void;
  onPayRedeliveryFee: (orderId: string) => void;
  onSendMessage: (orderId: string, sender: 'CLIENT' | 'LIVREUR', text: string) => void;
  onRequestSav: (
    orderId: string,
    type: 'EXCHANGE_48H' | 'STORE_CREDIT_PLUS_10' | 'TRYON_DEPOSIT_CREDIT',
    note: string
  ) => void;
  onOpenStudio: () => void;
}

const STATUS_LABELS: Record<Order['status'], { label: string; colorClass: string }> = {
  PREPARING_WAREHOUSE: { label: 'Préparation Dépôt Abidjan', colorClass: 'text-[#14213D]' },
  OUT_FOR_DELIVERY: { label: 'Coursier en route', colorClass: 'text-[#14213D]' },
  TRYON_IN_PROGRESS: { label: 'Essayage 30/70 en cours (10 min)', colorClass: 'text-[#B45309]' },
  DELIVERED_OTP: { label: 'Livraison validée par OTP', colorClass: 'text-[#15803D]' },
  REFUSED_AFTER_TRYON: {
    label: 'Refus après essayage (Solde 70 % annulé)',
    colorClass: 'text-[#B45309]',
  },
  FAILED_ABSENT: { label: 'Absence constatée (Retour dépôt)', colorClass: 'text-[#B45309]' },
};

export function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('225') ? digits.slice(3) : digits;
}

export const MagicLinkTrackingView: React.FC<MagicLinkTrackingViewProps> = ({
  orders,
  connectedPhone,
  onConnectPhone,
  onDisconnectPhone,
  activeOrderId,
  storeCreditFcfa,
  onSelectOrder,
  onPayTryOnBalance,
  onPayRedeliveryFee,
  onSendMessage,
  onRequestSav,
  onOpenStudio,
}) => {
  const [phoneInput, setPhoneInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [balanceProvider, setBalanceProvider] = useState<PaymentProvider>('Wave');
  const [payingBalance, setPayingBalance] = useState(false);
  const [revealedDigits, setRevealedDigits] = useState<number>(4);
  const [chatInput, setChatInput] = useState('');
  const [savNote, setSavNote] = useState('');

  const userOrders = useMemo(() => {
    if (!connectedPhone) return [];
    const targetNorm = normalizePhoneDigits(connectedPhone);
    return orders.filter((o) => normalizePhoneDigits(o.whatsapp) === targetNorm);
  }, [orders, connectedPhone]);

  const activeOrder = useMemo(() => {
    if (userOrders.length === 0) return undefined;
    return userOrders.find((o) => o.id === activeOrderId) || userOrders[0];
  }, [userOrders, activeOrderId]);

  useEffect(() => {
    if (!activeOrder || activeOrder.amountDueFcfa > 0) {
      setRevealedDigits(0);
      return;
    }
    setRevealedDigits(0);
    const timers: number[] = [];
    for (let i = 1; i <= 4; i++) {
      timers.push(window.setTimeout(() => setRevealedDigits(i), i * 80));
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [activeOrder?.id, activeOrder?.amountDueFcfa]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizePhoneDigits(phoneInput);
    if (clean.length < 8) {
      setAuthError('Veuillez saisir un numéro de téléphone ivoirien valide (ex. +225 07 48 92 11 04).');
      return;
    }
    setAuthError('');
    onConnectPhone(phoneInput.trim());
  };

  if (!connectedPhone) {
    return (
      <div className="papier-mache-bg min-h-[calc(100svh-64px)] py-10 sm:py-16 px-4 sm:px-6 lg:px-8 flex items-center justify-center text-[#14213D]">
        <div className="w-full max-w-md papier-mache-surface border border-[#BEB099] p-6 sm:p-8 space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono-tabular font-semibold text-[#3A4966] mb-2">
              <Phone className="w-4 h-4 text-[#14213D]" strokeWidth={1.5} />
              Accès Sécurisé Suivi & SAV (ARTCI)
            </div>
            <h1 className="lign-text-h1 font-bold text-[#14213D]">Identifiez votre numéro</h1>
            <p className="text-xs sm:text-sm text-[#3A4966] mt-2 leading-relaxed">
              Par confidentialité, votre espace Suivi & SAV affiche uniquement les commandes, codes
              OTP et avoirs rattachés à votre numéro WhatsApp.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#14213D]">
                Numéro WhatsApp utilisé lors de la commande
              </span>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+225 07 48 92 11 04"
                className="mt-1.5 w-full px-3.5 py-3 text-sm font-mono-tabular papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                required
              />
            </label>

            {authError && <p className="text-xs font-semibold text-[#B45309]">{authError}</p>}

            <button
              type="submit"
              className="w-full py-3.5 px-5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs sm:text-sm font-bold rounded-none lign-transition"
            >
              Accéder à mon Suivi & SAV
            </button>
          </form>

          <div className="pt-4 border-t border-[#BEB099] space-y-2.5">
            <p className="text-[11px] font-medium text-[#3A4966]">
              Numéros de démonstration enregistrés :
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onConnectPhone('+225 07 48 92 11 04')}
                className="px-3 py-2 font-mono-tabular text-[11px] font-semibold papier-mache-card border border-[#BEB099] hover:border-[#14213D] text-[#14213D] rounded-none text-left"
              >
                +225 07 48 92 11 04 (Essai 30/70)
              </button>
              <button
                type="button"
                onClick={() => onConnectPhone('+225 05 64 21 88 30')}
                className="px-3 py-2 font-mono-tabular text-[11px] font-semibold papier-mache-card border border-[#BEB099] hover:border-[#14213D] text-[#14213D] rounded-none text-left"
              >
                +225 05 64 21 88 30 (Payé 100 %)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!activeOrder) {
    return (
      <div className="papier-mache-bg min-h-[calc(100svh-64px)] py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center text-[#14213D]">
        <div className="max-w-lg w-full papier-mache-surface border border-[#BEB099] p-6 sm:p-8 text-center space-y-4">
          <p className="font-mono-tabular text-xs font-semibold text-[#3A4966]">
            Connecté : {connectedPhone}
          </p>
          <h1 className="lign-text-h1 font-bold text-[#14213D]">
            Aucune commande associée à ce numéro
          </h1>
          <p className="text-sm text-[#3A4966]">
            Les commandes passées avec le numéro{' '}
            <strong className="font-mono-tabular text-[#14213D]">{connectedPhone}</strong>{' '}
            apparaîtront automatiquement ici.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenStudio}
              className="px-5 py-3 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-none"
            >
              Explorer le Studio
            </button>
            <button
              type="button"
              onClick={onDisconnectPhone}
              className="px-4 py-3 border border-[#14213D] text-[#14213D] hover:bg-[#14213D]/5 text-xs font-semibold rounded-none"
            >
              Changer de numéro
            </button>
          </div>
        </div>
      </div>
    );
  }

  const statusMeta = STATUS_LABELS[activeOrder.status];
  const isChatLocked = Boolean(activeOrder.chatLockedAt) || activeOrder.status === 'DELIVERED_OTP';

  const handleBalancePayment = () => {
    setPayingBalance(true);
    setTimeout(() => {
      playLignLockSound();
      onPayTryOnBalance(activeOrder.id, balanceProvider);
      setPayingBalance(false);
    }, 600);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatLocked) return;
    onSendMessage(activeOrder.id, 'CLIENT', chatInput.trim());
    setChatInput('');
  };

  return (
    <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* Header & Personal Order Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 pb-6 border-b border-[#BEB099]">
          <div className="min-w-0">
            <p className="font-mono-tabular text-[11px] sm:text-xs text-[#3A4966] break-all sm:break-normal">
              Espace identifié · {connectedPhone} · https://lign.ci/t/{activeOrder.magicCode}
            </p>
            <h1 className="lign-text-h1 font-bold text-[#14213D] mt-1.5">
              Mon Suivi, Code OTP & SAV
            </h1>
            <p className="text-xs sm:text-sm text-[#3A4966] mt-1">
              Avoir Boutique personnel :{' '}
              <span className="font-mono-tabular font-bold text-[#15803D]">
                {formatFCFA(storeCreditFcfa)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {userOrders.map((order) => {
              const selected = order.id === activeOrder.id;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order.id)}
                  className={`px-3.5 py-2 font-mono-tabular text-xs font-semibold rounded-none border lign-transition whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                      : 'papier-mache-surface text-[#14213D] border-[#B4A68E] hover:border-[#14213D]'
                  }`}
                >
                  #{order.id} · {order.commune}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onDisconnectPhone}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#14213D] papier-mache-card border border-[#B4A68E] hover:border-[#14213D] rounded-none lign-transition whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
              Déconnexion
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 mt-6 sm:mt-8">
          {/* LEFT 7 COLS */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-4 border-b border-[#BEB099]">
                <div>
                  <p className="font-mono-tabular text-xs text-[#3A4966]">
                    Commande #{activeOrder.id} · {activeOrder.createdAt}
                  </p>
                  <p className={`text-sm sm:text-base font-bold mt-1 ${statusMeta.colorClass}`}>
                    {statusMeta.label}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-mono-tabular text-xs text-[#3A4966]">
                    {activeOrder.wave === 'VAGUE_11H00'
                      ? 'Vague Matin 11h00 GMT'
                      : 'Vague 15h30 GMT'}
                  </p>
                  <p className="text-xs font-medium text-[#14213D] mt-0.5">
                    {activeOrder.courierName} · {activeOrder.commune}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {activeOrder.items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex items-center gap-3.5 p-3 papier-mache-card"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-16 object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#14213D] truncate">
                        {item.product.name}
                      </p>
                      <p className="font-mono-tabular text-[11px] sm:text-xs text-[#3A4966] mt-0.5">
                        {item.product.sku} · T.{item.size}
                        {item.backupSize ? ` (+ EU ${item.backupSize})` : ''} · Qté {item.quantity}
                      </p>
                    </div>
                    <p className="font-mono-tabular text-xs sm:text-sm font-bold text-[#14213D] shrink-0">
                      {formatFCFA(item.product.priceFcfa * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#BEB099] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs">
                <div className="flex sm:block justify-between items-baseline">
                  <span className="text-[#3A4966]">Total Net TTC</span>
                  <span className="font-mono-tabular font-bold text-[#14213D] text-sm">
                    {formatFCFA(activeOrder.totalFcfa)}
                  </span>
                </div>
                <div className="flex sm:block justify-between items-baseline">
                  <span className="text-[#3A4966]">Déjà réglé ({activeOrder.paymentProvider})</span>
                  <span className="font-mono-tabular font-bold text-[#15803D] text-sm">
                    {formatFCFA(activeOrder.amountPaidFcfa)}
                  </span>
                </div>
                <div className="flex sm:block justify-between items-baseline">
                  <span className="text-[#3A4966]">Solde dû</span>
                  <span
                    className={`font-mono-tabular font-bold text-sm ${
                      activeOrder.amountDueFcfa === 0 ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {formatFCFA(activeOrder.amountDueFcfa)}
                  </span>
                </div>
              </div>
            </div>

            {activeOrder.amountDueFcfa > 0 &&
              activeOrder.status !== 'REFUSED_AFTER_TRYON' &&
              activeOrder.status !== 'FAILED_ABSENT' && (
                <div className="border border-[#B45309]/60 papier-mache-surface p-4 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-mono-tabular text-[11px] sm:text-xs font-bold text-[#B45309]">
                        ESSAI LIGN 30/70 ZERO-TOUCH · SOLDE 70 % REQUIS POUR OTP
                      </p>
                      <h2 className="lign-text-h2 font-bold text-[#14213D] mt-1">
                        Régler le solde de {formatFCFA(activeOrder.amountDueFcfa)}
                      </h2>
                      <p className="text-xs text-[#3A4966] mt-1.5 leading-relaxed">
                        Si l’essayage sur place est concluant, validez le règlement électronique de
                        70 % ci-dessous. Votre Code OTP à 4 chiffres apparaîtra immédiatement.
                      </p>
                    </div>
                    <QrCode className="w-8 h-8 text-[#B45309] shrink-0 hidden sm:block" strokeWidth={1.5} />
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                    {(['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money'] as PaymentProvider[]).map(
                      (p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setBalanceProvider(p)}
                          className={`px-3 py-2 text-xs font-semibold rounded-none border ${
                            balanceProvider === p
                              ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                              : 'papier-mache-bg text-[#14213D] border-[#B4A68E]'
                          }`}
                        >
                          {p}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={payingBalance}
                    onClick={handleBalancePayment}
                    className="w-full py-3.5 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-mono-tabular text-xs sm:text-sm font-bold rounded-none lign-transition"
                  >
                    {payingBalance
                      ? `CONFIRMATION WEBHOOK ${balanceProvider.toUpperCase()}...`
                      : `SOLDER ${formatFCFA(activeOrder.amountDueFcfa)} (70 %) & GÉNÉRER MON OTP`}
                  </button>
                </div>
              )}

            {activeOrder.amountDueFcfa === 0 &&
              activeOrder.status !== 'REFUSED_AFTER_TRYON' &&
              activeOrder.status !== 'FAILED_ABSENT' && (
                <div
                  className={`border p-4 sm:p-6 space-y-4 papier-mache-surface ${
                    activeOrder.status === 'DELIVERED_OTP'
                      ? 'border-[#15803D]'
                      : 'border-[#14213D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono-tabular text-xs font-bold text-[#15803D]">
                        {activeOrder.status === 'DELIVERED_OTP'
                          ? `REMIS ET VALIDÉ PAR OTP (${activeOrder.otpValidatedAt})`
                          : 'SOLDE 0 FCFA CONFIRMÉ · CODE OTP ACTIF'}
                      </p>
                      <h2 className="lign-text-h2 font-bold text-[#14213D] mt-1">
                        Code de Validation de Remise (OTP)
                      </h2>
                    </div>
                    <CheckCircle2 className="w-7 h-7 text-[#15803D] shrink-0" strokeWidth={1.5} />
                  </div>

                  <div className="bg-[#14213D] text-[#F5F1E8] py-5 px-3 sm:py-6 sm:px-4 flex items-center justify-center gap-3 sm:gap-4">
                    {activeOrder.otpCode.split('').map((digit, index) => (
                      <span
                        key={`${activeOrder.id}-${index}`}
                        className="lign-text-otp w-12 h-14 sm:w-14 sm:h-16 flex items-center justify-center border border-white/25 bg-white/5 transition-opacity duration-150"
                        style={{ opacity: index < revealedDigits ? 1 : 0.15 }}
                      >
                        {digit}
                      </span>
                    ))}
                  </div>

                  <div className="p-3.5 border border-[#B45309]/50 papier-mache-bg flex items-start gap-2.5">
                    <ShieldAlert
                      className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                      strokeWidth={1.5}
                    />
                    <p className="text-xs text-[#14213D] leading-relaxed">
                      Ne communiquez votre code OTP à 4 chiffres qu’une fois l’article vérifié et
                      conservé. La communication du code valide la transaction finale (Loi n°
                      2013-546).
                    </p>
                  </div>
                </div>
              )}

            {activeOrder.status === 'FAILED_ABSENT' && (
              <div className="border border-[#B45309] papier-mache-surface p-4 sm:p-6 space-y-4">
                <p className="font-mono-tabular text-xs font-bold text-[#B45309]">
                  STATUT FAILED_ABSENT · ARTICLE RETOURNÉ AU DÉPÔT ABIDJAN
                </p>
                <p className="text-sm text-[#14213D]">
                  Absence constatée après 10 minutes d’attente (GPS :{' '}
                  <span className="font-mono-tabular">{activeOrder.absenceProof?.gps}</span> ·{' '}
                  {activeOrder.absenceProof?.timestamp}). Reprogrammation sur la prochaine vague :
                  forfait électronique de 1 500 FCFA.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playLignLockSound();
                    onPayRedeliveryFee(activeOrder.id);
                  }}
                  className="w-full sm:w-auto px-5 py-3.5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] font-mono-tabular text-xs font-bold rounded-none"
                >
                  RÉGLER LE FORFAIT RE-LIVRAISON — 1 500 FCFA (WAVE)
                </button>
              </div>
            )}

            {(activeOrder.status === 'DELIVERED_OTP' ||
              activeOrder.status === 'REFUSED_AFTER_TRYON') && (
              <div className="border border-[#BEB099] papier-mache-surface p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-[#14213D]" strokeWidth={1.5} />
                  <h2 className="text-sm font-bold text-[#14213D]">
                    Portail SAV 48h — Échange Gratuit ou Avoir Boutique Majoré +10 %
                  </h2>
                </div>

                {activeOrder.savTicket ? (
                  <div className="p-4 papier-mache-card border border-[#15803D] space-y-1.5">
                    <p className="font-mono-tabular text-xs font-bold text-[#15803D]">
                      TICKET {activeOrder.savTicket.id} · {activeOrder.savTicket.status}
                    </p>
                    <p className="text-xs text-[#14213D] leading-relaxed">
                      Demande enregistrée pour le SKU #{activeOrder.savTicket.sku}.{' '}
                      {activeOrder.savTicket.creditAmountFcfa > 0
                        ? `Un avoir de ${formatFCFA(activeOrder.savTicket.creditAmountFcfa)} a été crédité immédiatement sur votre numéro ${connectedPhone}.`
                        : 'Notre agent récupère la pièce sous 24h pour un échange de taille gratuit.'}
                    </p>
                  </div>
                ) : activeOrder.status === 'REFUSED_AFTER_TRYON' ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#3A4966] leading-relaxed">
                      Article restitué scellé lors de l’essayage. Vous pouvez convertir 100 % de
                      votre acompte de 30 % (
                      <strong className="font-mono-tabular text-[#14213D]">
                        {formatFCFA(activeOrder.amountPaidFcfa)}
                      </strong>
                      ) en Avoir Boutique valable 60 jours.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onRequestSav(
                          activeOrder.id,
                          'TRYON_DEPOSIT_CREDIT',
                          'Conversion acompte 30 % en Avoir Boutique 60 jours'
                        )
                      }
                      className="w-full sm:w-auto px-4 py-3 bg-[#14213D] text-[#F5F1E8] text-xs font-mono-tabular font-bold rounded-none"
                    >
                      CONVERTIR L’ACOMPTE ({formatFCFA(activeOrder.amountPaidFcfa)}) EN AVOIR
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#3A4966] leading-relaxed">
                      Échange de taille gratuit sous 48h ou Avoir Boutique bonifié de +10 % (
                      <strong className="font-mono-tabular text-[#15803D]">
                        {formatFCFA(Math.round(activeOrder.totalFcfa * 1.1))}
                      </strong>
                      ) valable 6 mois.
                    </p>
                    <input
                      type="text"
                      value={savNote}
                      onChange={(e) => setSavNote(e.target.value)}
                      placeholder="Précisez la taille souhaitée ou le motif..."
                      className="w-full px-3 py-2.5 text-xs papier-mache-bg border border-[#B4A68E] rounded-none outline-none focus:border-[#14213D]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onRequestSav(
                            activeOrder.id,
                            'EXCHANGE_48H',
                            savNote || 'Demande échange taille sous 48h'
                          )
                        }
                        className="py-3 px-4 border border-[#14213D] text-[#14213D] hover:bg-[#14213D]/5 text-xs font-bold rounded-none"
                      >
                        Échange taille gratuit (48h)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRequestSav(
                            activeOrder.id,
                            'STORE_CREDIT_PLUS_10',
                            savNote || 'Conversion Avoir Boutique +10 %'
                          )
                        }
                        className="py-3 px-4 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-mono-tabular font-bold rounded-none"
                      >
                        Avoir +10 % ({formatFCFA(Math.round(activeOrder.totalFcfa * 1.1))})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT 5 COLS: CHAT LIVREUR */}
          <div className="lg:col-span-5 space-y-6">
            <div className="border border-[#BEB099] papier-mache-surface flex flex-col h-[440px] sm:h-[500px] overflow-hidden">
              <div className="px-4 sm:px-5 py-4 border-b border-[#BEB099] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MessageSquare className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.5} />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[#14213D] truncate">
                      Chat Livreur Sécurisé
                    </h2>
                    <p className="text-[11px] text-[#3A4966] truncate">
                      {activeOrder.courierName} · {activeOrder.courierVehicle}
                    </p>
                  </div>
                </div>
                {isChatLocked && (
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#3A4966] shrink-0">
                    <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Lecture seule
                  </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 papier-mache-bg">
                {activeOrder.chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 text-xs leading-relaxed ${
                      msg.sender === 'CLIENT'
                        ? 'bg-[#14213D] text-[#F5F1E8] ml-6 sm:ml-8'
                        : msg.sender === 'SYSTEM'
                          ? 'papier-mache-card text-[#3A4966] border border-[#BEB099]'
                          : 'papier-mache-surface text-[#14213D] border border-[#B4A68E] mr-6 sm:mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 opacity-75 font-mono-tabular text-[10px]">
                      <span>
                        {msg.sender === 'CLIENT'
                          ? 'Vous'
                          : msg.sender === 'LIVREUR'
                            ? activeOrder.courierName
                            : 'LIGN Système'}
                      </span>
                      <span>{msg.timestamp}</span>
                    </div>
                    <p>{msg.text}</p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={handleSendChat}
                className="p-3 sm:p-3.5 border-t border-[#BEB099] papier-mache-surface"
              >
                {isChatLocked ? (
                  <p className="text-[11px] text-[#3A4966] text-center py-1">
                    Conformité ARTCI : conversation verrouillée en lecture seule après validation
                    OTP (suppression automatique à J+60).
                  </p>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Indiquer un repère ou prévenir le livreur..."
                      className="flex-1 px-3 py-2.5 text-xs papier-mache-bg border border-[#B4A68E] rounded-none outline-none focus:border-[#14213D]"
                    />
                    <button
                      type="submit"
                      aria-label="Envoyer message au livreur"
                      className="px-4 py-2.5 bg-[#14213D] text-[#F5F1E8] rounded-none hover:bg-[#0D172B]"
                    >
                      <Send className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                )}
              </form>
            </div>

            <div className="border border-[#BEB099] papier-mache-card p-4 sm:p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#14213D]">
                <Truck className="w-4 h-4" strokeWidth={1.5} />
                Notification WhatsApp Automatisée
              </div>
              <p className="font-mono-tabular text-xs text-[#3A4966] papier-mache-surface border border-[#BEB099] p-3 break-words">
                LIGN — Votre commande #{activeOrder.id} est prise en charge. Suivre le coursier en
                temps réel : https://lign.ci/t/{activeOrder.magicCode}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
