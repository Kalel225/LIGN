import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Gift,
  Minus,
  Plus,
  Share2,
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
  SharedCart,
} from '../types/lign';
import { formatFCFA, playLignLockSound } from '../utils/sonicBranding';

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  connectedPhone: string;
  storeCreditFcfa: number;
  forceFullPrepay?: boolean;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onOpenLegal: (doc: LegalDocKey) => void;
  onCreateSharedCart: (payload: {
    creatorName: string;
    creatorWhatsapp: string;
    zone: DeliveryZoneId;
    commune: string;
    landmark: string;
    wave: DeliveryWave;
  }) => SharedCart;
  onPreviewSharedCart?: (token: string) => void;
  onCompleteOrder: (payload: {
    customerName: string;
    customerEmail?: string;
    newsletterOptIn: boolean;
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
  forceFullPrepay = false,
  onUpdateQty,
  onRemoveItem,
  onOpenLegal,
  onCreateSharedCart,
  onPreviewSharedCart,
  onCompleteOrder,
}) => {
  const [customerName, setCustomerName] = useState('Konan Marc-André');
  const [whatsapp, setWhatsapp] = useState(connectedPhone || '+225 07 59 12 44 80');
  const [customerEmail, setCustomerEmail] = useState('');
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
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

  // Shared Cart (Payeur Délégué) state
  const [sharedCartLink, setSharedCartLink] = useState<{ token: string; url: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (connectedPhone) {
      setWhatsapp(connectedPhone);
    }
  }, [connectedPhone]);

  useEffect(() => {
    if (!isOpen) {
      setSharedCartLink(null);
      setCopiedLink(false);
    }
  }, [isOpen]);

  const totals = useMemo(() => {
    let totalOrder = 0;
    let immediateBeforeCredit = 0;
    let tryOnBalanceLater = 0;
    let hasTryOn = false;

    for (const item of items) {
      const lineTotal = item.product.priceFcfa * item.quantity;
      totalOrder += lineTotal;
      if (item.isTryOn3070 && !forceFullPrepay) {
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
  }, [items, applyCredit, storeCreditFcfa, forceFullPrepay]);

  if (!isOpen) return null;

  const selectedZoneObj = DELIVERY_ZONES.find((z) => z.id === zone) || DELIVERY_ZONES[0];

  const handleZoneSelect = (nextZone: DeliveryZoneId) => {
    setZone(nextZone);
    const zObj = DELIVERY_ZONES.find((z) => z.id === nextZone);
    if (zObj && zObj.communes.length > 0) {
      setCommune(zObj.communes[0]);
    }
  };

  const handleShareCart = () => {
    if (items.length === 0) return;
    const created = onCreateSharedCart({
      creatorName: customerName.trim() || 'Client LIGN',
      creatorWhatsapp: whatsapp.trim() || '+225 07 00 00 00 00',
      zone,
      commune,
      landmark: landmark.trim() || commune,
      wave,
    });
    const url = `${window.location.origin}/?shared-cart=${created.token}`;
    setSharedCartLink({ token: created.token, url });
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          setCopiedLink(true);
          window.setTimeout(() => setCopiedLink(false), 2600);
        })
        .catch(() => {
          setCopiedLink(false);
        });
    }
  };

  const handleCopySharedUrl = () => {
    if (!sharedCartLink) return;
    navigator.clipboard?.writeText(sharedCartLink.url).then(() => {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2400);
    });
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
          customerEmail: customerEmail.trim() || undefined,
          newsletterOptIn,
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
      className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-stretch justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Panier et commande invité LIGN"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[520px] papier-mache-surface h-[94dvh] sm:h-full rounded-t-[28px] sm:rounded-l-[28px] sm:rounded-tr-none overflow-y-auto border-t sm:border-t-0 sm:border-l border-[#14213D]/12 ios-sheet-shadow ios-drawer-enter flex flex-col text-[#14213D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 ios-glass-bar border-b border-[#14213D]/10">
          <div className="sm:hidden pt-2.5 pb-1">
            <div className="ios-grabber" />
          </div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4.5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-[-0.015em] text-[#14213D]">
                Panier &amp; Guest Checkout
              </h2>
              <p className="text-xs text-[#3A4966] mt-0.5">
                Commande invité sans compte ·{' '}
                <span className="font-semibold text-[#15803D]">Livraison offerte</span> sur le Grand
                Abidjan
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le panier"
              className="w-9 h-9 rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D]/[0.13] text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {webhookState === 'confirmed' ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#15803D] text-white lign-transition">
            <div className="w-16 h-16 rounded-full bg-white/15 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10" strokeWidth={1.75} />
            </div>
            <p className="font-mono-tabular text-xs uppercase tracking-widest opacity-90">
              Webhook {paymentProvider} Validé
            </p>
            <h3 className="text-2xl font-extrabold tracking-[-0.02em] mt-2">
              {totals.hasTryOn ? 'Acompte 30 % confirmé' : 'Règlement intégral confirmé'}
            </h3>
            <p className="text-sm text-white/90 mt-3 max-w-xs leading-relaxed">
              Génération de votre Lien Magique WhatsApp, Code PIN + QR Code de remise ({whatsapp}).
            </p>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-semibold text-[#14213D]">Votre panier LIGN est vide.</p>
            <p className="text-xs text-[#3A4966] mt-2 max-w-xs leading-relaxed">
              Sélectionnez une pièce dans le Studio pour activer le checkout électronique et les
              garanties Zero-Touch.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-6 py-3.5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-[14px] shadow-[0_6px_18px_-6px_rgba(20,33,61,0.35)] lign-transition"
            >
              Retour au Studio
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between">
            <div className="p-4 sm:p-6 space-y-5">
              {forceFullPrepay && (
                <div className="p-3.5 rounded-[16px] border border-[#DC2626]/30 bg-[#DC2626]/[0.06] text-xs text-[#991B1B] flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>
                    <strong>Prépaiement 100 % requis :</strong> suite à vos précédentes évaluations
                    flotte (&lt; 3,0/5), l’option Essai 30/70 est temporairement désactivée sur ce
                    numéro.
                  </span>
                </div>
              )}

              {/* Itemized list */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.cartKey}
                    className="flex gap-3.5 p-3.5 rounded-[18px] ios-surface-card"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-20 rounded-[12px] object-cover papier-mache-surface shrink-0"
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
                          className="w-7 h-7 rounded-full hover:bg-[#14213D]/[0.08] text-[#3A4966] hover:text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                      <p className="font-mono-tabular text-[11px] text-[#3A4966] mt-0.5">
                        {item.product.sku} · Taille {item.size}
                        {item.isTryOn3070 && !forceFullPrepay && item.backupSize
                          ? ` + Secours ${item.backupSize}`
                          : ''}
                      </p>
                      {item.isTryOn3070 && !forceFullPrepay && (
                        <p className="text-[11px] font-semibold text-[#B45309] mt-1">
                          Essai 30/70 : acompte{' '}
                          {formatFCFA(item.product.priceFcfa * item.quantity * 0.3)}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-[11px] overflow-hidden border border-[#14213D]/14 bg-[#F3EDE3]/80">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, -1)}
                            aria-label="Diminuer la quantité"
                            className="p-1.5 hover:bg-[#14213D]/[0.08] lign-transition"
                          >
                            <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <span className="px-2.5 font-mono-tabular text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartKey, 1)}
                            aria-label="Augmenter la quantité"
                            className="p-1.5 hover:bg-[#14213D]/[0.08] lign-transition"
                          >
                            <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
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

              {/* PAYEUR DÉLÉGUÉ — PARTAGE DE PANIER À UN PROCHE */}
              <div className="rounded-[18px] border border-[#14213D]/15 bg-[#EFE8DC]/85 p-4 space-y-3 shadow-[0_1px_0_rgba(255,255,255,0.6)_inset]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#14213D] inline-flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-[#15803D]" strokeWidth={1.8} />
                      Faire payer ce panier par un proche
                    </p>
                    <p className="text-[11px] text-[#3A4966] mt-0.5 leading-relaxed">
                      Générez un lien sécurisé (valable 72h) à envoyer sur WhatsApp : votre proche
                      règle 30 % ou 100 % en ligne et vous êtes livré.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleShareCart}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[11px] border border-[#14213D]/25 bg-[#F5F1E8]/80 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold whitespace-nowrap shrink-0 lign-transition"
                  >
                    <Share2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    Partager ce panier
                  </button>
                </div>

                {sharedCartLink && (
                  <div className="pt-2.5 border-t border-[#14213D]/10 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={sharedCartLink.url}
                        className="flex-1 px-3 py-2 text-[11px] font-mono-tabular rounded-[10px] bg-[#F5F0E6] border border-[#14213D]/14"
                      />
                      <button
                        type="button"
                        onClick={handleCopySharedUrl}
                        className="inline-flex items-center gap-1 px-3 py-2 bg-[#14213D] text-[#F5F1E8] text-[11px] font-semibold rounded-[10px] shrink-0 lign-transition"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Copié
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                            Copier
                          </>
                        )}
                      </button>
                    </div>
                    {onPreviewSharedCart && (
                      <button
                        type="button"
                        onClick={() => onPreviewSharedCart(sharedCartLink.token)}
                        className="text-[11px] font-semibold text-[#15803D] underline underline-offset-4"
                      >
                        Ouvrir l’interface miroir du Payeur Délégué →
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* COLLAPSIBLE DROPDOWN: Exécution logistique & garanties Zero-Touch */}
              <div className="rounded-[18px] ios-surface-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setGuaranteesOpen((prev) => !prev)}
                  aria-expanded={guaranteesOpen}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#14213D]/[0.04] lign-transition"
                >
                  <div>
                    <p className="text-xs font-bold text-[#14213D]">
                      Exécution logistique &amp; garanties Zero-Touch
                    </p>
                    <p className="text-[11px] text-[#3A4966] mt-0.5">
                      Zones Grand Abidjan · Essai 30/70 · Double PIN+QR &amp; Avoir +10 %
                    </p>
                  </div>
                  {guaranteesOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.75} />
                  )}
                </button>

                {guaranteesOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#14213D]/10 space-y-3.5 text-xs bg-[#F5F0E6]/60">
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

                    <div className="pt-2.5 border-t border-[#14213D]/10">
                      <p className="font-mono-tabular font-bold text-[#B45309]">
                        02. Essai LIGN 30/70 Zero-Touch (Chaussures)
                      </p>
                      <p className="text-[#3A4966] mt-1 leading-relaxed">
                        Acompte 30 % en ligne + pointure de secours gratuite embarquée. Essayage 15
                        min sur place, puis solde 70 % par QR Code marchand. En cas de refus,
                        l’acompte est convertible à 100 % en Avoir Boutique 60 jours.
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#14213D]/10">
                      <p className="font-mono-tabular font-bold text-[#15803D]">
                        03. Zéro Espèces, Double Validation PIN+QR &amp; Avoir +10 %
                      </p>
                      <p className="text-[#3A4966] mt-1 leading-relaxed">
                        Remise certifiée par PIN 4 chiffres + scan QR Code dynamique (Loi n°
                        2013-546). Échange gratuit 48h ou Avoir Boutique bonifié +10 % valable 6
                        mois.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {storeCreditFcfa > 0 && (
                <div className="p-3.5 rounded-[18px] border border-[#15803D]/35 bg-[#15803D]/[0.06] flex items-center justify-between gap-3">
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
                    className={`px-3.5 py-2 text-xs font-semibold rounded-[11px] border lign-transition ${
                      applyCredit
                        ? 'bg-[#15803D] text-white border-[#15803D] shadow-sm'
                        : 'bg-[#F5F0E6] text-[#14213D] border-[#14213D]/15'
                    }`}
                  >
                    {applyCredit ? 'Appliqué' : 'Utiliser'}
                  </button>
                </div>
              )}

              {/* Guest Coordinates */}
              <div className="space-y-3.5 p-4 rounded-[20px] ios-surface-card">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#3A4966]">
                  1. Coordonnées &amp; Livraison Grand Abidjan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">Nom complet</span>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">
                      WhatsApp (Lien Magique &amp; PIN)
                    </span>
                    <input
                      type="tel"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                      required
                    />
                  </label>
                </div>

                {/* Optional Email & Drop Alerts Opt-in */}
                <div className="space-y-2.5">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">
                      E-mail <span className="text-[#3A4966] font-normal">(optionnel — reçu PDF &amp; alertes Drops)</span>
                    </span>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="nom@exemple.ci"
                      className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                    />
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer text-[11px] text-[#3A4966]">
                    <input
                      type="checkbox"
                      checked={newsletterOptIn}
                      onChange={(e) => setNewsletterOptIn(e.target.checked)}
                      className="w-4 h-4 accent-[#14213D] rounded-[4px]"
                    />
                    <span>M’avertir des prochains Drops Streetwear Vendredi 18h GMT</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14213D]">Zone Grand Abidjan</span>
                    <select
                      value={zone}
                      onChange={(e) => handleZoneSelect(e.target.value as DeliveryZoneId)}
                      className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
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
                      className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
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
                    className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWave('VAGUE_11H00')}
                    className={`p-3 text-left rounded-[14px] border lign-transition ${
                      wave === 'VAGUE_11H00'
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_6px_16px_-6px_rgba(20,33,61,0.35)]'
                        : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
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
                    className={`p-3 text-left rounded-[14px] border lign-transition ${
                      wave === 'VAGUE_15H30'
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_6px_16px_-6px_rgba(20,33,61,0.35)]'
                        : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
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
              <div className="space-y-3 p-4 rounded-[20px] ios-surface-card">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#3A4966]">
                  2. Paiement 100 % Électronique (Zero Cash)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PAYMENT_PROVIDERS.map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => setPaymentProvider(provider)}
                      className={`py-2.5 px-3 text-xs font-semibold rounded-[12px] border lign-transition whitespace-nowrap ${
                        paymentProvider === provider
                          ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_4px_12px_-4px_rgba(20,33,61,0.35)]'
                          : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
                      }`}
                    >
                      {provider}
                    </button>
                  ))}
                </div>

                <div className="p-3.5 rounded-[14px] border border-[#B45309]/25 bg-[#B45309]/[0.06] flex items-start gap-2.5">
                  <ShieldAlert
                    className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                  />
                  <p className="text-xs text-[#3A4966] leading-relaxed">
                    <strong className="text-[#B45309]">Règle Zéro Espèces :</strong> aucun liquide
                    ni transfert sur le numéro personnel du livreur n’est libératoire. Le code PIN et
                    le QR Code ne sont générés qu’à réception du webhook marchand.
                  </p>
                </div>
              </div>

              <label className="flex items-start gap-3 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={acceptedCgv}
                  onChange={(e) => setAcceptedCgv(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#14213D] rounded-[4px] shrink-0"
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

              {formError && <p className="text-xs font-semibold text-[#B45309] px-1">{formError}</p>}
            </div>

            <div className="p-4 sm:p-6 pb-safe border-t border-[#14213D]/10 ios-glass-bar space-y-3.5">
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
                <div className="pt-2.5 border-t border-[#14213D]/12 flex justify-between items-baseline gap-2">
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
                className="w-full min-h-[52px] py-3.5 px-5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] disabled:opacity-60 rounded-[15px] text-xs sm:text-sm font-bold font-mono-tabular shadow-[0_10px_24px_-8px_rgba(20,33,61,0.45)] lign-transition"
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
