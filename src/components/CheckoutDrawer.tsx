import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  Loader2,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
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
import { SwipeableSheet } from './SwipeableSheet';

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

const ALL_COMMUNES: string[] = DELIVERY_ZONES.flatMap((z) => z.communes);

function resolveInternalZoneForCommune(communeName: string): DeliveryZoneId {
  const matched = DELIVERY_ZONES.find((z) =>
    z.communes.some((c) => c.toLowerCase() === communeName.toLowerCase())
  );
  return matched?.id ?? 'ZONE_1';
}

interface DeliverySlotOption {
  wave: DeliveryWave;
  dateLabel: string;
  intervalLabel: string;
}

function buildDeliverySlotOptions(): DeliverySlotOption[] {
  const now = new Date();
  const abidjanHour = now.getUTCHours();
  const abidjanMinute = now.getUTCMinutes();
  const totalMinutes = abidjanHour * 60 + abidjanMinute;

  const formatShortDate = (date: Date) =>
    new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Africa/Abidjan',
    })
      .format(date)
      .replace(/^\w/, (ch) => ch.toUpperCase());

  const today = new Date(now.getTime());
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const todayStr = `Aujourd’hui · ${formatShortDate(today)}`;
  const tomorrowStr = `Demain · ${formatShortDate(tomorrow)}`;

  // Internal cut-offs stay hidden; only the delivery date & possible time interval are shown
  if (totalMinutes < 10 * 60) {
    return [
      { wave: 'VAGUE_11H00', dateLabel: todayStr, intervalLabel: '11h00 – 14h00' },
      { wave: 'VAGUE_15H30', dateLabel: todayStr, intervalLabel: '15h30 – 19h00' },
    ];
  }
  if (totalMinutes < 14 * 60 + 30) {
    return [
      { wave: 'VAGUE_15H30', dateLabel: todayStr, intervalLabel: '15h30 – 19h00' },
      { wave: 'VAGUE_11H00', dateLabel: tomorrowStr, intervalLabel: '11h00 – 14h00' },
    ];
  }
  return [
    { wave: 'VAGUE_11H00', dateLabel: tomorrowStr, intervalLabel: '11h00 – 14h00' },
    { wave: 'VAGUE_15H30', dateLabel: tomorrowStr, intervalLabel: '15h30 – 19h00' },
  ];
}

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
  const deliverySlots = useMemo(() => buildDeliverySlotOptions(), [isOpen]);
  const [customerName, setCustomerName] = useState('Konan Marc-André');
  const [whatsapp, setWhatsapp] = useState(connectedPhone || '+225 07 59 12 44 80');
  const [commune, setCommune] = useState('Cocody');
  const [landmark, setLandmark] = useState('Deux-Plateaux Vallon, face station Shell');
  const [wave, setWave] = useState<DeliveryWave>(() => deliverySlots[0]?.wave ?? 'VAGUE_11H00');
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>('Wave');
  const [applyCredit, setApplyCredit] = useState<boolean>(storeCreditFcfa > 0);
  const [acceptedCgv, setAcceptedCgv] = useState<boolean>(false);
  const [webhookState, setWebhookState] = useState<'idle' | 'processing' | 'confirmed'>('idle');
  const [formError, setFormError] = useState<string>('');
  const [geoState, setGeoState] = useState<'idle' | 'locating' | 'shared' | 'error'>('idle');
  const [geoMeta, setGeoMeta] = useState<{ lat: number; lng: number; accuracy?: number } | null>(
    null
  );
  const [geoErrorMsg, setGeoErrorMsg] = useState<string>('');
  const [expressLocationOnly, setExpressLocationOnly] = useState<boolean>(false);

  // Shared Cart (Payeur Délégué) state
  const [sharedCartLink, setSharedCartLink] = useState<{ token: string; url: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Internal logistics zone — computed silently from commune, never exposed to client
  const internalZone = useMemo(() => resolveInternalZoneForCommune(commune), [commune]);

  useEffect(() => {
    if (connectedPhone) {
      setWhatsapp(connectedPhone);
    }
  }, [connectedPhone]);

  useEffect(() => {
    if (isOpen && deliverySlots.length > 0) {
      setWave((prev) =>
        deliverySlots.some((s) => s.wave === prev) ? prev : deliverySlots[0].wave
      );
    }
    if (!isOpen) {
      setSharedCartLink(null);
      setCopiedLink(false);
    }
  }, [isOpen, deliverySlots]);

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

  const detectAbidjanCommuneFromCoords = (lat: number, lng: number): string | null => {
    if (lat < 5.15 || lat > 5.55 || lng < -4.25 || lng > -3.65) return null;
    const hubs: Array<{ commune: string; lat: number; lng: number }> = [
      { commune: 'Cocody', lat: 5.3599, lng: -3.987 },
      { commune: 'Plateau', lat: 5.3235, lng: -4.0244 },
      { commune: 'Adjamé', lat: 5.3519, lng: -4.0226 },
      { commune: 'Marcory', lat: 5.3027, lng: -3.9827 },
      { commune: 'Koumassi', lat: 5.2951, lng: -3.9511 },
      { commune: 'Treichville', lat: 5.3046, lng: -4.0119 },
      { commune: 'Port-Bouët', lat: 5.257, lng: -3.9277 },
      { commune: 'Yopougon', lat: 5.3396, lng: -4.085 },
      { commune: 'Attécoubé', lat: 5.3352, lng: -4.0419 },
      { commune: 'Abobo', lat: 5.4231, lng: -4.0155 },
      { commune: 'Anyama', lat: 5.4946, lng: -4.0518 },
    ];
    let best = hubs[0];
    let minDist = Infinity;
    for (const h of hubs) {
      const d = Math.hypot(lat - h.lat, lng - h.lng);
      if (d < minDist) {
        minDist = d;
        best = h;
      }
    }
    return best.commune;
  };

  const handleShareCurrentLocation = (enableExpressMode = false) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoState('error');
      setGeoErrorMsg('La géolocalisation n’est pas prise en charge par ce navigateur.');
      return;
    }

    setGeoState('locating');
    setGeoErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        const accuracy = Number.isFinite(position.coords.accuracy)
          ? Math.round(position.coords.accuracy)
          : undefined;

        const detectedCommune = detectAbidjanCommuneFromCoords(lat, lng);
        if (detectedCommune) {
          setCommune(detectedCommune);
        }

        const gpsPin = `GPS ${lat}, ${lng} (https://maps.google.com/?q=${lat},${lng})`;
        setLandmark((prev) => {
          if (enableExpressMode) return gpsPin;
          const cleanedPrev = prev
            .replace(
              /\s*·?\s*GPS\s+[-0-9.]+,\s*[-0-9.]+\s*\(https:\/\/maps\.google\.com\/\?q=[-0-9.,]+\)/gi,
              ''
            )
            .trim();
          return cleanedPrev ? `${cleanedPrev} · ${gpsPin}` : gpsPin;
        });

        setGeoMeta({ lat, lng, accuracy });
        setGeoState('shared');
        if (enableExpressMode) {
          setExpressLocationOnly(true);
        }
      },
      (err) => {
        setGeoState('error');
        if (err.code === err.PERMISSION_DENIED) {
          setGeoErrorMsg(
            'Autorisation de localisation refusée. Activez la position ou remplissez votre repère manuellement.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoErrorMsg('Délai dépassé lors de la détection GPS. Réessayez.');
        } else {
          setGeoErrorMsg('Position indisponible pour le moment. Saisissez votre repère manuellement.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 30000,
      }
    );
  };

  const handleShareCart = () => {
    if (items.length === 0) return;
    const created = onCreateSharedCart({
      creatorName: customerName.trim() || 'Client LIGN',
      creatorWhatsapp: whatsapp.trim() || '+225 07 00 00 00 00',
      zone: internalZone,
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
      setFormError(
        'Veuillez renseigner votre nom, numéro WhatsApp et votre localisation ou repère de livraison.'
      );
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
          customerEmail: undefined,
          newsletterOptIn: false,
          whatsapp: whatsapp.trim(),
          zone: internalZone,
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

  const selectedSlot =
    deliverySlots.find((slot) => slot.wave === wave) ?? deliverySlots[0];

  return (
    <div
      className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-stretch justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Panier Checkout LIGN"
      onClick={onClose}
    >
      <SwipeableSheet
        onClose={onClose}
        className="w-full sm:max-w-[520px] papier-mache-surface h-[94dvh] sm:h-full rounded-t-[28px] sm:rounded-l-[28px] sm:rounded-tr-none overflow-y-auto border-t sm:border-t-0 sm:border-l border-[#14213D]/12 ios-sheet-shadow ios-drawer-enter flex flex-col text-[#14213D]"
      >
        <div
          data-swipe-handle="true"
          className="sticky top-0 z-10 ios-glass-bar border-b border-[#14213D]/10 touch-none cursor-grab active:cursor-grabbing select-none"
        >
          <div className="pt-2 pb-0.5">
            <div className="ios-grabber" />
          </div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4.5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold tracking-[-0.015em] text-[#14213D]">
                Panier Checkout
              </h2>
              <p className="text-xs text-[#3A4966] mt-0.5">
                <span className="font-semibold text-[#15803D]">Livraison offerte</span>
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
              Paiement {paymentProvider} Validé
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
              Sélectionnez une pièce dans la Boutique pour activer le paiement électronique et la
              livraison offerte.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 px-6 py-3.5 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-[14px] shadow-[0_6px_18px_-6px_rgba(20,33,61,0.35)] lign-transition"
            >
              Retour à la Boutique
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

              {/* 1. Coordonnées & Livraison (Internal zones & logistics kept strictly behind the scenes) */}
              <div className="space-y-4 p-4 rounded-[20px] ios-surface-card">
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#3A4966]">
                  1. Coordonnées &amp; Livraison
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

                {/* Express Direct Location Sharing Option */}
                <div className="p-3.5 rounded-[15px] bg-[#14213D]/[0.045] border border-[#14213D]/14 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#14213D] inline-flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5 text-[#14213D] shrink-0" strokeWidth={2} />
                        Validation rapide par localisation
                      </p>
                      <p className="text-[11px] text-[#3A4966] mt-0.5 leading-snug">
                        Partagez votre position GPS en un geste au lieu de remplir toute l’adresse.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleShareCurrentLocation(true)}
                      disabled={geoState === 'locating'}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[11px] text-xs font-semibold whitespace-nowrap shrink-0 lign-transition cursor-pointer ${
                        geoState === 'shared'
                          ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                          : 'bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B]'
                      } disabled:opacity-60`}
                    >
                      {geoState === 'locating' ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" strokeWidth={2} />
                          <span>Localisation…</span>
                        </>
                      ) : geoState === 'shared' ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                          <span>Position active</span>
                        </>
                      ) : (
                        <>
                          <LocateFixed className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                          <span>Partager ma position</span>
                        </>
                      )}
                    </button>
                  </div>

                  {geoState === 'shared' && geoMeta && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#14213D]/10 text-[11px]">
                      <span className="font-medium text-[#15803D] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                        Position partagée ({commune} · {geoMeta.lat}, {geoMeta.lng}
                        {geoMeta.accuracy ? ` · ±${geoMeta.accuracy}m` : ''})
                      </span>
                      {expressLocationOnly && (
                        <button
                          type="button"
                          onClick={() => setExpressLocationOnly(false)}
                          className="text-[11px] font-semibold text-[#14213D] underline underline-offset-2"
                        >
                          Compléter l’adresse
                        </button>
                      )}
                    </div>
                  )}

                  {geoState === 'error' && geoErrorMsg && (
                    <p className="text-[11px] font-medium text-[#B45309]">{geoErrorMsg}</p>
                  )}
                </div>

                {/* Manual Address Fields (always available or collapsed when user chooses express GPS) */}
                {!expressLocationOnly && (
                  <div className="space-y-3">
                    <label className="block">
                      <span className="text-xs font-medium text-[#14213D]">Commune</span>
                      <select
                        value={commune}
                        onChange={(e) => setCommune(e.target.value)}
                        className="mt-1 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                      >
                        {ALL_COMMUNES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="checkout-landmark-input"
                        className="block text-xs font-medium text-[#14213D]"
                      >
                        Repère géographique précis
                      </label>
                      <div className="relative flex items-center">
                        <input
                          id="checkout-landmark-input"
                          type="text"
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Ex: Deux-Plateaux Vallon, face station Shell ou position GPS"
                          className="w-full pl-3.5 pr-[132px] py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => handleShareCurrentLocation(false)}
                          disabled={geoState === 'locating'}
                          title="Partager ma localisation GPS"
                          className={`absolute right-1.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[9px] text-[11px] font-semibold lign-transition cursor-pointer ${
                            geoState === 'shared'
                              ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                              : 'bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B]'
                          } disabled:opacity-60`}
                        >
                          {geoState === 'locating' ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" strokeWidth={2} />
                              <span>GPS…</span>
                            </>
                          ) : geoState === 'shared' ? (
                            <>
                              <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                              <span>Partagée</span>
                            </>
                          ) : (
                            <>
                              <LocateFixed className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                              <span>Ma position</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Delivery Date & Possible Time Interval Only (internal logistics hidden) */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-medium text-[#14213D] inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[#3A4966]" strokeWidth={1.9} />
                    Date et créneau horaire de livraison
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {deliverySlots.map((slot) => {
                      const active = wave === slot.wave;
                      return (
                        <button
                          key={slot.wave}
                          type="button"
                          onClick={() => setWave(slot.wave)}
                          className={`p-3 text-left rounded-[14px] border lign-transition ${
                            active
                              ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_6px_16px_-6px_rgba(20,33,61,0.35)]'
                              : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
                          }`}
                        >
                          <span className="block text-[11px] font-medium opacity-85">
                            {slot.dateLabel}
                          </span>
                          <span className="block font-mono-tabular text-xs font-bold mt-0.5">
                            {slot.intervalLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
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
                    le QR Code sont générés dès la confirmation du paiement.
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
                  <span className="text-[#3A4966]">
                    Livraison ({commune}
                    {selectedSlot ? ` · ${selectedSlot.intervalLabel}` : ''})
                  </span>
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
      </SwipeableSheet>
    </div>
  );
};
