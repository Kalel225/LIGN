import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { DELIVERY_ZONES } from '../data/catalog';
import {
  CartItem,
  DeliveryWave,
  DeliveryZoneId,
  LegalDocKey,
  PaymentProvider,
} from '../types/lign';
import { formatFCFA, playLignLockSound } from '../utils/sonicBranding';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  connectedPhone: string;
  storeCreditFcfa: number;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onOpenLegal: (doc: LegalDocKey) => void;
  onCompleteOrder: (payload: {
    customerName: string;
    whatsapp: string;
    zone: DeliveryZoneId;
    commune: string;
    landmark: string;
    wave: DeliveryWave;
    paymentProvider: PaymentProvider;
    applyStoreCredit: boolean;
  }) => void;
}

const PAYMENT_PROVIDERS: PaymentProvider[] = [
  'Wave',
  'Orange Money',
  'MTN MoMo',
  'Moov Money',
  'Visa / Mastercard',
];

export const CheckoutDrawer: React.FC<CheckoutDrawerProps> = ({
  isOpen,
  onClose,
  items,
  connectedPhone,
  storeCreditFcfa,
  onUpdateQty,
  onRemoveItem,
  onOpenLegal,
  onCompleteOrder,
}) => {
  const [customerName, setCustomerName] = useState('Konan Marc-André');
  const [whatsapp, setWhatsapp] = useState(connectedPhone || '+225 07 59 12 44 80');
  const [zone, setZone] = useState<DeliveryZoneId>('ZONE_1');
  const [commune, setCommune] = useState('Cocody');
  const [landmark, setLandmark] = useState('Deux-Plateaux Vallon, face station Shell');
  const [wave, setWave] = useState<DeliveryWave>('VAGUE_11H00');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('Wave');
  const [applyCredit, setApplyCredit] = useState<boolean>(storeCreditFcfa > 0);
  const [acceptedCgv, setAcceptedCgv] = useState<boolean>(false);
  const [guaranteesOpen, setGuaranteesOpen] = useState<boolean>(false);
  const [webhookState, setWebhookState] = useState<'idle' | 'processing' | 'confirmed'>('idle');
  const [formError, setFormError] = useState<string>('');

  useEffect(() => {
    if (connectedPhone) {
      setWhatsapp(connectedPhone);
    }
  }, [connectedPhone]);

  const totals = useMemo(() => {
    let totalOrder = 0;
    let immediateBeforeCredit = 0;
    let tryOnBalanceLater = 0;
    let hasTryOn = false;

    for (const item of items) {
      const lineTotal = item.product.priceFcfa * item.quantity;
      totalOrder += lineTotal;
      if (item.isTryOn3070) {
        hasTryOn = true;
        const deposit = Math.round(lineTotal * 0.3);
        immediateBeforeCredit += deposit;
        tryOnBalanceLater += lineTotal - deposit;
      } else {
        immediateBeforeCredit += lineTotal;
      }
    }

    const creditUsed = applyCredit ? Math.min(storeCreditFcfa, immediateBeforeCredit) : 0;
    const immediatePayable = Math.max(0, immediateBeforeCredit - creditUsed);

    return {
      totalOrder,
      immediateBeforeCredit,
      creditUsed,
      immediatePayable,
      tryOnBalanceLater,
      hasTryOn,
    };
  }, [items, applyCredit, storeCreditFcfa]);

  if (!isOpen) return null;

  const selectedZoneObj = DELIVERY_ZONES.find((z) => z.id === zone) || DELIVERY_ZONES[0];

  const handleZoneSelect = (nextZone: DeliveryZoneId) => {
    setZone(nextZone);
    const zObj = DELIVERY_ZONES.find((z) => z.id === nextZone);
    if (zObj && zObj.communes.length > 0) {
      setCommune(zObj.communes[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!customerName.trim() || !whatsapp.trim() || !landmark.trim()) {
      setFormError('Veuillez renseigner votre nom, numéro WhatsApp et repère de livraison.');
      return;
    }
    if (!acceptedCgv) {
      setFormError('Veuillez accepter les CGV et la Politique de Confidentialité ARTCI.');
      return;
    }

    setFormError('');
    setWebhookState('processing');

    setTimeout(() => {
      setWebhookState('confirmed');
      playLignLockSound();
      setTimeout(() => {
        onCompleteOrder({
          customerName: customerName.trim(),
          whatsapp: whatsapp.trim(),
          zone,
          commune,
          landmark: landmark.trim(),
          wave,
          paymentProvider,
          applyStoreCredit: applyCredit,
        });
        setWebhookState('idle');
        setAcceptedCgv(false);
      }, 950);
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#14213D]/55 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Panier et commande invité LIGN"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[520px] papier-mache-surface h-full overflow-y-auto border-l border-[#BEB099] flex flex-col text-[#14213D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-[#BEB099] flex items-center justify-between sticky top-0 papier-mache-surface z-10">
          <div>
            <h2 className="text-base font-bold text-[#14213D]">Panier & Guest Checkout</h2>
            <p className="text-xs text-[#3A4966] mt-0.5">
              Commande invité sans compte · <span className="font-semibold text-[#15803D]">Livraison offerte</span> sur le Grand Abidjan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="p-2 text-[#3A4966] hover:text-[#14213D] rounded-none"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        {webhookState === 'confirmed' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#15803D] text-white lign-transition">
            <CheckCircle2 className="w-14 h-14 mb-4" strokeWidth={1.5} />
            <p className="font-mono-tabular text-xs uppercase tracking-widest opacity-90">
              Webhook {paymentProvider} Validé
            </p>
            <h3 className="text-2xl font-extrabold mt-2">
              {totals.hasTryOn ? 'Acompte 30 % confirmé' : 'Règlement intégral confirmé'}
            </h3>
            <p className="text-sm text-white/90 mt-3 max-w-xs">
              Génération de votre Lien Magique WhatsApp et connexion à votre espace Suivi & SAV (
              {whatsapp}).
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-semibold text-[#14213D]">Votre panier LIGN est vide.</p>
            <p className="text-xs text-[#3A4966] mt-2 max-w-xs">
              Sélectionnez une pièce dans le Studio pour activer le checkout électronique et les
              garanties Zero-Touch.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-5 py-3 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-none"
            >
              Retour au Studio
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
            <div className="p-4 sm:p-6 space-y-5">
              {/* Itemized list */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex gap-3.5 p-3.5 papier-mache-card border border-[#BEB099]"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-20 object-cover papier-mache-surface shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-[#14213D] truncate">
                          {item.product.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartKey)}
                          aria-label={`Supprimer ${item.product.name}`}
                          className="text-[#3A4966] hover:text-[#14213D] p-0.5 rounded-none"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="font-mono-tabular text-[11px] text-[#3A4966] mt-0.5">
                        {item.product.sku} · Taille {item.size}
                        {item.isTryOn3070 && item.backupSize
                          ? ` + Secours ${item.backupSize}`
                          : ''}
                      </p>
                      {item.isTryOn3070 && (
                        <p className="text-[11px] font-semibold text-[#B45309] mt-1">
                          Essai 30/70 : acompte{' '}
                          {formatFCFA(item.product.priceFcfa * item.quantity * 0.3)}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center border border-[#B4A68E] papier-mache-surface">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, -1)}
                            aria-label="Diminuer la quantité"
                            className="p-1.5 hover:bg-[#D2C5AF] rounded-none"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <span className="px-2.5 font-mono-tabular text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, 1)}
                            aria-label="Augmenter la quantité"
                            className="p-1.5 hover:bg-[#D2C5AF] rounded-none"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                        <span className="font-mono-tabular text-xs font-bold text-[#14213D]">
                          {formatFCFA(item.product.priceFcfa * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* COLLAPSIBLE DROPDOWN: Exécution logistique & garanties Zero-Touch */}
              <div className="border border-[#BEB099] papier-mache-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setGuaranteesOpen((prev) => !prev)}
                  aria-expanded={guaranteesOpen}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#C6B89E]/50 lign-transition rounded-none"
                >
                  <div>
                    <p className="text-xs font-bold text-[#14213D]">
                      Exécution logistique & garanties Zero-Touch
                    </p>
                    <p className="text-[11px] text-[#3A4966] mt-0.5">
                      Zones Grand Abidjan · Essai 30/70 · OTP & Avoir +10 %
                    </p>
                  </div>
                  {guaranteesOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.5} />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.5} />
                  )}
                </button>

                {guaranteesOpen && (
                  <div className="px-4 pb-4 pt-2.5 border-t border-[#BEB099] space-y-3.5 text-xs papier-mache-surface">
                    <div>
                      <p className="font-mono-tabular font-bold text-[#14213D]">
                        01. Prix Net TTC · Livraison offerte Grand Abidjan
                      </p>
                      <p className="text-[#3A4966] mt-1 leading-relaxed">
                        Départs quotidiens par vagues : 11h00 GMT (avant 10h00) et 15h30 GMT (avant
                        14h30).
                      </p>
                      <div className="mt-2 space-y-1 text-[11px] text-[#3A4966]">
                        {DELIVERY_ZONES.map((z) => (
                          <div key={z.id} className="flex justify-between gap-2">
                            <span className="font-mono-tabular font-semibold text-[#14213D]">
                              {z.id.replace('_', ' ')}
                            </span>
                            <span className="text-right">{z.communes.join(', ')}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-[#BEB099]">
                      <p className="font-mono-tabular font-bold text-[#B45309]">
                        02. Essai LIGN 30/70 Zero-Touch (Chaussures)
                      </p>
                      <p className="text-[#3A4966] mt-1 leading-relaxed">
                        Acompte 30 % en ligne + pointure de secours gratuite embarquée. Essayage 10
                        min sur place, puis solde 70 % par QR Code marchand. En cas de refus,
                        l’acompte est convertible à 100 % en Avoir Boutique 60 jours.
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#BEB099]">
                      <p className="font-mono-tabular font-bold text-[#15803D]">
                        03. Zéro Espèces, OTP & Avoir +10 %
                      </p>
                      <p className="text-[#3A4966] mt-1 leading-relaxed">
                        Remise certifiée par code OTP à 4 chiffres (Loi n° 2013-546). Échange
                        gratuit 48h ou Avoir Boutique bonifié +10 % valable 6 mois.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {storeCreditFcfa > 0 && (
                <div className="p-3.5 border border-[#15803D] papier-mache-bg flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#15803D]">
                      Avoir Boutique LIGN disponible
                    </p>
                    <p className="font-mono-tabular text-xs text-[#14213D] mt-0.5">
                      Solde : {formatFCFA(storeCreditFcfa)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setApplyCredit((prev) => !prev)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-none border ${
                      applyCredit
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'papier-mache-surface text-[#14213D] border-[#B4A68E]'
                    }`}
                  >
                    {applyCredit ? 'Appliqué' : 'Utiliser'}
                  </button>
                </div>
              )}

              {/* Guest Coordinates */}
              <div className="space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3A4966]">
                  1. Coordonnées & Livraison Grand Abidjan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">Nom complet</span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 text-sm papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">
                      WhatsApp (Lien Magique & OTP)
                    </span>
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 text-sm font-mono-tabular papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">Zone Grand Abidjan</span>
                    <select
                      value={zone}
                      onChange={(e) => handleZoneSelect(e.target.value as DeliveryZoneId)}
                      className="mt-1 w-full px-3 py-2.5 text-sm papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                    >
                      {DELIVERY_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">Commune</span>
                    <select
                      value={commune}
                      onChange={(e) => setCommune(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 text-sm papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                    >
                      {selectedZoneObj.communes.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#14213D]">
                    Repère géographique précis (quartier, rue, portail)
                  </span>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 text-sm papier-mache-bg border border-[#B4A68E] rounded-none focus:border-[#14213D] outline-none text-[#14213D]"
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWave('VAGUE_11H00')}
                    className={`p-3 text-left rounded-none border lign-transition ${
                      wave === 'VAGUE_11H00'
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                        : 'papier-mache-bg text-[#14213D] border-[#B4A68E]'
                    }`}
                  >
                    <span className="block font-mono-tabular text-xs font-bold">
                      Vague 11h00 GMT
                    </span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Validation avant 10h00
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWave('VAGUE_15H30')}
                    className={`p-3 text-left rounded-none border lign-transition ${
                      wave === 'VAGUE_15H30'
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                        : 'papier-mache-bg text-[#14213D] border-[#B4A68E]'
                    }`}
                  >
                    <span className="block font-mono-tabular text-xs font-bold">
                      Vague 15h30 GMT
                    </span>
                    <span className="block text-[11px] opacity-80 mt-0.5">
                      Validation avant 14h30
                    </span>
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#3A4966]">
                  2. Paiement 100 % Électronique (Zero Cash)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PAYMENT_PROVIDERS.map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => setPaymentProvider(provider)}
                      className={`py-2.5 px-3 text-xs font-semibold rounded-none border lign-transition whitespace-nowrap ${
                        paymentProvider === provider
                          ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                          : 'papier-mache-bg text-[#14213D] border-[#B4A68E] hover:border-[#14213D]'
                      }`}
                    >
                      {provider}
                    </button>
                  ))}
                </div>

                <div className="p-3.5 border border-[#B45309]/50 papier-mache-bg flex items-start gap-2.5">
                  <ShieldAlert
                    className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                    strokeWidth={1.5}
                  />
                  <p className="text-xs text-[#3A4966] leading-relaxed">
                    <strong className="text-[#B45309]">Règle Zéro Espèces :</strong> aucun liquide
                    ni transfert sur le numéro personnel du livreur n’est libératoire. Le code OTP
                    n’est généré qu’à réception du webhook marchand.
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedCgv}
                  onChange={(e) => setAcceptedCgv(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#14213D] rounded-none shrink-0"
                />
                <span className="text-xs text-[#3A4966] leading-relaxed">
                  J’accepte les{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('cgv')}
                    className="text-[#14213D] underline underline-offset-2 font-medium"
                  >
                    Conditions Générales de Vente
                  </button>{' '}
                  et la{' '}
                  <button
                    type="button"
                    onClick={() => onOpenLegal('artci')}
                    className="text-[#14213D] underline underline-offset-2 font-medium"
                  >
                    Politique de Confidentialité ARTCI
                  </button>
                  .
                </span>
              </label>

              {formError && <p className="text-xs font-semibold text-[#B45309]">{formError}</p>}
            </div>

            <div className="p-4 sm:p-6 border-t border-[#BEB099] papier-mache-card space-y-3">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#3A4966]">Valeur totale commande (TTC)</span>
                  <span className="font-mono-tabular font-medium text-[#14213D]">
                    {formatFCFA(totals.totalOrder)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#3A4966]">Livraison Grand Abidjan ({commune})</span>
                  <span className="font-mono-tabular font-semibold text-[#15803D]">
                    Offerte (0 FCFA)
                  </span>
                </div>
                {totals.creditUsed > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#15803D]">Avoir Boutique déduit</span>
                    <span className="font-mono-tabular font-semibold text-[#15803D]">
                      − {formatFCFA(totals.creditUsed)}
                    </span>
                  </div>
                )}
                {totals.tryOnBalanceLater > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#B45309]">Solde 70 % à payer après essayage</span>
                    <span className="font-mono-tabular font-semibold text-[#B45309]">
                      {formatFCFA(totals.tryOnBalanceLater)}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#B4A68E] flex justify-between items-baseline gap-2">
                  <span className="text-sm font-bold text-[#14213D]">
                    {totals.hasTryOn ? 'À régler maintenant (30 %)' : 'Net à payer maintenant'}
                  </span>
                  <span className="lign-text-price text-[#14213D]">
                    {formatFCFA(totals.immediatePayable)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={webhookState === 'processing'}
                className="w-full py-4 px-5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] disabled:opacity-60 rounded-none text-xs sm:text-sm font-bold font-mono-tabular lign-transition"
              >
                {webhookState === 'processing'
                  ? `VALIDATION ${paymentProvider.toUpperCase()} EN COURS...`
                  : `PAYER ${formatFCFA(totals.immediatePayable)} VIA ${paymentProvider.toUpperCase()}`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
