import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Mail, Menu, ShoppingBag, X } from 'lucide-react';
import { AdminAuthGate } from './components/AdminAuthGate';
import { AdminPortalView } from './components/AdminPortalView';
import { AiCartAddition, AiShoppingAssistant } from './components/AiShoppingAssistant';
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
import { SharedCartModal } from './components/SharedCartModal';
import { StorefrontView } from './components/StorefrontView';
import { SwipeableSheet } from './components/SwipeableSheet';
import {
  INITIAL_COURIERS,
  INITIAL_HERO_BANNERS,
  INITIAL_HERO_MANNEQUIN,
  INITIAL_ORDERS,
  INITIAL_SAV_CONVERSATIONS,
  PRODUCTS as INITIAL_PRODUCTS,
} from './data/catalog';
import {
  AppView,
  CartItem,
  ClientProfileMetrics,
  Courier,
  DeliveryWave,
  DeliveryZoneId,
  HeroBannerConfig,
  HeroMannequinLook,
  LegalDocKey,
  Order,
  PaymentProvider,
  Product,
  ProductCategory,
  SavConversation,
  SharedCart,
  StudioFilter,
} from './types/lign';
import { AuthSession, logoutSession } from './utils/authClient';
import { generateShortBackupCode } from './utils/qrCodeSvg';
import {
  formatFCFA,
  formatTimeNow,
  generateOrderId,
  generateOtpCode,
} from './utils/sonicBranding';

const STORAGE_KEY_ORDERS = 'lign_abidjan_orders_v1';
const STORAGE_KEY_PRODUCTS = 'lign_abidjan_products_v1';
const STORAGE_KEY_FEMME_MIGRATED = 'lign_abidjan_femme_studio_migrated_v2';
const STORAGE_KEY_V2_MIGRATED = 'lign_abidjan_v2_streetwear_migrated_v1';
const STORAGE_KEY_COURIERS = 'lign_abidjan_couriers_v1';
const STORAGE_KEY_HERO_MANNEQUIN = 'lign_abidjan_hero_mannequin_v1';
const STORAGE_KEY_HERO_BANNERS = 'lign_abidjan_hero_banners_v1';
const STORAGE_KEY_BANNERS_5S_MIGRATED = 'lign_abidjan_banners_5s_migrated_v1';
const STORAGE_KEY_BANNERS_V2_POPUP_MIGRATED = 'lign_abidjan_banners_v2_popup_collections_v1';
const STORAGE_KEY_BANNERS_V3_DIRECT_MIGRATED = 'lign_abidjan_banners_v3_direct_lists_v1';
const STORAGE_KEY_CREDITS_BY_PHONE = 'lign_abidjan_credits_by_phone_v1';
const STORAGE_KEY_HAS_VALIDATED_ORDER = 'lign_abidjan_has_validated_order_v1';
const STORAGE_KEY_SAV_CONVERSATIONS = 'lign_abidjan_sav_conversations_v1';
const STORAGE_KEY_SHARED_CARTS = 'lign_abidjan_shared_carts_v1';
const STORAGE_KEY_CLIENT_PROFILES = 'lign_abidjan_client_profiles_v1';
const STORAGE_KEY_BAT = 'lign_abidjan_bat_v1';
const STORAGE_KEY_ROADMAP = 'lign_abidjan_roadmap_v1';

const NEW_FEMME_PRODUCT_IDS = [
  'blazer-cropped-ecru',
  'jupe-midi-architecture',
  'mini-sac-architecture',
  'escarpin-slingback-mat',
];

const NEW_V2_STREETWEAR_PRODUCT_IDS = [
  'heavy-hoodie-acid-450',
  'sneaker-apex-v1',
  'cargo-tactique-navy',
  'boxy-tee-monogramme-280',
  'bonnet-cotele-carbone',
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
  const mobileMenuRef = useRef<HTMLElement | null>(null);
  const burgerButtonRef = useRef<HTMLButtonElement | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioCategory, setStudioCategory] = useState<StudioFilter>('Tout');
  const [cartOpen, setCartOpen] = useState(false);
  const [cartJustAddedFlash, setCartJustAddedFlash] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [firstOrderNewsletterModal, setFirstOrderNewsletterModal] = useState<{
    orderId: string;
    phoneKey: string;
    customerName: string;
  } | null>(null);
  const [newsletterEmailInput, setNewsletterEmailInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Product[]>(() => {
    let working = loadJson<Product[]>(STORAGE_KEY_PRODUCTS, INITIAL_PRODUCTS);
    let alreadyFemme = false;
    let alreadyV2 = false;
    try {
      alreadyFemme = localStorage.getItem(STORAGE_KEY_FEMME_MIGRATED) === '1';
      alreadyV2 = localStorage.getItem(STORAGE_KEY_V2_MIGRATED) === '1';
    } catch {
      alreadyFemme = false;
      alreadyV2 = false;
    }
    if (!alreadyFemme) {
      const existingIds = new Set(working.map((p) => p.id));
      const missingFemme = INITIAL_PRODUCTS.filter(
        (p) => NEW_FEMME_PRODUCT_IDS.includes(p.id) && !existingIds.has(p.id)
      );
      if (missingFemme.length > 0) {
        working = [...working, ...missingFemme];
      }
      try {
        localStorage.setItem(STORAGE_KEY_FEMME_MIGRATED, '1');
      } catch {
        // Ignore storage quota errors
      }
    }
    if (!alreadyV2) {
      const existingIds = new Set(working.map((p) => p.id));
      const missingStreetwear = INITIAL_PRODUCTS.filter(
        (p) => NEW_V2_STREETWEAR_PRODUCT_IDS.includes(p.id) && !existingIds.has(p.id)
      );
      if (missingStreetwear.length > 0) {
        working = [...missingStreetwear, ...working];
      }
      try {
        localStorage.setItem(STORAGE_KEY_V2_MIGRATED, '1');
      } catch {
        // Ignore storage quota errors
      }
    }
    return working.map((p) => ({
      ...p,
      gallery: p.gallery && p.gallery.length > 0 ? p.gallery : [p.image],
      outOfStockBehavior: p.outOfStockBehavior ?? 'SHOW_OUT_OF_STOCK',
    }));
  });
  const [couriers, setCouriers] = useState<Courier[]>(() => {
    const stored = loadJson<Courier[]>(STORAGE_KEY_COURIERS, INITIAL_COURIERS);
    const existingIds = new Set(stored.map((c) => c.id));
    const missingPending = INITIAL_COURIERS.filter(
      (c) => c.id === 'cour-11' && !existingIds.has(c.id)
    );
    const merged = missingPending.length > 0 ? [...stored, ...missingPending] : stored;
    return merged.map((c) => ({
      ...c,
      approvalStatus: c.approvalStatus ?? 'APPROVED',
      ratingAvg: c.ratingAvg ?? 4.9,
      ratingCount: c.ratingCount ?? 12,
      offlineSmsUsageCount: c.offlineSmsUsageCount ?? 0,
      dailyEarningsFcfa: c.dailyEarningsFcfa ?? 0,
    }));
  });
  const [heroMannequin, setHeroMannequin] = useState<HeroMannequinLook>(() => {
    const stored = loadJson<Partial<HeroMannequinLook>>(
      STORAGE_KEY_HERO_MANNEQUIN,
      INITIAL_HERO_MANNEQUIN
    );
    const shouldUpgradeMaleImage =
      !stored.image ||
      stored.image.includes('hero_abidjan_editorial_1795379634620.jpg') ||
      stored.image.includes('hero_abidjan_full_look_1795651718759.jpg') ||
      stored.image.includes('hero_mannequin_male_studio_1795834111461.jpg');
    const shouldUpgradeFemale =
      !stored.female ||
      !stored.female.image ||
      stored.female.image.includes('hero_mannequin_female_studio_1795834113904.jpg');
    return {
      ...INITIAL_HERO_MANNEQUIN,
      ...stored,
      title: stored.title?.trim() || INITIAL_HERO_MANNEQUIN.title,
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
            title: stored.female?.title?.trim() || INITIAL_HERO_MANNEQUIN.female.title,
          },
    };
  });
  const [heroBanners, setHeroBanners] = useState<HeroBannerConfig>(() => {
    const stored = loadJson<Partial<HeroBannerConfig>>(
      STORAGE_KEY_HERO_BANNERS,
      INITIAL_HERO_BANNERS
    );
    let already5s = false;
    let alreadyV2 = false;
    let alreadyV3 = false;
    try {
      already5s = localStorage.getItem(STORAGE_KEY_BANNERS_5S_MIGRATED) === '1';
      alreadyV2 = localStorage.getItem(STORAGE_KEY_BANNERS_V2_POPUP_MIGRATED) === '1';
      alreadyV3 = localStorage.getItem(STORAGE_KEY_BANNERS_V3_DIRECT_MIGRATED) === '1';
      if (!already5s) {
        localStorage.setItem(STORAGE_KEY_BANNERS_5S_MIGRATED, '1');
      }
      if (!alreadyV2) {
        localStorage.setItem(STORAGE_KEY_BANNERS_V2_POPUP_MIGRATED, '1');
      }
      if (!alreadyV3) {
        localStorage.setItem(STORAGE_KEY_BANNERS_V3_DIRECT_MIGRATED, '1');
      }
    } catch {
      already5s = true;
      alreadyV2 = true;
      alreadyV3 = true;
    }

    const defaultById = new Map(INITIAL_HERO_BANNERS.items.map((item) => [item.id, item]));
    let items =
      Array.isArray(stored.items) && stored.items.length > 0
        ? stored.items.map((item) => {
            const def = defaultById.get(item.id);
            if (!def) return item;
            const shouldMigrateDirect =
              !alreadyV3 &&
              (item.id === 'banner-nouvelles-collections' || item.id === 'banner-best-sellers');
            return {
              ...item,
              actionCategory: shouldMigrateDirect ? def.actionCategory : item.actionCategory,
              popupTitle: item.popupTitle || def.popupTitle,
              popupDescription: item.popupDescription || def.popupDescription,
              popupPoints:
                item.popupPoints && item.popupPoints.length > 0
                  ? item.popupPoints
                  : def.popupPoints,
              popupCtaLabel: item.popupCtaLabel || def.popupCtaLabel,
            };
          })
        : [...INITIAL_HERO_BANNERS.items];

    if (!alreadyV2) {
      const existingIds = new Set(items.map((i) => i.id));
      const newFeatured = INITIAL_HERO_BANNERS.items.filter(
        (i) =>
          (i.id === 'banner-nouvelles-collections' || i.id === 'banner-best-sellers') &&
          !existingIds.has(i.id)
      );
      if (newFeatured.length > 0) {
        items = [...newFeatured, ...items];
      }
    }

    const nextInterval =
      !alreadyV2 || (!already5s && stored.intervalMs === 1000)
        ? INITIAL_HERO_BANNERS.intervalMs
        : typeof stored.intervalMs === 'number' && stored.intervalMs >= 1000
          ? stored.intervalMs
          : INITIAL_HERO_BANNERS.intervalMs;

    return {
      intervalMs: nextInterval,
      items,
    };
  });
  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = loadJson<Order[]>(STORAGE_KEY_ORDERS, INITIAL_ORDERS);
    return stored.map((o) => ({
      ...o,
      deliveryQrToken: o.deliveryQrToken || `LIGN-QR-${o.id}-${o.magicCode}`,
      deliveryShortCode: o.deliveryShortCode || generateShortBackupCode(`${o.id}-${o.otpCode}`),
    }));
  });
  const [activeOrderId, setActiveOrderId] = useState<string>(() => orders[0]?.id || 'LG-8942');
  // Auth sessions are kept strictly in React memory (never persisted to localStorage)
  const [adminSession, setAdminSession] = useState<AuthSession | null>(null);
  const [adminInitialRecoveryKey, setAdminInitialRecoveryKey] = useState<string | null>(null);
  const [livreurSession, setLivreurSession] = useState<AuthSession | null>(null);
  const [clientSession, setClientSession] = useState<AuthSession | null>(null);
  const [connectedPhone, setConnectedPhone] = useState<string>('');
  const [connectedCourierId, setConnectedCourierId] = useState<string>('');
  const [hasValidatedOrder, setHasValidatedOrder] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEY_HAS_VALIDATED_ORDER, false)
  );
  const [creditsByPhone, setCreditsByPhone] = useState<Record<string, number>>(() =>
    loadJson<Record<string, number>>(STORAGE_KEY_CREDITS_BY_PHONE, {})
  );
  const [savConversations, setSavConversations] = useState<Record<string, SavConversation>>(() => {
    const initialMap: Record<string, SavConversation> = {};
    for (const conv of INITIAL_SAV_CONVERSATIONS) {
      initialMap[conv.orderId] = conv as SavConversation;
    }
    return loadJson<Record<string, SavConversation>>(STORAGE_KEY_SAV_CONVERSATIONS, initialMap);
  });
  const [sharedCarts, setSharedCarts] = useState<Record<string, SharedCart>>(() =>
    loadJson<Record<string, SharedCart>>(STORAGE_KEY_SHARED_CARTS, {})
  );
  const [clientProfiles, setClientProfiles] = useState<Record<string, ClientProfileMetrics>>(() =>
    loadJson<Record<string, ClientProfileMetrics>>(STORAGE_KEY_CLIENT_PROFILES, {})
  );
  const [activeSharedCartToken, setActiveSharedCartToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('shared-cart');
  });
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
      localStorage.setItem(STORAGE_KEY_HERO_BANNERS, JSON.stringify(heroBanners));
    } catch {
      // Ignore storage quota errors
    }
  }, [heroBanners]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HAS_VALIDATED_ORDER, JSON.stringify(hasValidatedOrder));
    } catch {
      // Ignore storage quota errors
    }
  }, [hasValidatedOrder]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SAV_CONVERSATIONS, JSON.stringify(savConversations));
    } catch {
      // Ignore storage quota errors
    }
  }, [savConversations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SHARED_CARTS, JSON.stringify(sharedCarts));
    } catch {
      // Ignore storage quota errors
    }
  }, [sharedCarts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CLIENT_PROFILES, JSON.stringify(clientProfiles));
    } catch {
      // Ignore storage quota errors
    }
  }, [clientProfiles]);

  // Sync browser Back/Forward navigation between storefront (/), /admin, /livreur & ?shared-cart=
  useEffect(() => {
    const handlePopState = () => {
      setActiveView(resolveViewFromLocation());
      setActiveSharedCartToken(new URLSearchParams(window.location.search).get('shared-cart'));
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
        if (e.key === STORAGE_KEY_HERO_BANNERS) setHeroBanners(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_ORDERS) setOrders(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_SAV_CONVERSATIONS) setSavConversations(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_SHARED_CARTS) setSharedCarts(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_CLIENT_PROFILES) setClientProfiles(JSON.parse(e.newValue));
        if (e.key === STORAGE_KEY_CREDITS_BY_PHONE) setCreditsByPhone(JSON.parse(e.newValue));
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
          : 'LIGN — La Ligne du Vestiaire Abidjanais';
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

  // Close mobile burger menu when clicking anywhere outside or pressing Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (mobileMenuRef.current?.contains(target)) return;
      if (burgerButtonRef.current?.contains(target)) return;
      setMobileMenuOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const currentPhoneKey = useMemo(
    () => (connectedPhone ? normalizePhoneDigits(connectedPhone) : ''),
    [connectedPhone]
  );

  const currentStoreCreditFcfa = currentPhoneKey ? creditsByPhone[currentPhoneKey] ?? 0 : 0;
  const currentForceFullPrepay = currentPhoneKey
    ? clientProfiles[currentPhoneKey]?.forceFullPrepay ?? false
    : false;
  const activeSharedCart = activeSharedCartToken
    ? sharedCarts[activeSharedCartToken] ?? null
    : null;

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

  const handleOpenStudio = (category: StudioFilter = 'Tout') => {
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

  const handleBuyFullOutfit = (outfitProducts: Product[], lookLabel: string) => {
    if (outfitProducts.length === 0) return;

    setCart((prev) => {
      let next = [...prev];
      for (const product of outfitProducts) {
        const chosenSize =
          product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) ||
          product.sizes[0] ||
          'Unique';
        const cartKey = `${product.id}__${chosenSize}__full`;
        const existingIdx = next.findIndex((i) => i.cartKey === cartKey);
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: next[existingIdx].quantity + 1,
          };
        } else {
          next.push({
            cartKey,
            product,
            size: chosenSize,
            quantity: 1,
            isTryOn3070: false,
          });
        }
      }
      return next;
    });

    setCartJustAddedFlash(true);
    window.setTimeout(() => setCartJustAddedFlash(false), 750);
    setCartOpen(true);
    showToast(
      `Outfit ${lookLabel} (${outfitProducts.length} pièces) ajouté au panier — prêt au paiement.`
    );
  };

  const handleApplyAiCart = (additions: AiCartAddition[], action: 'ADD' | 'REPLACE') => {
    if (additions.length === 0) return;

    setCart((prev) => {
      const next: CartItem[] = action === 'REPLACE' ? [] : [...prev];
      for (const addition of additions) {
        const product =
          products.find((p) => p.id === addition.product.id) || addition.product;
        if (!product) continue;

        const chosenSize =
          (product.stockBySize[addition.size] ?? 0) > 0
            ? addition.size
            : product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) ||
              product.sizes[0] ||
              'Unique';

        const isTryOn =
          Boolean(addition.isTryOn3070) &&
          product.eligibleTryOn3070 &&
          !currentForceFullPrepay;

        let backupSize: string | undefined;
        if (isTryOn) {
          const idx = product.sizes.indexOf(chosenSize);
          const adjacent = product.sizes[idx + 1] || product.sizes[idx - 1];
          if (adjacent && (product.stockBySize[adjacent] ?? 0) > 0) {
            backupSize = adjacent;
          }
        }

        const cartKey = `${product.id}__${chosenSize}__${isTryOn ? '3070' : 'full'}`;
        const existingIdx = next.findIndex((i) => i.cartKey === cartKey);
        const qty = Math.max(1, Math.min(3, Math.round(addition.quantity || 1)));
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: next[existingIdx].quantity + qty,
          };
        } else {
          next.push({
            cartKey,
            product,
            size: chosenSize,
            quantity: qty,
            isTryOn3070: isTryOn,
            backupSize,
          });
        }
      }
      return next;
    });

    setCartJustAddedFlash(true);
    window.setTimeout(() => setCartJustAddedFlash(false), 750);
    const totalCount = additions.reduce((sum, a) => sum + (a.quantity || 1), 0);
    showToast(
      action === 'REPLACE'
        ? `Panier IA prêt (${totalCount} pièce${totalCount > 1 ? 's' : ''}) — vous n’avez plus qu’à payer.`
        : `${totalCount} pièce${totalCount > 1 ? 's' : ''} ajoutée${totalCount > 1 ? 's' : ''} au panier par l’Assistant IA.`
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

  const handleCreateSharedCart = (payload: {
    creatorName: string;
    creatorWhatsapp: string;
    zone: DeliveryZoneId;
    commune: string;
    landmark: string;
    wave: DeliveryWave;
  }): SharedCart => {
    const token = `SH-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const now = Date.now();
    const created: SharedCart = {
      token,
      createdAt: now,
      expiresAt: now + 24 * 60 * 60 * 1000,
      creatorName: payload.creatorName,
      creatorWhatsapp: payload.creatorWhatsapp,
      zone: payload.zone,
      commune: payload.commune,
      landmark: payload.landmark,
      wave: payload.wave,
      items: [...cart],
      status: 'ACTIVE',
    };
    setSharedCarts((prev) => ({ ...prev, [token]: created }));
    showToast(`Lien panier partagé créé (#${token}) — valable 24h.`);
    return created;
  };

  const handlePaySharedCart = (payload: {
    token: string;
    payerName: string;
    payerPhone: string;
    paymentProvider: PaymentProvider;
  }) => {
    const sc = sharedCarts[payload.token];
    if (!sc || sc.status === 'PAID') return;

    let totalFcfa = 0;
    let paidNow = 0;
    let tryOnBalanceLater = 0;
    let isTryOn3070 = false;

    for (const item of sc.items) {
      const lineTotal = item.product.priceFcfa * item.quantity;
      totalFcfa += lineTotal;
      if (item.isTryOn3070) {
        isTryOn3070 = true;
        const dep = Math.round(lineTotal * 0.3);
        paidNow += dep;
        tryOnBalanceLater += lineTotal - dep;
      } else {
        paidNow += lineTotal;
      }
    }

    const assignedCourier =
      couriers.find(
        (c) =>
          (c.approvalStatus ?? 'APPROVED') === 'APPROVED' &&
          (c.status === 'ACTIF' || c.status === 'EN_TOURNÉE') &&
          c.zone === sc.zone &&
          c.wave === sc.wave
      ) ||
      couriers.find(
        (c) =>
          (c.approvalStatus ?? 'APPROVED') === 'APPROVED' &&
          (c.status === 'ACTIF' || c.status === 'EN_TOURNÉE')
      ) ||
      couriers[0];

    const { id, magicCode } = generateOrderId();
    const otpCode = generateOtpCode();
    const nowTime = formatTimeNow();
    const newOrder: Order = {
      id,
      magicCode,
      createdAt: `Aujourd’hui · ${nowTime} GMT`,
      customerName: sc.creatorName,
      whatsapp: sc.creatorWhatsapp,
      zone: sc.zone,
      commune: sc.commune,
      landmark: sc.landmark,
      wave: sc.wave,
      paymentProvider: payload.paymentProvider,
      providerTxId: `TX-ABJ-${Math.floor(100000 + Math.random() * 900000)}`,
      items: [...sc.items],
      totalFcfa,
      creditAppliedFcfa: 0,
      amountPaidFcfa: paidNow,
      amountDueFcfa: tryOnBalanceLater,
      isTryOn3070,
      status: 'OUT_FOR_DELIVERY',
      otpCode,
      deliveryQrToken: `LIGN-QR-${id}-${magicCode}`,
      deliveryShortCode: generateShortBackupCode(`${id}-${otpCode}`),
      sealVerified: true,
      courierId: assignedCourier?.id,
      courierName: assignedCourier?.fullName || 'Diallo Souleymane',
      courierVehicle: assignedCourier
        ? `${assignedCourier.code} · ${assignedCourier.vehicle}`
        : 'Flotte LIGN #04 · Moto Électrique',
      paidByThirdParty: true,
      payerName: payload.payerName,
      payerPhone: payload.payerPhone,
      chatMessages: [
        {
          id: `sys-${Date.now()}`,
          sender: 'SYSTEM',
          text: `Panier partagé réglé par ${payload.payerName} (${payload.payerPhone}) via ${payload.paymentProvider} — ${formatFCFA(paidNow)} encaissés. Livraison offerte pour ${sc.creatorName}.`,
          timestamp: nowTime,
        },
      ],
    };

    setProducts((prev) =>
      prev.map((prod) => {
        const matched = sc.items.filter((ci) => ci.product.id === prod.id);
        if (matched.length === 0) return prod;
        const nextStock = { ...prod.stockBySize };
        for (const ci of matched) {
          nextStock[ci.size] = Math.max(0, (nextStock[ci.size] ?? 0) - ci.quantity);
        }
        return { ...prod, stockBySize: nextStock };
      })
    );

    setSharedCarts((prev) => ({
      ...prev,
      [payload.token]: {
        ...sc,
        status: 'PAID',
        paidByName: payload.payerName,
        paidOrderId: newOrder.id,
      },
    }));
    setOrders((prev) => [newOrder, ...prev]);
    setConnectedPhone(sc.creatorWhatsapp);
    setHasValidatedOrder(true);
    setActiveOrderId(newOrder.id);
    setCart([]);
    setCartOpen(false);
    showToast(`Panier réglé par ${payload.payerName} — Commande #${newOrder.id} lancée !`);
  };

  const handleCompleteOrder = (payload: {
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
  }) => {
    const phoneKey = normalizePhoneDigits(payload.whatsapp);
    const availableCredit = creditsByPhone[phoneKey] ?? 0;
    const mustForceFull = clientProfiles[phoneKey]?.forceFullPrepay ?? false;

    let totalFcfa = 0;
    let immediateBeforeCredit = 0;
    let tryOnBalanceLater = 0;
    let isTryOn3070 = false;

    for (const item of cart) {
      const lineTotal = item.product.priceFcfa * item.quantity;
      totalFcfa += lineTotal;
      if (item.isTryOn3070 && !mustForceFull) {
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

    if (phoneKey && (payload.customerEmail || payload.newsletterOptIn)) {
      setClientProfiles((prev) => {
        const existing = prev[phoneKey];
        return {
          ...prev,
          [phoneKey]: {
            phoneKey,
            customerName: payload.customerName,
            email: payload.customerEmail || existing?.email,
            newsletterOptIn: payload.newsletterOptIn || existing?.newsletterOptIn,
            ratingAvg: existing?.ratingAvg ?? 5.0,
            ratingCount: existing?.ratingCount ?? 0,
            forceFullPrepay: existing?.forceFullPrepay ?? false,
          },
        };
      });
    }

    const assignedCourier =
      couriers.find(
        (c) =>
          (c.approvalStatus ?? 'APPROVED') === 'APPROVED' &&
          (c.status === 'ACTIF' || c.status === 'EN_TOURNÉE') &&
          c.zone === payload.zone &&
          c.wave === payload.wave
      ) ||
      couriers.find(
        (c) =>
          (c.approvalStatus ?? 'APPROVED') === 'APPROVED' &&
          (c.status === 'ACTIF' || c.status === 'EN_TOURNÉE')
      ) ||
      couriers[0];

    const { id, magicCode } = generateOrderId();
    const otpCode = generateOtpCode();
    const nowTime = formatTimeNow();
    const newOrder: Order = {
      id,
      magicCode,
      createdAt: `Aujourd’hui · ${nowTime} GMT`,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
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
      otpCode,
      deliveryQrToken: `LIGN-QR-${id}-${magicCode}`,
      deliveryShortCode: generateShortBackupCode(`${id}-${otpCode}`),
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
            ? `Acompte 30 % (${formatFCFA(paidNow + creditAppliedFcfa)}) confirmé via ${payload.paymentProvider}. Solde 70 % (${formatFCFA(tryOnBalanceLater)}) à régler après essayage 15 min.`
            : `Règlement intégral (${formatFCFA(totalFcfa)}) confirmé via ${payload.paymentProvider}. Solde dû : 0 FCFA. Votre Code PIN + QR de remise sont actifs.`,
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

    const wasFirstValidatedOrder = !hasValidatedOrder;
    const alreadySubscribed = Boolean(clientProfiles[phoneKey]?.newsletterOptIn);

    setOrders((prev) => [newOrder, ...prev]);
    setConnectedPhone(payload.whatsapp);
    setHasValidatedOrder(true);
    setActiveOrderId(newOrder.id);
    setCart([]);
    setCartOpen(false);
    setActiveView('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`Commande #${newOrder.id} confirmée — Suivi ouvert pour ${payload.whatsapp}.`);

    if (wasFirstValidatedOrder && !alreadySubscribed) {
      setNewsletterEmailInput('');
      setFirstOrderNewsletterModal({
        orderId: newOrder.id,
        phoneKey,
        customerName: payload.customerName,
      });
    }
  };

  const handleSubscribeNewsletterAfterFirstOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstOrderNewsletterModal) return;
    const cleanedEmail = newsletterEmailInput.trim();
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      showToast('Veuillez saisir une adresse e-mail valide.');
      return;
    }

    const { orderId, phoneKey, customerName } = firstOrderNewsletterModal;

    if (phoneKey) {
      setClientProfiles((prev) => {
        const existing = prev[phoneKey];
        return {
          ...prev,
          [phoneKey]: {
            phoneKey,
            customerName: existing?.customerName || customerName,
            email: cleanedEmail,
            newsletterOptIn: true,
            ratingAvg: existing?.ratingAvg ?? 5.0,
            ratingCount: existing?.ratingCount ?? 0,
            forceFullPrepay: existing?.forceFullPrepay ?? false,
          },
        };
      });
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, customerEmail: cleanedEmail } : o))
    );

    setFirstOrderNewsletterModal(null);
    setNewsletterEmailInput('');
    showToast('Merci ! Vous êtes inscrit à la newsletter LIGN.');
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

  const handleUpdateHeroBanners = (next: HeroBannerConfig, toastText?: string) => {
    setHeroBanners(next);
    if (toastText) showToast(toastText);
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

  const handleSendSavAiMessage = async (
    orderId: string,
    text: string,
    photoUrl?: string
  ): Promise<{ error?: string }> => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return { error: 'Commande introuvable.' };

    const nowTime = `${formatTimeNow()} GMT`;
    const clientMsg = {
      id: `sav-c-${Date.now()}`,
      sender: 'CLIENT' as const,
      text,
      timestamp: nowTime,
      photoUrl,
    };

    const existingConv = savConversations[orderId];
    const priorHistory = (existingConv?.messages ?? []).slice(-10).map((m) => ({
      sender: m.sender,
      text: m.text,
    }));

    setSavConversations((prev) => {
      const curr = prev[orderId];
      return {
        ...prev,
        [orderId]: {
          orderId,
          customerName: order.customerName,
          whatsapp: order.whatsapp,
          aiAssisted: true,
          needsHumanEscalation: curr?.needsHumanEscalation ?? false,
          aiSummary: curr?.aiSummary || 'Conversation ouverte par le client.',
          status: curr?.status === 'RESOLVED' ? 'OPEN' : curr?.status ?? 'OPEN',
          updatedAt: nowTime,
          messages: [...(curr?.messages ?? []), clientMsg],
        },
      };
    });

    try {
      const res = await fetch('/api/v1/support/ai-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderContext: {
            id: order.id,
            customerName: order.customerName,
            status: order.status,
            commune: order.commune,
            wave: order.wave,
            totalFcfa: order.totalFcfa,
            amountPaidFcfa: order.amountPaidFcfa,
            amountDueFcfa: order.amountDueFcfa,
            isTryOn3070: order.isTryOn3070,
            items: order.items.map((i) => ({
              name: i.product.name,
              size: i.size,
              qty: i.quantity,
            })),
          },
          history: priorHistory,
          message: text,
          hasPhotoAttachment: Boolean(photoUrl),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        aiSummary?: string;
        needsHumanEscalation?: boolean;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        return {
          error:
            data.error ||
            'L’assistant SAV IA est momentanément indisponible. Votre message reste visible par l’équipe Admin.',
        };
      }

      const aiTime = `${formatTimeNow()} GMT`;
      const escalated = Boolean(data.needsHumanEscalation);
      setSavConversations((prev) => {
        const curr = prev[orderId];
        if (!curr) return prev;
        return {
          ...prev,
          [orderId]: {
            ...curr,
            aiSummary: data.aiSummary || curr.aiSummary,
            needsHumanEscalation: curr.needsHumanEscalation || escalated,
            status: escalated ? 'ESCALATED' : curr.status,
            updatedAt: aiTime,
            messages: [
              ...curr.messages,
              {
                id: `sav-ai-${Date.now()}`,
                sender: 'AI',
                text: data.reply!,
                timestamp: aiTime,
              },
            ],
          },
        };
      });
      return {};
    } catch {
      return {
        error:
          'Impossible de joindre le serveur SAV IA. Vérifiez la connexion ; votre message est enregistré pour l’Admin.',
      };
    }
  };

  const handleAdminReplySav = (orderId: string, text: string) => {
    const nowTime = `${formatTimeNow()} GMT`;
    setSavConversations((prev) => {
      const curr = prev[orderId];
      if (!curr) return prev;
      return {
        ...prev,
        [orderId]: {
          ...curr,
          updatedAt: nowTime,
          messages: [
            ...curr.messages,
            {
              id: `sav-adm-${Date.now()}`,
              sender: 'ADMIN',
              text,
              timestamp: nowTime,
            },
          ],
        },
      };
    });
    showToast(`Réponse Admin transmise au client (#${orderId}).`);
  };

  const handleAdminResolveSav = (orderId: string) => {
    const nowTime = `${formatTimeNow()} GMT`;
    setSavConversations((prev) => {
      const curr = prev[orderId];
      if (!curr) return prev;
      return {
        ...prev,
        [orderId]: {
          ...curr,
          status: 'RESOLVED',
          needsHumanEscalation: false,
          updatedAt: nowTime,
        },
      };
    });
    showToast(`Dossier SAV #${orderId} marqué Résolu.`);
  };

  const handleAdminApproveCreditPlus10 = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    if (!target.savTicket) {
      handleRequestSav(
        orderId,
        'STORE_CREDIT_PLUS_10',
        'Avoir +10 % accordé directement par l’Admin depuis la console SAV & IA.'
      );
    } else {
      const bonus = Math.round(target.totalFcfa * 1.1);
      const phoneKey = normalizePhoneDigits(target.whatsapp);
      setCreditsByPhone((prev) => ({
        ...prev,
        [phoneKey]: (prev[phoneKey] ?? 0) + bonus,
      }));
      showToast(`Avoir +10 % (${formatFCFA(bonus)}) crédité sur ${target.whatsapp}.`);
    }
    handleAdminReplySav(
      orderId,
      `Bonjour ${target.customerName}, votre Avoir Boutique majoré +10 % (${formatFCFA(Math.round(target.totalFcfa * 1.1))}) a été crédité sur votre numéro ${target.whatsapp} et est utilisable dès maintenant.`
    );
  };

  const handleToggleSeal = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, sealVerified: !o.sealVerified } : o))
    );
  };

  const handleToggleDepotPackages = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, depotPackagesChecked: !o.depotPackagesChecked } : o
      )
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
                  text: 'Essayage 30/70 démarré (15 minutes maximum sur surface propre).',
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`Essayage 15 min activé pour #${orderId}.`);
  };

  const incrementCourierCompleted = (order: Order) => {
    setCouriers((prev) =>
      prev.map((c) => {
        const match =
          (order.courierId && c.id === order.courierId) ||
          c.fullName.toLowerCase() === order.courierName.toLowerCase();
        if (!match) return c;
        return {
          ...c,
          deliveriesCompleted: c.deliveriesCompleted + 1,
          dailyEarningsFcfa: (c.dailyEarningsFcfa ?? 0) + 1500,
        };
      })
    );
  };

  const handleVerifyPinStep = (orderId: string, enteredOtp: string): boolean => {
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
              otpStepVerified: true,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `pin-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Étape 1/2 : Code PIN 4 chiffres vérifié à ${nowTime} GMT. Passez au scan QR (ou code court 4 car.) pour finaliser.`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    showToast(`PIN vérifié (#${orderId}) — Scannez le QR Client pour clôturer.`);
    return true;
  };

  const handleCompleteQrHandoff = (orderId: string, scannedOrShortCode: string): boolean => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.amountDueFcfa > 0 || !target.otpStepVerified) {
      return false;
    }
    const cleanInput = scannedOrShortCode.trim().toUpperCase();
    const expectedToken = (
      target.deliveryQrToken || `LIGN-QR-${target.id}-${target.magicCode}`
    ).toUpperCase();
    const expectedShort = (
      target.deliveryShortCode || generateShortBackupCode(`${target.id}-${target.otpCode}`)
    ).toUpperCase();

    if (cleanInput !== expectedToken && cleanInput !== expectedShort) {
      return false;
    }

    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: 'DELIVERED_OTP',
              qrVerifiedAt: `${nowTime} GMT`,
              otpValidatedAt: `${nowTime} GMT`,
              chatLockedAt: `${nowTime} GMT`,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `qr-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Double preuve PIN + QR validée à ${nowTime} GMT (Loi n° 2013-546). Remise certifiée — Chat verrouillé (ARTCI).`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    incrementCourierCompleted(target);
    showToast(`Livraison #${orderId} certifiée par PIN + QR — +1 500 FCFA crédités.`);
    return true;
  };

  const handleTriggerOfflineSmsOtp = (orderId: string): string | null => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.amountDueFcfa > 0 || target.smsOfflineFallbackUsed) {
      return null;
    }
    const smsCode = String(Math.floor(100000 + Math.random() * 900000));
    const nowTime = formatTimeNow();
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              smsOfflineFallbackUsed: true,
              smsOfflineOtpCode: smsCode,
              smsOfflineTriggeredAt: `${nowTime} GMT`,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `sms-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Secours GSM Hors-Ligne activé (usage unique journalisé) à ${nowTime} GMT. SMS 6 chiffres envoyé au client.`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    setCouriers((prev) =>
      prev.map((c) => {
        const match =
          (target.courierId && c.id === target.courierId) ||
          c.fullName.toLowerCase() === target.courierName.toLowerCase();
        if (!match) return c;
        return {
          ...c,
          offlineSmsUsageCount: (c.offlineSmsUsageCount ?? 0) + 1,
        };
      })
    );
    showToast(`SMS de secours généré pour #${orderId} (journalisé côté Admin).`);
    return smsCode;
  };

  const handleCompleteOfflineSmsHandoff = (orderId: string, smsCode: string): boolean => {
    const target = orders.find((o) => o.id === orderId);
    if (
      !target ||
      target.amountDueFcfa > 0 ||
      !target.smsOfflineOtpCode ||
      target.smsOfflineOtpCode !== smsCode.trim()
    ) {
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
                  id: `smsok-${Date.now()}`,
                  sender: 'SYSTEM',
                  text: `Remise validée par Code SMS Secours GSM à ${nowTime} GMT. Chat verrouillé en lecture seule (ARTCI).`,
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );
    incrementCourierCompleted(target);
    showToast(`Livraison #${orderId} clôturée via Secours SMS GSM.`);
    return true;
  };

  const handleRefuseOrder = (
    orderId: string,
    reason: 'REFUSED_AFTER_TRYON' | 'REFUSED_DEFECT_AT_DOOR',
    payload: { boxesReturnedIntact?: boolean; defectPhotoUrl?: string; note?: string }
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const nowTime = formatTimeNow();

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: reason,
              amountDueFcfa: 0,
              returnReason: reason,
              returnProofPhotoUrl: payload.defectPhotoUrl,
              boxesReturnedIntact: payload.boxesReturnedIntact,
              chatMessages: [
                ...o.chatMessages,
                {
                  id: `ref-${Date.now()}`,
                  sender: 'SYSTEM',
                  text:
                    reason === 'REFUSED_DEFECT_AT_DOOR'
                      ? `Refus défaut constaté à la porte (photo preuve horodatée). Escalade prioritaire transmise à l’Admin SAV.`
                      : 'Statut REFUSED_AFTER_TRYON : paires & 2 boîtes restituées intactes, solde 70 % annulé. Acompte 30 % convertible en Avoir Boutique.',
                  timestamp: nowTime,
                },
              ],
            }
          : o
      )
    );

    if (reason === 'REFUSED_DEFECT_AT_DOOR') {
      const savTime = `${nowTime} GMT`;
      setSavConversations((prev) => {
        const curr = prev[orderId];
        return {
          ...prev,
          [orderId]: {
            orderId,
            customerName: target.customerName,
            whatsapp: target.whatsapp,
            aiAssisted: true,
            needsHumanEscalation: true,
            aiSummary: `URGENT — Refus pour défaut constaté à la livraison (${target.commune}). Photo preuve jointe par ${target.courierName}.`,
            status: 'ESCALATED',
            updatedAt: savTime,
            messages: [
              ...(curr?.messages ?? []),
              {
                id: `def-${Date.now()}`,
                sender: 'CLIENT',
                text:
                  payload.note?.trim() ||
                  `Refus à la porte pour défaut constaté par le livreur ${target.courierName}. Demande d’intervention Admin prioritaire.`,
                timestamp: savTime,
                photoUrl: payload.defectPhotoUrl,
              },
            ],
          },
        };
      });
      showToast(`Défaut porte #${orderId} escaladé en priorité vers la console Admin SAV.`);
    } else {
      showToast(`Course #${orderId} clôturée en REFUSED_AFTER_TRYON.`);
    }
  };

  const handleRateCourier = (
    orderId: string,
    payload: { score: number; criteria: string[]; comment: string }
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.clientRating) return;
    const nowTime = `${formatTimeNow()} GMT`;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              clientRating: {
                score: payload.score,
                criteria: payload.criteria,
                comment: payload.comment,
                createdAt: nowTime,
              },
            }
          : o
      )
    );

    setCouriers((prev) =>
      prev.map((c) => {
        const match =
          (target.courierId && c.id === target.courierId) ||
          c.fullName.toLowerCase() === target.courierName.toLowerCase();
        if (!match) return c;
        const prevCount = c.ratingCount ?? 0;
        const prevAvg = c.ratingAvg ?? 5.0;
        const nextCount = prevCount + 1;
        const nextAvg = Number(((prevAvg * prevCount + payload.score) / nextCount).toFixed(2));
        return {
          ...c,
          ratingAvg: nextAvg,
          ratingCount: nextCount,
        };
      })
    );

    showToast(`Merci ! Note ${payload.score}/5 enregistrée pour ${target.courierName}.`);
  };

  const handleRateClient = (
    orderId: string,
    payload: { score: number; criteria: string[]; comment: string }
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.courierRating) return;
    const nowTime = `${formatTimeNow()} GMT`;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              courierRating: {
                score: payload.score,
                criteria: payload.criteria,
                comment: payload.comment,
                createdAt: nowTime,
              },
            }
          : o
      )
    );

    const phoneKey = normalizePhoneDigits(target.whatsapp);
    if (phoneKey) {
      setClientProfiles((prev) => {
        const curr = prev[phoneKey];
        const prevCount = curr?.ratingCount ?? 0;
        const prevAvg = curr?.ratingAvg ?? 5.0;
        const nextCount = prevCount + 1;
        const nextAvg = Number(((prevAvg * prevCount + payload.score) / nextCount).toFixed(2));
        const forceFullPrepay = nextCount >= 2 && nextAvg < 3.0;
        return {
          ...prev,
          [phoneKey]: {
            phoneKey,
            customerName: target.customerName,
            email: target.customerEmail || curr?.email,
            newsletterOptIn: curr?.newsletterOptIn,
            ratingAvg: nextAvg,
            ratingCount: nextCount,
            forceFullPrepay,
          },
        };
      });
    }

    showToast(`Note client ${payload.score}/5 enregistrée pour ${target.customerName}.`);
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
        <header className="shrink-0 sticky top-0 z-40 ios-glass-bar border-b pt-safe">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 bg-white/45 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[12px] lign-transition whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Site boutique</span>
                <span className="sm:hidden">Boutique</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {!adminSession ? (
            <AdminAuthGate
              onAuthenticated={(session, initialRecoveryKey) => {
                setAdminSession(session);
                if (initialRecoveryKey) {
                  setAdminInitialRecoveryKey(initialRecoveryKey);
                }
                showToast('Session Administrateur ouverte.');
              }}
            />
          ) : (
            <AdminPortalView
              adminSession={adminSession}
              initialRecoveryKey={adminInitialRecoveryKey}
              onDismissRecoveryKey={() => setAdminInitialRecoveryKey(null)}
              onLogoutAdmin={() => {
                void logoutSession(adminSession.token);
                setAdminSession(null);
                setAdminInitialRecoveryKey(null);
                showToast('Session Administrateur déconnectée.');
              }}
              orders={orders}
              products={products}
              couriers={couriers}
              heroMannequin={heroMannequin}
              heroBanners={heroBanners}
              savConversations={savConversations}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustProductStock={handleAdjustProductStock}
              onSaveCourier={handleSaveCourier}
              onDeleteCourier={handleDeleteCourier}
              onAssignOrderCourier={handleAssignOrderCourier}
              onUpdateHeroMannequin={handleUpdateHeroMannequin}
              onUpdateHeroBanners={handleUpdateHeroBanners}
              onAdminReplySav={handleAdminReplySav}
              onAdminResolveSav={handleAdminResolveSav}
              onAdminApproveCreditPlus10={handleAdminApproveCreditPlus10}
            />
          )}
        </main>

        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-md bg-[#14213D]/92 backdrop-blur-xl text-[#F5F1E8] px-4 py-3.5 rounded-[18px] border border-white/15 shadow-[0_14px_34px_rgba(13,23,43,0.28)] text-xs font-medium ios-toast-enter"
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
        <header className="shrink-0 sticky top-0 z-40 ios-glass-bar border-b pt-safe">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 bg-white/45 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] text-xs font-semibold rounded-[12px] lign-transition whitespace-nowrap shrink-0"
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
            livreurSession={livreurSession}
            onConnectCourier={(courierId, session) => {
              setLivreurSession(session);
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
              if (livreurSession) {
                void logoutSession(livreurSession.token);
              }
              setLivreurSession(null);
              setConnectedCourierId('');
              showToast('Session livreur déconnectée.');
            }}
            activeOrderId={activeOrderId}
            onSelectOrder={setActiveOrderId}
            onToggleSeal={handleToggleSeal}
            onToggleDepotPackages={handleToggleDepotPackages}
            onStartTryOn={handleStartTryOn}
            onClientScanQrPay70={handlePayTryOnBalance}
            onVerifyPinStep={handleVerifyPinStep}
            onCompleteQrHandoff={handleCompleteQrHandoff}
            onTriggerOfflineSmsOtp={handleTriggerOfflineSmsOtp}
            onCompleteOfflineSmsHandoff={handleCompleteOfflineSmsHandoff}
            onRefuseOrder={handleRefuseOrder}
            onMarkAbsent={handleMarkAbsent}
            onRateClient={handleRateClient}
          />
        </main>

        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:max-w-md bg-[#14213D]/92 backdrop-blur-xl text-[#F5F1E8] px-4 py-3.5 rounded-[18px] border border-white/15 shadow-[0_14px_34px_rgba(13,23,43,0.28)] text-xs font-medium ios-toast-enter"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] papier-mache-bg text-[#14213D] flex flex-col">
      {/* RESPONSIVE 3-ZONE iOS FROSTED TOP BAR: Logo | Boutique · Studio · Panier (N) | Suivi & SAV */}
      <header className="shrink-0 sticky top-0 z-40 ios-glass-bar border-b pt-safe">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-8">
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
              className={`py-1.5 lign-transition whitespace-nowrap shrink-0 border-b-2 ${
                activeView === 'storefront' && !studioOpen
                  ? 'text-[#14213D] font-semibold border-[#14213D]'
                  : 'border-transparent hover:text-[#14213D] hover:border-[#14213D]/35'
              }`}
            >
              Boutique
            </button>

            <button
              type="button"
              onClick={() => handleOpenStudio('Tout')}
              className={`py-1.5 lign-transition whitespace-nowrap shrink-0 border-b-2 ${
                studioOpen
                  ? 'text-[#14213D] font-semibold border-[#14213D]'
                  : 'border-transparent hover:text-[#14213D] hover:border-[#14213D]/35'
              }`}
            >
              Studio
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className={`inline-flex items-center gap-1.5 py-1.5 lign-transition whitespace-nowrap shrink-0 border-b-2 font-mono-tabular ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] border-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-semibold'
                    : 'border-transparent text-[#3A4966] hover:text-[#14213D] hover:border-[#14213D]/35'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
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
              className={`md:hidden inline-flex items-center justify-center gap-1 min-h-[40px] px-3 py-2 text-xs font-mono-tabular rounded-[12px] bg-white/45 border border-[#14213D]/10 whitespace-nowrap shrink-0 lign-transition ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-bold'
                    : 'text-[#14213D] font-semibold'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
              <span>({totalCartItems})</span>
            </button>

            {(hasValidatedOrder || activeView === 'tracking') && (
              <button
                type="button"
                onClick={() => handleSelectNav('tracking')}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-[12px] shadow-[0_2px_10px_rgba(20,33,61,0.16)] lign-transition whitespace-nowrap shrink-0 ${
                  activeView === 'tracking'
                    ? 'bg-[#0D172B] text-[#F5F1E8] ring-2 ring-[#14213D]/25'
                    : 'bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B]'
                }`}
              >
                Suivi & SAV
              </button>
            )}

            <button
              ref={burgerButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Menu navigation"
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-[12px] bg-white/45 border border-[#14213D]/12 text-[#14213D] lign-transition"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" strokeWidth={1.75} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* FLOATING MOBILE BURGER MENU — OVERLAYS PAGE WITHOUT PUSHING CONTENT */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-40 md:hidden bg-[#0D172B]/22 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            ref={mobileMenuRef}
            aria-label="Menu navigation mobile"
            className="fixed top-[68px] right-4 z-50 md:hidden w-[min(300px,calc(100vw-2rem))] rounded-[22px] border border-white/75 bg-[#F7F2EA]/96 backdrop-blur-2xl p-2.5 flex flex-col gap-1 shadow-[0_24px_60px_-12px_rgba(13,23,43,0.32),0_4px_16px_rgba(13,23,43,0.12)] ios-modal-enter"
          >
            <button
              type="button"
              onClick={() => handleSelectNav('storefront')}
              className={`text-left min-h-[44px] px-4 py-2.5 text-sm rounded-[14px] lign-transition ${
                activeView === 'storefront' && !studioOpen
                  ? 'bg-[#14213D] text-[#F5F1E8] font-semibold shadow-sm'
                  : 'text-[#14213D] hover:bg-[#14213D]/[0.06]'
              }`}
            >
              Boutique
            </button>
            <button
              type="button"
              onClick={() => handleOpenStudio('Tout')}
              className="text-left min-h-[44px] px-4 py-2.5 text-sm rounded-[14px] text-[#14213D] hover:bg-[#14213D]/[0.06] lign-transition"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setCartOpen(true);
              }}
              className={`text-left min-h-[44px] px-4 py-2.5 text-sm rounded-[14px] font-mono-tabular flex items-center gap-2 hover:bg-[#14213D]/[0.06] lign-transition ${
                cartJustAddedFlash
                  ? 'text-[#DC2626] font-bold'
                  : totalCartItems > 0
                    ? 'lign-cart-blink font-semibold'
                    : 'text-[#14213D]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" strokeWidth={1.6} />
              Panier ({totalCartItems})
            </button>
            <div className="my-1 border-t border-[#14213D]/10" aria-hidden="true" />
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAboutOpen(true);
              }}
              className="text-left min-h-[44px] px-4 py-2.5 text-sm rounded-[14px] text-[#14213D] hover:bg-[#14213D]/[0.06] lign-transition flex items-center justify-between"
            >
              <span>À propos</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#3A4966]" strokeWidth={1.75} />
            </button>
          </nav>
        </>
      )}

      {/* MAIN VIEW */}
      <main className="flex-1">
        {activeView === 'storefront' && (
          <StorefrontView
            products={products}
            orders={orders}
            heroMannequin={heroMannequin}
            heroBanners={heroBanners}
            studioOpen={studioOpen}
            onOpenStudio={handleOpenStudio}
            onCloseStudio={() => setStudioOpen(false)}
            initialStudioCategory={studioCategory}
            forceFullPrepay={currentForceFullPrepay}
            onAddToCart={handleAddToCart}
            onBuyFullOutfit={handleBuyFullOutfit}
            onOpenAbout={() => setAboutOpen(true)}
          />
        )}

        {activeView === 'tracking' && (
          <MagicLinkTrackingView
            orders={orders}
            connectedPhone={connectedPhone}
            clientSession={clientSession}
            onConnectPhone={(phone, session) => {
              if (session) {
                setClientSession(session);
              }
              setConnectedPhone(phone);
              const norm = normalizePhoneDigits(phone);
              const firstMatch = orders.find((o) => normalizePhoneDigits(o.whatsapp) === norm);
              if (firstMatch) setActiveOrderId(firstMatch.id);
            }}
            onDisconnectPhone={() => {
              if (clientSession) {
                void logoutSession(clientSession.token);
              }
              setClientSession(null);
              setConnectedPhone('');
            }}
            activeOrderId={activeOrderId}
            storeCreditFcfa={currentStoreCreditFcfa}
            savConversations={savConversations}
            onSelectOrder={setActiveOrderId}
            onPayTryOnBalance={handlePayTryOnBalance}
            onPayRedeliveryFee={handlePayRedeliveryFee}
            onSendMessage={handleSendMessage}
            onRequestSav={handleRequestSav}
            onSendSavAiMessage={handleSendSavAiMessage}
            onRateCourier={handleRateCourier}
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
        forceFullPrepay={currentForceFullPrepay}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOpenLegal={(doc) => setLegalDoc(doc)}
        onCreateSharedCart={handleCreateSharedCart}
        onPreviewSharedCart={(token) => {
          setCartOpen(false);
          setActiveSharedCartToken(token);
        }}
        onCompleteOrder={handleCompleteOrder}
      />

      {/* SHARED CART DELEGATED PAYER MODAL */}
      <SharedCartModal
        sharedCart={activeSharedCart}
        onClose={() => {
          setActiveSharedCartToken(null);
          if (new URLSearchParams(window.location.search).has('shared-cart')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
        onPaySharedCart={handlePaySharedCart}
      />

      {/* À PROPOS POP-UP PAGE — ACCESSIBLE FROM FOOTER & MOBILE BURGER MENU */}
      {aboutOpen && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-modal-title"
          onClick={() => setAboutOpen(false)}
        >
          <SwipeableSheet
            onClose={() => setAboutOpen(false)}
            className="papier-mache-surface ios-sheet-shadow ios-sheet-enter w-full max-w-2xl max-h-[90dvh] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-white/55 flex flex-col overflow-hidden text-[#14213D]"
          >
            <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
              <div className="pt-2.5 pb-0.5 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              <div className="ios-glass-bar px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#14213D]/10 flex items-center justify-between gap-4">
                <div>
                  <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                    LIGN · Abidjan
                  </p>
                  <h2 id="about-modal-title" className="lign-text-h2 font-extrabold text-[#14213D] mt-0.5">
                    À propos de LIGN
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAboutOpen(false)}
                  aria-label="Fermer"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] lign-transition shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 pb-safe overflow-y-auto flex-1 space-y-4">
              {/* Section 1: LIGN & Portails */}
              <div className="p-4 sm:p-5 papier-mache-bg ios-surface-card border rounded-[18px] space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#14213D]">
                  LIGN
                </h3>
                <p className="text-xs sm:text-[13px] text-[#3A4966] leading-relaxed">
                  Cocody Deux-Plateaux, Rue des Jardins, Abidjan, Côte d’Ivoire. Achat-revente
                  curaté en stock propre : pièces photographiées en studio local et livrées
                  gratuitement sur le Grand Abidjan.
                </p>
                <div className="pt-2 border-t border-[#14213D]/10 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <a
                    href="/admin"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      setAboutOpen(false);
                      handleSelectNav('admin');
                    }}
                    className="px-3.5 py-2 rounded-[11px] bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] lign-transition whitespace-nowrap"
                  >
                    Admin
                  </a>
                  <a
                    href="/livreur"
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                        return;
                      }
                      e.preventDefault();
                      setAboutOpen(false);
                      handleSelectNav('livreur');
                    }}
                    className="px-3.5 py-2 rounded-[11px] border border-[#14213D]/20 bg-white/55 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] lign-transition whitespace-nowrap"
                  >
                    Livreur
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setAboutOpen(false);
                      handleSelectNav('hub');
                    }}
                    className="px-3.5 py-2 rounded-[11px] border border-[#14213D]/20 bg-white/55 text-[#14213D] hover:bg-[#14213D] hover:text-[#F5F1E8] lign-transition whitespace-nowrap"
                  >
                    Charte &amp; Dossier
                  </button>
                </div>
              </div>

              {/* Section 2: Conformité & Contrats OHADA / ARTCI */}
              <div className="p-4 sm:p-5 papier-mache-bg ios-surface-card border rounded-[18px] space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#14213D]">
                  Conformité &amp; Contrats OHADA / ARTCI
                </h3>
                <div className="divide-y divide-[#14213D]/10 text-xs sm:text-[13px]">
                  {(
                    [
                      { key: 'mentions' as LegalDocKey, label: 'Mentions Légales (lign.ci)' },
                      { key: 'cgv' as LegalDocKey, label: 'Conditions Générales de Vente (CGV)' },
                      {
                        key: 'artci' as LegalDocKey,
                        label: 'Confidentialité & Données (ARTCI Loi n° 2013-450)',
                      },
                      { key: 'charter_livreur' as LegalDocKey, label: 'Charte Livreur Zero-Touch' },
                    ] as const
                  ).map((doc) => (
                    <button
                      key={doc.key}
                      type="button"
                      onClick={() => {
                        setAboutOpen(false);
                        setLegalDoc(doc.key);
                      }}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-left font-medium text-[#14213D] hover:text-[#0D172B] group lign-transition"
                    >
                      <span>{doc.label}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#3A4966] group-hover:translate-x-0.5 lign-transition shrink-0"
                        strokeWidth={1.75}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 3: Paiements Électroniques */}
              <div className="p-4 sm:p-5 papier-mache-bg ios-surface-card border rounded-[18px] space-y-1.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#14213D]">
                  Paiements Électroniques
                </h3>
                <p className="text-xs sm:text-[13px] text-[#3A4966] leading-relaxed">
                  Wave · Orange Money · MTN MoMo · Moov Money · Visa · Mastercard
                </p>
                <p className="font-mono-tabular text-[11px] font-bold text-[#B45309]">
                  Règle Zéro Espèces à la livraison · Double preuve PIN + QR
                </p>
              </div>

              {/* Credits */}
              <p className="text-center font-mono-tabular text-[10.5px] text-[#3A4966] pt-1">
                © {new Date().getFullYear()} LIGN · Tous droits réservés (OAPI) ·
                © {new Date().getFullYear()} Ouest Dynamics.
              </p>
            </div>
          </SwipeableSheet>
        </div>
      )}

      {/* LEGAL MODAL */}
      <LegalModal docKey={legalDoc} onClose={() => setLegalDoc(null)} />

      {/* NEWSLETTER OPT-IN POP-UP — PROPOSED RIGHT AFTER FIRST VALIDATED ORDER */}
      {firstOrderNewsletterModal && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="newsletter-first-order-title"
          onClick={() => setFirstOrderNewsletterModal(null)}
        >
          <SwipeableSheet
            onClose={() => setFirstOrderNewsletterModal(null)}
            className="papier-mache-surface ios-sheet-shadow ios-sheet-enter w-full max-w-md rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-white/55 flex flex-col overflow-hidden text-[#14213D]"
          >
            <div
              data-swipe-handle="true"
              className="touch-none cursor-grab active:cursor-grabbing shrink-0"
            >
              <div className="pt-2.5 pb-0.5 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              <div className="ios-glass-bar px-5 py-3.5 border-b border-[#14213D]/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#14213D] text-[#F5F1E8] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" strokeWidth={1.85} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#15803D]">
                      Première commande validée
                    </p>
                    <h2
                      id="newsletter-first-order-title"
                      className="text-sm font-extrabold text-[#14213D] truncate"
                    >
                      Rejoindre la newsletter LIGN
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFirstOrderNewsletterModal(null)}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubscribeNewsletterAfterFirstOrder}
              className="p-5 pb-safe space-y-4"
            >
              <p className="text-xs sm:text-[13px] text-[#3A4966] leading-relaxed">
                Merci <strong className="text-[#14213D]">{firstOrderNewsletterModal.customerName}</strong>{' '}
                pour votre commande #{firstOrderNewsletterModal.orderId} ! Souhaitez-vous recevoir
                nos prochains Drops Streetwear et nos accès privés par e-mail ?
              </p>

              <label className="block">
                <span className="text-xs font-semibold text-[#14213D]">Votre adresse e-mail</span>
                <input
                  type="email"
                  value={newsletterEmailInput}
                  onChange={(e) => setNewsletterEmailInput(e.target.value)}
                  placeholder="nom@exemple.ci"
                  required
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm rounded-[12px] bg-[#F5F0E6]/90 border border-[#14213D]/15 focus:bg-[#FAF6EE] focus:border-[#14213D]/55 outline-none text-[#14213D] lign-transition"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFirstOrderNewsletterModal(null)}
                  className="px-4 py-2.5 rounded-[12px] border border-[#14213D]/18 bg-white/45 text-[#14213D] hover:bg-white/75 text-xs font-semibold lign-transition"
                >
                  Plus tard
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[12px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold shadow-[0_8px_18px_-6px_rgba(20,33,61,0.35)] lign-transition"
                >
                  S’inscrire à la newsletter
                </button>
              </div>
            </form>
          </SwipeableSheet>
        </div>
      )}

      {/* FLOATING AI SHOPPING & SITE GUIDE ASSISTANT — MAIN SITE TABS ONLY (ADMIN & LIVREUR RETURN EARLY ABOVE) */}
      <AiShoppingAssistant
        products={products}
        cart={cart}
        onApplyAiCart={handleApplyAiCart}
        onOpenCheckout={() => setCartOpen(true)}
      />

      {/* OFFLINE INDICATOR FOR PWA INTERFACES */}
      <OfflineIndicator />

      {/* TOAST FEEDBACK — NATIVE iOS FLOATING GLASS BANNER */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-24 z-[75] sm:max-w-md bg-[#14213D]/92 backdrop-blur-xl text-[#F5F1E8] px-4 py-3.5 rounded-[18px] border border-white/15 shadow-[0_14px_34px_rgba(13,23,43,0.28)] text-xs font-medium ios-toast-enter"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
