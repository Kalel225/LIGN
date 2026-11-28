import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Menu, ShoppingBag, X } from 'lucide-react';
import { AdminPortalView } from './components/AdminPortalView';
import { BrandOpsHubView } from './components/BrandOpsHubView';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import { LegalModal } from './components/LegalModal';
import { LignWordmark } from './components/LignWordmark';
import { LivreurPwaView } from './components/LivreurPwaView';
import {
  MagicLinkTrackingView,
  normalizePhoneDigits,
} from './components/MagicLinkTrackingView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { StorefrontView } from './components/StorefrontView';
import {
  INITIAL_COURIERS,
  INITIAL_HERO_MANNEQUIN,
  INITIAL_ORDERS,
  PRODUCTS as INITIAL_PRODUCTS,
} from './data/catalog';
import {
  AppView,
  CartItem,
  Courier,
  DeliveryWave,
  DeliveryZoneId,
  HeroMannequinLook,
  LegalDocKey,
  Order,
  PaymentProvider,
  Product,
  ProductCategory,
} from './types/lign';
import {
  formatFCFA,
  formatTimeNow,
  generateOrderId,
  generateOtpCode,
} from './utils/sonicBranding';

const STORAGE_KEY_ORDERS = 'lign_abidjan_orders_v1';
const STORAGE_KEY_PRODUCTS = 'lign_abidjan_products_v1';
const STORAGE_KEY_FEMME_MIGRATED = 'lign_abidjan_femme_studio_migrated_v2';
const STORAGE_KEY_COURIERS = 'lign_abidjan_couriers_v1';
const STORAGE_KEY_HERO_MANNEQUIN = 'lign_abidjan_hero_mannequin_v1';
const STORAGE_KEY_CREDITS_BY_PHONE = 'lign_abidjan_credits_by_phone_v1';
const STORAGE_KEY_CONNECTED_PHONE = 'lign_abidjan_connected_phone_v1';
const STORAGE_KEY_CONNECTED_COURIER = 'lign_abidjan_connected_courier_v1';
const STORAGE_KEY_HAS_VALIDATED_ORDER = 'lign_abidjan_has_validated_order_v1';
const STORAGE_KEY_BAT = 'lign_abidjan_bat_v1';
const STORAGE_KEY_ROADMAP = 'lign_abidjan_roadmap_v1';

const NEW_FEMME_PRODUCT_IDS = [
  'blazer-cropped-ecru',
  'jupe-midi-architecture',
  'mini-sac-architecture',
  'escarpin-slingback-mat',
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function resolveViewFromLocation(): AppView {
  if (typeof window === 'undefined') return 'storefront';
  const pathname = window.location.pathname.toLowerCase();
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin';
  if (pathname === '/livreur' || pathname.startsWith('/livreur/')) return 'livreur';
  const appParam = new URLSearchParams(window.location.search).get('app');
  if (appParam === 'admin') return 'admin';
  if (appParam === 'livreur') return 'livreur';
  return 'storefront';
}

function getPathForView(view: AppView): string {
  if (view === 'admin') return '/admin';
  if (view === 'livreur') return '/livreur';
  return '/';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => resolveViewFromLocation());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioCategory, setStudioCategory] = useState<'Tout' | ProductCategory>('Tout');
  const [cartOpen, setCartOpen] = useState(false);
  const [cartJustAddedFlash, setCartJustAddedFlash] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = loadJson<Product[]>(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS);
    let alreadyMigrated = false;
    try {
      alreadyMigrated = localStorage.getItem(STORAGE_KEY_FEMME_MIGRATED) === '1';
    } catch {
      alreadyMigrated = false;
    }
    if (!alreadyMigrated) {
      const existingIds = new Set(stored.map((p) => p.id));
      const missingFemme = INITIAL_PRODUCTS.filter(
        (p) => NEW_FEMME_PRODUCT_IDS.includes(p.id) && !existingIds.has(p.id)
      );
      try {
        localStorage.setItem(STORAGE_KEY_FEMME_MIGRATED, '1');
      } catch {
        // Ignore storage quota errors
      }
      if (missingFemme.length > 0) {
        return [...stored, ...missingFemme];
      }
    }
    return stored;
  });
  const [couriers, setCouriers] = useState<Courier[]>(() =>
    loadJson<Courier[]>(STORAGE_KEY_COURIERS, INITIAL_COURIERS)
  );
  const [heroMannequin, setHeroMannequin] = useState<HeroMannequinLook>(() => {
    const stored = loadJson<Partial<HeroMannequinLook>>(
      STORAGE_KEY_HERO_MANNEQUIN,
      INITIAL_HERO_MANNEQUIN
    );
    const shouldUpgradeMaleImage =
      !stored.image ||
      stored.image.includes('hero_abidjan_editorial_1795379634620.jpg') ||
      stored.image.includes('hero_abidjan_full_look_1795651718759.jpg');
    const shouldUpgradeFemale =
      !stored.female ||
      !stored.female.image ||
      stored.female.image.includes('hero_mannequin_female_studio_1795834113904.jpg');
    return {
      ...INITIAL_HERO_MANNEQUIN,
      ...stored,
      image: shouldUpgradeMaleImage ? INITIAL_HERO_MANNEQUIN.image : stored.image!,
      watchProductId:
        stored.watchProductId !== undefined
          ? stored.watchProductId
          : INITIAL_HERO_MANNEQUIN.watchProductId,
      female: shouldUpgradeFemale
        ? INITIAL_HERO_MANNEQUIN.female
        : {
            ...INITIAL_HERO_MANNEQUIN.female,
            ...stored.female,
          },
    };
  });
  const [orders, setOrders] = useState<Order[]>(() =>
    loadJson<Order[]>(STORAGE_KEY_ORDERS, INITIAL_ORDERS)
  );
  const [activeOrderId, setActiveOrderId] = useState<string>(() => orders[0]?.id || 'LG-8942');
  const [connectedPhone, setConnectedPhone] = useState<string>(() =>
    loadJson<string>(STORAGE_KEY_CONNECTED_PHONE, '')
  );
  const [connectedCourierId, setConnectedCourierId] = useState<string>(() =>
    loadJson<string>(STORAGE_KEY_CONNECTED_COURIER, '')
  );
  const [hasValidatedOrder, setHasValidatedOrder] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEY_HAS_VALIDATED_ORDER, false)
  );
  const [creditsByPhone, setCreditsByPhone] = useState<Record<string, number>>(() =>
    loadJson<Record<string, number>>(STORAGE_KEY_CREDITS_BY_PHONE, {})
  );
  const [batChecks, setBatChecks] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEY_BAT, {
      '01': true,
      '02': true,
      '03': true,
      '04': true,
    })
  );
  const [roadmapChecks, setRoadmapChecks] = useState<Record<string, boolean>>(() =>
    loadJson<Record<string, boolean>>(STORAGE_KEY_ROADMAP, {
      's1-1': true,
      's1-2': true,
    })
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(products));
    } catch {
      // Ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_COURIERS, JSON.stringify(couriers));
    } catch {
      // Ignore storage quota errors
    }
  }, [couriers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HERO_MANNEQUIN, JSON.stringify(heroMannequin));
    } catch {
      // Ignore storage quota errors
    }
  }, [heroMannequin]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONNECTED_PHONE, JSON.stringify(connectedPhone));
    } catch {
      // Ignore storage quota errors
    }
  }, [connectedPhone]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CONNECTED_COURIER, JSON.stringify(connectedCourierId));
    } catch {
      // Ignore storage quota errors
    }
  }, [connectedCourierId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HAS_VALIDATED_ORDER, JSON.stringify(hasValidatedOrder));
    } catch {
      // Ignore storage quota errors
    }
  }, [hasValidatedOrder]);

  // Sync browser Back/Forward navigation between storefront (/), /admin, and /livreur
  useEffect(() => {
    const handlePopState = () => {
      setActiveView(resolveViewFromLocation());
      setMobileMenuOpen(false);
      setStudioOpen(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Cross-tab synchronization when /admin or /livreur is open in a separate browser tab/PWA window
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (!e.newValue) return;
      try {
        if (e.key === STORAGE_KEY_PRODUCTS) setProducts(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_COURIERS) setCouriers(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_HERO_MANNEQUIN) setHeroMannequin(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_ORDERS) setOrders(JSON.parse(e.newValue));
      } catch {
        // Ignore malformed storage payload
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Switch active PWA Web App Manifest & page title dynamically for external Admin & Livreur apps
  useEffect(() => {
    const manifestHref =
      activeView === 'livreur'
        ? '/manifest-livreur.webmanifest'
        : activeView === 'admin'
          ? '/manifest-admin.webmanifest'
          : '/manifest.webmanifest';

    let link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'manifest';
      document.head.appendChild(link);
    }
    if (link.getAttribute('href') !== manifestHref) {
      link.setAttribute('href', manifestHref);
    }

    const appleTitle = document.querySelector<HTMLMetaElement>(
      'meta[name="apple-mobile-web-app-title"]'
    );
    if (appleTitle) {
      appleTitle.setAttribute(
        'content',
        activeView === 'livreur'
          ? 'LIGN Livreur'
          : activeView === 'admin'
            ? 'LIGN Admin'
            : 'LIGN'
      );
    }

    document.title =
      activeView === 'livreur'
        ? 'LIGN Livreur — Tournée Terrain'
        : activeView === 'admin'
          ? 'LIGN Admin — Gestion & Flotte'
          : 'LIGN — La Ligne Claire du Vestiaire Abidjanais';
  }, [activeView]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CREDITS_BY_PHONE, JSON.stringify(creditsByPhone));
    } catch {
      // Ignore storage quota errors
    }
  }, [creditsByPhone]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BAT, JSON.stringify(batChecks));
    } catch {
      // Ignore storage quota errors
    }
  }, [batChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ROADMAP, JSON.stringify(roadmapChecks));
    } catch {
      // Ignore storage quota errors
    }
  }, [roadmapChecks]);

  const currentPhoneKey = useMemo(
    () => (connectedPhone ? normalizePhoneDigits(connectedPhone) : ''),
    [connectedPhone]
  );

  const currentStoreCreditFcfa = currentPhoneKey ? creditsByPhone[currentPhoneKey] ?? 0 : 0;

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3400);
  };

  const totalCartItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleOpenStudio = (category: 'Tout' | ProductCategory = 'Tout') => {
    setStudioCategory(category);
    setActiveView('storefront');
    setStudioOpen(true);
    setMobileMenuOpen(false);
  };

  const handleAddToCart = (
    product: Product,
    size: string,
    isTryOn3070: boolean,
    backupSize?: string
  ) => {
    const cartKey = `${product.id}__${size}__${isTryOn3070 ? `tryon__${backupSize || ''}` : 'full'}`;
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) => (i.cartKey === cartKey ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { cartKey, product, size, quantity: 1, isTryOn3070, backupSize }];
    });
    setCartJustAddedFlash(true);
    window.setTimeout(() => setCartJustAddedFlash(false), 750);
    setCartOpen(true);
    showToast(
      isTryOn3070
        ? `${product.name} (${size}${backupSize ? ` + ${backupSize}` : ''}) ajouté en Essai 30/70.`
        : `${product.name} (${size}) ajouté au panier — Livraison offerte.`
    );
  };

  const handleUpdateCartQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleCompleteOrder = (payload: {
    customerName: string;
    whatsapp: string;
    zone: DeliveryZoneId;
    commune: string;
    landmark: string;
    wave: DeliveryWave;
    paymentProvider: PaymentProvider;
    applyStoreCredit: boolean;
  }) => {
    const phoneKey = normalizePhoneDigits(payload.whatsapp);
    const availableCredit = creditsByPhone[phoneKey] ?? 0;

    let totalFcfa = 0;
    let immediateBeforeCredit = 0;
    let tryOnBalanceLater = 0;
    let isTryOn3070 = false;

    for (const item of cart) {
      const lineTotal = item.product.priceFcfa * item.quantity;
      totalFcfa += lineTotal;
      if (item.isTryOn3070) {
        isTryOn3070 = true;
        const dep = Math.round(lineTotal * 0.3);
        immediateBeforeCredit += dep;
        tryOnBalanceLater += lineTotal - dep;
      } else {
        immediateBeforeCredit += lineTotal;
      }
    }

    const creditAppliedFcfa = payload.applyStoreCredit
      ? Math.min(availableCredit, immediateBeforeCredit)
      : 0;
    const paidNow = Math.max(0, immediateBeforeCredit - creditAppliedFcfa);

    if (creditAppliedFcfa > 0) {
      setCreditsByPhone((prev) => ({
        ...prev,
        [phoneKey]: Math.max(0, (prev[phoneKey] ?? 0) - creditAppliedFcfa),
      }));
    }

    const assignedCourier =
      couriers.find(
        (c) =>
          (c.status === 'ACTIF' || c.status === 'EN_TOURNÉE') &&
          c.zone === payload.zone &&
          c.wave === payload.wave
      ) ||
      couriers.find((c) => c.status === 'ACTIF' || c.status === 'EN_TOURNÉE') ||
      couriers[0];

    const { id, magicCode } = generateOrderId();
    const nowTime = formatTimeNow();
    const newOrder: Order = {
      id,
      magicCode,
      createdAt: `Aujourd’hui · ${nowTime} GMT`,
      customerName: payload.customerName,
      whatsapp: payload.whatsapp,
      zone: payload.zone,
      commune: payload.commune,
      landmark: payload.landmark,
      wave: payload.wave,
      paymentProvider: payload.paymentProvider,
      providerTxId: `TX-ABJ-${Math.floor(100000 + Math.random() * 900000)}`,
      items: [...cart],
      totalFcfa,
      creditAppliedFcfa,
      amountPaidFcfa: paidNow + creditAppliedFcfa,
      amountDueFcfa: tryOnBalanceLater,
      isTryOn3070,
      status: 'OUT_FOR_DELIVERY',
      otpCode: generateOtpCode(),
      sealVerified: true,
      courierId: assignedCourier?.id,
      courierName: assignedCourier?.fullName || 'Diallo Souleymane',
      courierVehicle: assignedCourier
        ? `${assignedCourier.code} · ${assignedCourier.vehicle}`
        : 'Flotte LIGN #04 · Moto Électrique',
      chatMessages: [
        {
          id: `sys-${Date.now()}`,
          sender: 'SYSTEM',
          text: isTryOn3070
            ? `Acompte 30 % (${formatFCFA(paidNow + creditAppliedFcfa)}) confirmé via ${payload.paymentProvider}. Solde 70 % (${formatFCFA(tryOnBalanceLater)}) à régler après essayage 10 min.`
            : `Règlement intégral (${formatFCFA(totalFcfa)}) confirmé via ${payload.paymentProvider}. Solde dû : 0 FCFA. Votre Code OTP à 4 chiffres est actif.`,
          timestamp: nowTime,
        },
      ],
    };

    // Decrement warehouse stock for ordered items
    setProducts((prev) =>
      prev.map((prod) => {
        const matchedItems = cart.filter((ci) => ci.product.id === prod.id);
        if (matchedItems.length === 0) return prod;
        const nextStock = { ...prod.stockBySize };
        for (const ci of matchedItems) {
          nextStock[ci.size] = Math.max(0, (nextStock[ci.size] ?? 0) - ci.quantity);
        }
        return { ...prod, stockBySize: nextStock };
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    setConnectedPhone(payload.whatsapp);
    setHasValidatedOrder(true);
    setActiveOrderId(newOrder.id);
    setCart([]);
    setCartOpen(false);
    setActiveView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Commande #${newOrder.id} confirmée — Suivi ouvert pour ${payload.whatsapp}.`);
  };

  // --- ADMIN CRUD: ARTICLES ---
  const handleSaveProduct = (saved: Product) => {
    setProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
    showToast(`Article « ${saved.name} » enregistré dans le Studio.`);
  };

  const handleDeleteProduct = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    if (target) showToast(`Article « ${target.name} » supprimé du catalogue.`);
  };

  const handleAdjustProductStock = (productId: string, size: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const nextQty = Math.max(0, (p.stockBySize[size] ?? 0) + delta);
        return { ...p, stockBySize: { ...p.stockBySize, [size]: nextQty } };
      })
    );
  };

  // --- ADMIN CRUD: LIVREURS ---
  const handleSaveCourier = (saved: Courier) => {
    setCouriers((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
    setOrders((prev) =>
      prev.map((o) =>
        o.courierId === saved.id
          ? {
              ...o,
              courierName: saved.fullName,
              courierVehicle: `${saved.code} · ${saved.vehicle}`,
            }
          : o
      )
    );
    showToast(`Livreur « ${saved.fullName} » mis à jour.`);
  };

  const handleDeleteCourier = (courierId: string) => {
    const target = couriers.find((c) => c.id === courierId);
    setCouriers((prev) => prev.filter((c) => c.id !== courierId));
    if (target) showToast(`Livreur « ${target.fullName} » retiré de la flotte.`);
  };

  const handleAssignOrderCourier = (orderId: string, courierId: string) => {
    const driver = couriers.find((c) => c.id === courierId);
    if (!driver) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              courierId: driver.id,
              courierName: driver.fullName,
              courierVehicle: `${driver.code} · ${driver.vehicle}`,
            }
          : o
      )
    );
    showToast(`Commande #${orderId} affectée à ${driver.fullName}.`);
  };

  const handleUpdateHeroMannequin = (next: HeroMannequinLook) => {
    setHeroMannequin(next);
    showToast('Tenue du mannequin mise à jour sur la page principale.');
  };

  const handlePayTryOnBalance = (orderId: string, provider: PaymentProvider) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId || order.amountDueFcfa <= 0) return order;
        const paidBalance = order.amountDueFcfa;
        return {
          ...order,
          amountPaidFcfa: order.totalFcfa,
          amountDueFcfa: 0,
          paymentProvider: provider,
          status: 'OUT_FOR_DELIVERY',
          chatMessages: [
            ...order.chatMessages,
            {
              id: `bal-${Date.now()}`,
              sender: 'SYSTEM',
              text: `Solde 70 % (${formatFCFA(paidBalance)}) réglé via ${provider}. Montant dû : 0 FCFA. Code OTP à 4 chiffres déverrouillé.`,
              timestamp: nowTime,
            },
          ],
        };
      })
    );
    showToast(`Solde 70 % validé — Code OTP déverrouillé pour #${orderId}.`);
  };

  const handlePayRedeliveryFee = (orderId: string) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        return {
          ...order,
          status: 'OUT_FOR_DELIVERY',
          absenceProof: order.absenceProof
            ? { ...order.absenceProof, redeliveryFeePaid: true }
            : undefined,
          chatMessages: [
            ...order.chatMessages,
            {
              id: `redel-${Date.now()}`,
              sender: 'SYSTEM',
              text: 'Forfait re-livraison 1 500 FCFA confirmé (Wave). Colis reprogrammé sur la prochaine vague.',
              timestamp: nowTime,
            },
          ],
        };
      })
    );
    showToast(`Re-livraison programmée pour #${orderId} (1 500 FCFA validés).`);
  };

  const handleSendMessage = (orderId: string, sender: 'CLIENT' | 'LIVREUR', text: string) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              chatMessages: [
                ...order.chatMessages,
                { id: `msg-${Date.now()}`, sender, text, timestamp: nowTime },
              ],
            }
          : order
      )
    );
  };

  const handleRequestSav = (
    orderId: string,
    type: 'EXCHANGE_48H' | 'STORE_CREDIT_PLUS_10' | 'TRYON_DEPOSIT_CREDIT',
    note: string
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.savTicket) return;

    let creditAmountFcfa = 0;
    if (type === 'STORE_CREDIT_PLUS_10') {
      creditAmountFcfa = Math.round(target.totalFcfa * 1.1);
    } else if (type === 'TRYON_DEPOSIT_CREDIT') {
      creditAmountFcfa = target.amountPaidFcfa;
    }

    if (creditAmountFcfa > 0) {
      const phoneKey = normalizePhoneDigits(target.whatsapp);
      setCreditsByPhone((prev) => ({
        ...prev,
        [phoneKey]: (prev[phoneKey] ?? 0) + creditAmountFcfa,
      }));
    }

    const sku = target.items[0]?.product.sku || 'LIGN-SKU';
    const ticketId = `SAV-${Math.floor(1000 + Math.random() * 8999)}`;

    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              savTicket: {
                id: ticketId,
                sku,
                type,
                status: creditAmountFcfa > 0 ? 'AVOIR_CRÉDITÉ' : 'ENREGISTRÉE',
                creditAmountFcfa,
                createdAt: formatTimeNow(),
                note,
              },
            }
          : order
      )
    );

    showToast(
      creditAmountFcfa > 0
        ? `Avoir Boutique de ${formatFCFA(creditAmountFcfa)} crédité sur votre numéro.`
        : `Échange gratuit sous 48h enregistré (${ticketId}).`
    );
  };

  const handleToggleSeal = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, sealVerified: !o.sealVerified } : o))
    );
  };

  const handleStartTryOn = (orderId: string) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'TRYON_IN_PROGRESS',
              tryOnStartedAt: Date.now(),
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `try-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: 'Essayage 30/70 démarré (10 minutes maximum sur surface propre).',
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`Essayage 10 min activé pour #${orderId}.`);
  };

  const handleValidateOtp = (orderId: string, enteredOtp: string): boolean => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.amountDueFcfa > 0 || target.otpCode !== enteredOtp) {
      return false;
    }
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'DELIVERED_OTP',
              otpValidatedAt: `${nowTime} GMT`,
              chatLockedAt: `${nowTime} GMT`,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `otp-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Code OTP validé à ${nowTime} GMT. Remise physique certifiée (Loi n° 2013-546). Chat verrouillé en lecture seule (ARTCI).`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`Livraison #${orderId} validée par OTP — Preuve horodatée enregistrée.`);
    return true;
  };

  const handleRefuseAfterTryOn = (orderId: string) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'REFUSED_AFTER_TRYON',
              amountDueFcfa: 0,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `ref-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: 'Statut REFUSED_AFTER_TRYON : paires restituées scellées, solde 70 % annulé. Acompte 30 % convertible en Avoir Boutique via le portail SAV.',
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`Course #${orderId} clôturée en REFUSED_AFTER_TRYON.`);
  };

  const handleMarkAbsent = (orderId: string, gps: string, landmarkNote: string) => {
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'FAILED_ABSENT',
              absenceProof: {
                timestamp: `${nowTime} GMT`,
                gps,
                landmarkNote,
                redeliveryFeePaid: false,
              },
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `abs-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Statut FAILED_ABSENT enregistré (GPS ${gps}, photo repère horodatée). Colis retourné au dépôt Cocody.`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`Constat FAILED_ABSENT enregistré pour #${orderId}.`);
  };

  const handleSelectNav = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    if (view !== 'storefront') {
      setStudioOpen(false);
    }
    const nextPath = getPathForView(view);
    if (window.location.pathname !== nextPath || window.location.search) {
      window.history.pushState({ view }, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // =========================================================================
  // EXTERNAL STANDALONE PAGE: ADMIN (/admin) — OUTSIDE THE E-COMMERCE SITE
  // =========================================================================
  if (activeView === 'admin') {
    return (
      <div className="min-h-[100dvh] papier-mache-bg text-[#14213D] flex flex-col">
        <header className="shrink-0 sticky top-0 z-40 papier-mache-surface/95 backdrop-blur-sm border-b border-[#BEB099]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <LignWordmark size="md" />
              <span aria-hidden="true" className="text-[#BEB099]">
                /
              </span>
              <span className="font-mono-tabular text-xs font-bold uppercase tracking-wide text-[#3A4966] truncate">
                Admin
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton appLabel="LIGN Admin" startPath="/admin" />
              <a
                href="/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  handleSelectNav('storefront');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#14213D] text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Site boutique</span>
                <span className="sm:hidden">Boutique</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1">
          <AdminPortalView
            orders={orders}
            products={products}
            couriers={couriers}
            heroMannequin={heroMannequin}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onAdjustProductStock={handleAdjustProductStock}
            onSaveCourier={handleSaveCourier}
            onDeleteCourier={handleDeleteCourier}
            onAssignOrderCourier={handleAssignOrderCourier}
            onUpdateHeroMannequin={handleUpdateHeroMannequin}
          />
        </main>

        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-md bg-[#14213D] text-[#F5F1E8] px-4 py-3 rounded-none border border-white/15 shadow-lg text-xs font-medium"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // EXTERNAL STANDALONE PAGE: LIVREUR (/livreur) — OUTSIDE THE E-COMMERCE SITE
  // =========================================================================
  if (activeView === 'livreur') {
    return (
      <div className="min-h-[100dvh] papier-mache-bg text-[#14213D] flex flex-col">
        <header className="shrink-0 sticky top-0 z-40 papier-mache-surface/95 backdrop-blur-sm border-b border-[#BEB099]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <LignWordmark size="md" />
              <span aria-hidden="true" className="text-[#BEB099]">
                /
              </span>
              <span className="font-mono-tabular text-xs font-bold uppercase tracking-wide text-[#3A4966] truncate">
                Livreur
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <PWAInstallButton appLabel="LIGN Livreur" startPath="/livreur" />
              <a
                href="/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  handleSelectNav('storefront');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#14213D] text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Site boutique</span>
                <span className="sm:hidden">Boutique</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1">
          <LivreurPwaView
            orders={orders}
            couriers={couriers}
            connectedCourierId={connectedCourierId}
            onConnectCourier={(courierId) => {
              setConnectedCourierId(courierId);
              const driver = couriers.find((c) => c.id === courierId);
              const firstPersonal = orders.find(
                (o) =>
                  o.courierId === courierId ||
                  (driver && o.courierName.toLowerCase() === driver.fullName.toLowerCase())
              );
              if (firstPersonal) setActiveOrderId(firstPersonal.id);
              if (driver) showToast(`Connecté en tant que ${driver.fullName} (${driver.code}).`);
            }}
            onDisconnectCourier={() => {
              setConnectedCourierId('');
              showToast('Session livreur déconnectée.');
            }}
            activeOrderId={activeOrderId}
            onSelectOrder={setActiveOrderId}
            onToggleSeal={handleToggleSeal}
            onStartTryOn={handleStartTryOn}
            onClientScanQrPay70={handlePayTryOnBalance}
            onValidateOtp={handleValidateOtp}
            onRefuseAfterTryOn={handleRefuseAfterTryOn}
            onMarkAbsent={handleMarkAbsent}
          />
        </main>

        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-md bg-[#14213D] text-[#F5F1E8] px-4 py-3 rounded-none border border-white/15 shadow-lg text-xs font-medium"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] papier-mache-bg text-[#14213D] flex flex-col">
      {/* RESPONSIVE 3-ZONE TOP BAR: Logo (no line) | Boutique · Studio · Panier (N) | Suivi & SAV */}
      <header className="shrink-0 sticky top-0 z-40 papier-mache-surface/95 backdrop-blur-sm border-b border-[#BEB099]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 md:gap-8">
          {/* Zone 1: Brand Wordmark without bottom line */}
          <button
            type="button"
            onClick={() => handleSelectNav('storefront')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-2"
            aria-label="Accueil LIGN"
          >
            <LignWordmark size="md" />
          </button>

          {/* Zone 2: Desktop/Tablet Nav */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3A4966]"
            aria-label="Navigation principale"
          >
            <button
              type="button"
              onClick={() => handleSelectNav('storefront')}
              className={`py-1 lign-transition whitespace-nowrap shrink-0 border-b-[1.5px] ${
                activeView === 'storefront' && !studioOpen
                  ? 'text-[#14213D] font-semibold border-[#14213D]'
                  : 'border-transparent hover:text-[#14213D] hover:border-[#14213D]/40'
              }`}
            >
              Boutique
            </button>

            <button
              type="button"
              onClick={() => handleOpenStudio('Tout')}
              className={`py-1 lign-transition whitespace-nowrap shrink-0 border-b-[1.5px] ${
                studioOpen
                  ? 'text-[#14213D] font-semibold border-[#14213D]'
                  : 'border-transparent hover:text-[#14213D] hover:border-[#14213D]/40'
              }`}
            >
              Studio
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`inline-flex items-center gap-1.5 py-1 lign-transition whitespace-nowrap shrink-0 border-b-[1.5px] font-mono-tabular ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] border-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-semibold'
                    : 'border-transparent text-[#3A4966] hover:text-[#14213D] hover:border-[#14213D]/40'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span>Panier ({totalCartItems})</span>
            </button>
          </nav>

          {/* Zone 3: Right Primary Action (Suivi & SAV visible once a cart is validated) + Mobile Quick Cart & Menu */}
          <div
            className={`flex items-center gap-2 sm:gap-2.5 shrink-0 ${
              hasValidatedOrder || activeView === 'tracking' ? '' : 'md:hidden'
            }`}
          >
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Ouvrir le panier (${totalCartItems})`}
              className={`md:hidden inline-flex items-center gap-1 px-2.5 py-2 text-xs font-mono-tabular border border-transparent whitespace-nowrap shrink-0 ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-bold'
                    : 'text-[#14213D] font-semibold'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              <span>({totalCartItems})</span>
            </button>

            {(hasValidatedOrder || activeView === 'tracking') && (
              <button
                type="button"
                onClick={() => handleSelectNav('tracking')}
                className={`px-3.5 sm:px-4 py-2.5 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                  activeView === 'tracking'
                    ? 'bg-[#0D172B] text-[#F5F1E8] ring-2 ring-[#14213D]/30'
                    : 'bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B]'
                }`}
              >
                Suivi & SAV
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menu navigation"
              className="md:hidden p-2 border border-[#B4A68E] rounded-none text-[#14213D]"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.5} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Clean Mobile Drawer Nav */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-[#BEB099] papier-mache-surface px-4 py-3 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectNav('storefront')}
              className={`text-left px-3.5 py-2.5 text-sm rounded-none ${
                activeView === 'storefront' && !studioOpen
                  ? 'bg-[#14213D] text-[#F5F1E8] font-semibold'
                  : 'text-[#14213D] hover:bg-[#D2C5AF]'
              }`}
            >
              Boutique
            </button>
            <button
              type="button"
              onClick={() => handleOpenStudio('Tout')}
              className="text-left px-3.5 py-2.5 text-sm rounded-none text-[#14213D] hover:bg-[#D2C5AF]"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCartOpen(true);
              }}
              className={`text-left px-3.5 py-2.5 text-sm rounded-none font-mono-tabular flex items-center gap-2 ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-semibold'
                    : 'text-[#14213D]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.5} />
              Panier ({totalCartItems})
            </button>
          </nav>
        )}
      </header>

      {/* MAIN VIEW */}
      <main className="flex-1">
        {activeView === 'storefront' && (
          <StorefrontView
            products={products}
            heroMannequin={heroMannequin}
            studioOpen={studioOpen}
            onOpenStudio={handleOpenStudio}
            onCloseStudio={() => setStudioOpen(false)}
            initialStudioCategory={studioCategory}
            onAddToCart={handleAddToCart}
            onOpenLegal={(doc) => setLegalDoc(doc)}
            onNavigateAdmin={() => handleSelectNav('admin')}
            onNavigateLivreur={() => handleSelectNav('livreur')}
            onNavigateHub={() => handleSelectNav('hub')}
          />
        )}

        {activeView === 'tracking' && (
          <MagicLinkTrackingView
            orders={orders}
            connectedPhone={connectedPhone}
            onConnectPhone={(phone) => {
              setConnectedPhone(phone);
              const norm = normalizePhoneDigits(phone);
              const firstMatch = orders.find((o) => normalizePhoneDigits(o.whatsapp) === norm);
              if (firstMatch) setActiveOrderId(firstMatch.id);
            }}
            onDisconnectPhone={() => setConnectedPhone('')}
            activeOrderId={activeOrderId}
            storeCreditFcfa={currentStoreCreditFcfa}
            onSelectOrder={setActiveOrderId}
            onPayTryOnBalance={handlePayTryOnBalance}
            onPayRedeliveryFee={handlePayRedeliveryFee}
            onSendMessage={handleSendMessage}
            onRequestSav={handleRequestSav}
            onOpenStudio={() => handleOpenStudio('Tout')}
          />
        )}

        {activeView === 'hub' && (
          <BrandOpsHubView
            batChecks={batChecks}
            onToggleBat={(id) => setBatChecks((prev) => ({ ...prev, [id]: !prev[id] }))}
            roadmapChecks={roadmapChecks}
            onToggleRoadmap={(id) =>
              setRoadmapChecks((prev) => ({ ...prev, [id]: !prev[id] }))
            }
          />
        )}
      </main>

      {/* GUEST CHECKOUT SLIDE-OVER */}
      <CheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        connectedPhone={connectedPhone}
        storeCreditFcfa={currentStoreCreditFcfa}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOpenLegal={(doc) => setLegalDoc(doc)}
        onCompleteOrder={handleCompleteOrder}
      />

      {/* LEGAL MODAL */}
      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} />

      {/* OFFLINE INDICATOR FOR PWA INTERFACES */}
      <OfflineIndicator />

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-md bg-[#14213D] text-[#F5F1E8] px-4 py-3 rounded-none border border-white/15 shadow-lg text-xs font-medium"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
