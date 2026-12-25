import React, { useMemo, useState } from 'react';
import { CheckCircle2, Gift, ShieldCheck, X } from 'lucide-react';
import { PaymentProvider, SharedCart } from '../types/lign';
import { formatFCFA, playLignLockSound } from '../utils/sonicBranding';
import { SwipeableSheet } from './SwipeableSheet';

interface SharedCartModalProps {
  sharedCart: SharedCart | null;
  onClose: () => void;
  onPaySharedCart: (payload: {
    token: string;
    payerName: string;
    payerPhone: string;
    paymentProvider: PaymentProvider;
  }) => void;
}

const PROVIDERS: PaymentProvider[] = [
  'Wave',
  'Orange Money',
  'MTN MoMo',
  'Moov Money',
  'Visa / Mastercard',
];

export const SharedCartModal: React.FC<SharedCartModalProps> = ({
  sharedCart,
  onClose,
  onPaySharedCart,
}) => {
  const [payerName, setPayerName] = useState('');
  const [payerPhone, setPayerPhone] = useState('+225 07 ');
  const [provider, setProvider] = useState<PaymentProvider>('Wave');
  const [status, setStatus] = useState<'idle' | 'processing' | 'done'>('idle');
  const [error, setError] = useState('');

  const totals = useMemo(() => {
    if (!sharedCart) {
      return { totalOrder: 0, payableNow: 0, tryOnLater: 0, hasTryOn: false };
    }
    let totalOrder = 0;
    let payableNow = 0;
    let tryOnLater = 0;
    let hasTryOn = false;
    for (const item of sharedCart.items) {
      const line = item.product.priceFcfa * item.quantity;
      totalOrder += line;
      if (item.isTryOn3070) {
        hasTryOn = true;
        const dep = Math.round(line * 0.3);
        payableNow += dep;
        tryOnLater += line - dep;
      } else {
        payableNow += line;
      }
    }
    return { totalOrder, payableNow, tryOnLater, hasTryOn };
  }, [sharedCart]);

  if (!sharedCart) return null;

  const isExpired = Date.now() > sharedCart.expiresAt && sharedCart.status !== 'PAID';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payerName.trim() || !payerPhone.trim()) {
      setError('Indiquez votre nom et votre numéro Mobile Money pour valider le règlement.');
      return;
    }
    setError('');
    setStatus('processing');
    window.setTimeout(() => {
      playLignLockSound();
      setStatus('done');
      window.setTimeout(() => {
        onPaySharedCart({
          token: sharedCart.token,
          payerName: payerName.trim(),
          payerPhone: payerPhone.trim(),
          paymentProvider: provider,
        });
        setStatus('idle');
      }, 950);
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Panier partagé LIGN — Paiement par un proche"
      onClick={onClose}
    >
      <SwipeableSheet
        onClose={onClose}
        className="w-full max-w-xl h-[93dvh] sm:h-auto sm:max-h-[92dvh] rounded-t-[28px] sm:rounded-[26px] papier-mache-surface border-t sm:border border-[#14213D]/12 ios-sheet-shadow ios-sheet-enter text-[#14213D] flex flex-col overflow-hidden"
      >
        <div
          data-swipe-handle="true"
          className="ios-glass-bar border-b border-[#14213D]/10 shrink-0 touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
            <div className="ios-grabber" />
          </div>
          <div className="px-5 py-4 flex items-start justify-between gap-3">
            <div>
              <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#15803D] inline-flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5" strokeWidth={1.75} />
                Panier Partagé · Payeur Délégué
              </p>
              <h2 className="lign-text-h2 font-extrabold text-[#14213D] mt-0.5">
                Sélection de {sharedCart.creatorName}
              </h2>
              <p className="text-xs text-[#3A4966] mt-0.5">
                Livraison offerte à {sharedCart.commune} ({sharedCart.landmark})
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le panier partagé"
              className="w-9 h-9 rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D]/[0.13] text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="p-5 pb-safe overflow-y-auto flex-1 space-y-5">
          {status === 'done' || sharedCart.status === 'PAID' ? (
            <div className="p-6 rounded-[20px] bg-[#15803D] text-white text-center space-y-2.5 shadow-[0_12px_28px_-10px_rgba(21,128,61,0.45)]">
              <CheckCircle2 className="w-12 h-12 mx-auto" strokeWidth={1.6} />
              <h3 className="text-lg font-extrabold">Panier réglé avec succès</h3>
              <p className="text-xs text-white/90 leading-relaxed">
                La commande de {sharedCart.creatorName} est confirmée. Le destinataire reçoit son
                Lien Magique WhatsApp et son Code PIN + QR sur {sharedCart.creatorWhatsapp}.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 px-6 py-2.5 bg-white text-[#14213D] text-xs font-bold rounded-[12px] shadow-sm lign-transition"
              >
                Fermer
              </button>
            </div>
          ) : isExpired ? (
            <div className="p-6 rounded-[18px] border border-[#B45309]/35 bg-[#B45309]/[0.06] text-center space-y-2">
              <p className="font-mono-tabular text-xs font-bold text-[#B45309]">LIEN EXPIRÉ (72H)</p>
              <p className="text-xs text-[#3A4966]">
                Ce panier partagé a expiré. Demandez à {sharedCart.creatorName} de générer un
                nouveau lien de partage depuis lign.ci.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Items */}
              <div className="space-y-2.5">
                {sharedCart.items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex items-center gap-3 p-3 rounded-[16px] ios-surface-card"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-12 h-16 rounded-[10px] object-cover papier-mache-surface shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#14213D] truncate">
                        {item.product.name}
                      </p>
                      <p className="font-mono-tabular text-[11px] text-[#3A4966]">
                        Taille {item.size} · Qté {item.quantity}
                        {item.isTryOn3070 ? ' · Essai 30/70' : ''}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#14213D] shrink-0">
                      {formatFCFA(item.product.priceFcfa * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Payer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-[18px] ios-surface-card">
                <label className="block">
                  <span className="text-xs font-semibold text-[#14213D]">Votre nom (Payeur)</span>
                  <input
                    type="text"
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Ex: Kouassi Jean-Luc"
                    className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none lign-transition"
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#14213D]">
                    Votre numéro Mobile Money
                  </span>
                  <input
                    type="tel"
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none lign-transition"
                    required
                  />
                </label>
              </div>

              {/* Payment Provider */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#14213D]">
                  Moyen de paiement 100 % électronique
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PROVIDERS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setProvider(p)}
                      className={`py-2.5 px-3 text-xs font-semibold rounded-[12px] border lign-transition ${
                        provider === p
                          ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_4px_12px_-4px_rgba(20,33,61,0.35)]'
                          : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 rounded-[18px] ios-surface-card space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#3A4966]">Valeur commande TTC</span>
                  <span className="font-mono-tabular font-semibold">
                    {formatFCFA(totals.totalOrder)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#3A4966]">Livraison Grand Abidjan</span>
                  <span className="font-mono-tabular font-bold text-[#15803D]">
                    Offerte (0 FCFA)
                  </span>
                </div>
                {totals.tryOnLater > 0 && (
                  <div className="flex justify-between text-[#B45309]">
                    <span>Solde 70 % après essayage</span>
                    <span className="font-mono-tabular font-semibold">
                      {formatFCFA(totals.tryOnLater)}
                    </span>
                  </div>
                )}
                <div className="pt-2.5 border-t border-[#14213D]/12 flex justify-between items-baseline">
                  <span className="font-bold text-sm">
                    {totals.hasTryOn ? 'Acompte 30 % à régler' : 'Total à régler maintenant'}
                  </span>
                  <span className="lign-text-price text-[#14213D]">
                    {formatFCFA(totals.payableNow)}
                  </span>
                </div>
              </div>

              {error && <p className="text-xs font-semibold text-[#B45309]">{error}</p>}

              <button
                type="submit"
                disabled={status === 'processing'}
                className="w-full min-h-[52px] py-3.5 px-4 bg-[#14213D] hover:bg-[#0D172B] disabled:opacity-60 text-[#F5F1E8] text-xs sm:text-sm font-bold font-mono-tabular rounded-[15px] shadow-[0_10px_24px_-8px_rgba(20,33,61,0.45)] lign-transition"
              >
                {status === 'processing'
                  ? `VALIDATION ${provider.toUpperCase()} EN COURS...`
                  : `RÉGLER ${formatFCFA(totals.payableNow)} POUR ${sharedCart.creatorName.toUpperCase()}`}
              </button>

              <p className="text-[11px] text-[#3A4966] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.6} />
                Zéro espèces à la livraison · Validation finale par PIN + QR Code à la remise.
              </p>
            </form>
          )}
        </div>
      </SwipeableSheet>
    </div>
  );
};
