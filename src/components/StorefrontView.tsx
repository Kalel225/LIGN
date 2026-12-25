import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Check,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  HeroBannerConfig,
  HeroMannequinLook,
  Order,
  Product,
  ProductCategory,
  StudioFilter,
} from '../types/lign';
import { formatFCFA } from '../utils/sonicBranding';
import { HeroMannequinStage } from './HeroMannequinStage';
import { HeroStreetwearBanner } from './HeroStreetwearBanner';
import { SwipeableSheet } from './SwipeableSheet';
import { LignWordmark } from './LignWordmark';

interface StorefrontViewProps {
  products: Product[];
  orders?: Order[];
  heroMannequin: HeroMannequinLook;
  heroBanners: HeroBannerConfig;
  studioOpen: boolean;
  onOpenStudio: (category?: StudioFilter) => void;
  onCloseStudio: () => void;
  initialStudioCategory: StudioFilter;
  forceFullPrepay?: boolean;
  onAddToCart: (
    product: Product,
    size: string,
    isTryOn3070: boolean,
    backupSize?: string
  ) => void;
  onBuyFullOutfit: (outfitProducts: Product[], lookLabel: string) => void;
  onOpenAbout: () => void;
}

const CATEGORIES: StudioFilter[] = [
  'Tout',
  'Nouveautés',
  'Best-sellers',
  'Vêtements',
  'Chaussures',
  'Accessoires',
];

const NEW_COLLECTION_IDS = new Set([
  'heavy-hoodie-acid-450',
  'sneaker-apex-v1',
  'cargo-tactique-navy',
  'boxy-tee-monogramme-280',
  'bonnet-cotele-carbone',
  'blazer-cropped-ecru',
  'jupe-midi-architecture',
  'mini-sac-architecture',
  'escarpin-slingback-mat',
]);

const CURATED_BEST_SELLER_RANK: Record<string, number> = {
  'sneaker-apex-v1': 100,
  'heavy-hoodie-acid-450': 95,
  'cargo-tactique-navy': 88,
  'surchemise-coton-lourd': 82,
  'derby-architecture': 78,
  'escarpin-slingback-mat': 74,
  'mini-sac-architecture': 70,
  'chronographe-acier-38': 66,
};

function getAbidjanGmtTime(): string {
  const now = new Date();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  return `${hh}h${mm} GMT`;
}

const CATEGORY_PACKSHOT_MAP: Record<ProductCategory, { src: string; alt: string }> = {
  Vêtements: {
    src: '/src/assets/images/cat_icon_navy_hoodie_1798027826195.jpg',
    alt: 'Hoodie streetwear bleu marine',
  },
  Chaussures: {
    src: '/src/assets/images/cat_icon_navy_sneaker_1798027829201.jpg',
    alt: 'Sneaker streetwear bleu marine',
  },
  Accessoires: {
    src: '/src/assets/images/cat_icon_navy_bag_1798027828875.jpg',
    alt: 'Sac bandoulière streetwear bleu marine',
  },
};

const StreetwearCategoryVisual: React.FC<{
  category: ProductCategory;
  failed?: boolean;
  onError: () => void;
}> = ({ category, failed, onError }) => {
  const asset = CATEGORY_PACKSHOT_MAP[category];
  if (failed) {
    return (
      <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-[12px] bg-[#14213D]/8 text-[#14213D] font-mono-tabular text-xs font-bold">
        {category.slice(0, 3).toUpperCase()}
      </div>
    );
  }
  return (
    <div className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center overflow-hidden">
      <img
        src={asset.src}
        alt={asset.alt}
        decoding="async"
        onError={onError}
        className="w-full h-full object-contain mix-blend-multiply contrast-[1.06] saturate-[1.05] select-none pointer-events-none group-hover:scale-110 transition-transform duration-200 ease-out"
      />
    </div>
  );
};

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  products,
  orders = [],
  heroMannequin,
  heroBanners,
  studioOpen,
  onOpenStudio,
  onCloseStudio,
  initialStudioCategory,
  forceFullPrepay = false,
  onAddToCart,
  onBuyFullOutfit,
  onOpenAbout,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<StudioFilter>(
    initialStudioCategory
  );
  const [gmtTime, setGmtTime] = useState<string>(() => getAbidjanGmtTime());
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [enableTryOn3070, setEnableTryOn3070] = useState<boolean>(false);
  const [backupSize, setBackupSize] = useState<string>('');
  const [activeAngleIdx, setActiveAngleIdx] = useState<number>(0);
  const [rotation360, setRotation360] = useState<number>(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [cardAngleById, setCardAngleById] = useState<Record<string, number>>({});
  const swipeStartXRef = useRef<Record<string, number>>({});

  useEffect(() => {
    setSelectedCategory(initialStudioCategory);
  }, [initialStudioCategory, studioOpen]);

  useEffect(() => {
    const id = window.setInterval(() => setGmtTime(getAbidjanGmtTime()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const visibleProducts = useMemo(() => {
    return products.filter((p) => {
      const totalStock = Object.values(p.stockBySize).reduce((a, b) => a + b, 0);
      if (totalStock <= 0 && p.outOfStockBehavior === 'HIDE_FROM_STORE') {
        return false;
      }
      return true;
    });
  }, [products]);

  const orderSalesByProductId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const order of orders) {
      for (const item of order.items) {
        counts[item.product.id] = (counts[item.product.id] ?? 0) + item.quantity;
      }
    }
    return counts;
  }, [orders]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Tout') return visibleProducts;
    if (selectedCategory === 'Nouveautés') {
      const matched = visibleProducts.filter(
        (p) =>
          NEW_COLLECTION_IDS.has(p.id) ||
          p.id.startsWith('prod-') ||
          /drop|nouveau|collection/i.test(p.dropLabel)
      );
      return matched.length > 0 ? matched : visibleProducts;
    }
    if (selectedCategory === 'Best-sellers') {
      const scored = visibleProducts
        .map((p) => ({
          product: p,
          score:
            (orderSalesByProductId[p.id] ?? 0) * 40 + (CURATED_BEST_SELLER_RANK[p.id] ?? 0),
        }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((entry) => entry.product);
      return scored.length > 0 ? scored : visibleProducts.slice(0, 6);
    }
    return visibleProducts.filter((p) => p.category === selectedCategory);
  }, [visibleProducts, selectedCategory, orderSalesByProductId]);

  const openProductDetail = (product: Product) => {
    const firstAvailable =
      product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) || product.sizes[0];
    setActiveProduct(product);
    setSelectedSize(firstAvailable);
    setEnableTryOn3070(product.eligibleTryOn3070 && !forceFullPrepay);
    setActiveAngleIdx(0);
    setRotation360(0);

    if (product.eligibleTryOn3070 && !forceFullPrepay) {
      const idx = product.sizes.indexOf(firstAvailable);
      const next = product.sizes[idx + 1] || product.sizes[idx - 1] || '';
      setBackupSize(next);
    } else {
      setBackupSize('');
    }
  };

  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    if (activeProduct?.eligibleTryOn3070 && !forceFullPrepay) {
      const idx = activeProduct.sizes.indexOf(size);
      const adjacent = activeProduct.sizes[idx + 1] || activeProduct.sizes[idx - 1] || '';
      setBackupSize(adjacent);
    }
  };

  const getAdjacentSizes = (product: Product, size: string): string[] => {
    const idx = product.sizes.indexOf(size);
    const options: string[] = [];
    if (idx > 0) options.push(product.sizes[idx - 1]);
    if (idx >= 0 && idx < product.sizes.length - 1) options.push(product.sizes[idx + 1]);
    return options;
  };

  const handleConfirmAdd = () => {
    if (!activeProduct || !selectedSize) return;
    const stockForSize = activeProduct.stockBySize[selectedSize] ?? 0;
    if (stockForSize <= 0) return;
    const useTryOn = activeProduct.eligibleTryOn3070 && enableTryOn3070 && !forceFullPrepay;
    onAddToCart(
      activeProduct,
      selectedSize,
      useTryOn,
      useTryOn ? backupSize : undefined
    );
    setActiveProduct(null);
    onCloseStudio();
  };

  const markImageError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  const cycleCardAngle = (productId: string, delta: number, maxSlides: number) => {
    setCardAngleById((prev) => {
      const cur = prev[productId] ?? 0;
      const next = (cur + delta + maxSlides) % maxSlides;
      return { ...prev, [productId]: next };
    });
  };

  return (
    <div className="papier-mache-bg text-[#14213D]">
      {/* SPACIOUS EDITORIAL HERO — FULL BREATHING ROOM, SCROLL TO REACH FOOTER */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-10 sm:pb-16 lg:min-h-[calc(100svh-64px)] lg:flex lg:flex-col lg:justify-center">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-12 items-stretch w-full">
          {/* Text Column */}
          <div className="md:col-span-6 flex flex-col justify-center py-1 lg:py-6 order-1">
            <div>
              <div className="font-mono-tabular text-[#3A4966] mb-4 sm:mb-5">
                <p className="text-xs font-medium">Abidjan, {gmtTime}</p>
                <p className="text-[9.5px] font-medium opacity-75 mt-0.5">
                  Streetwear &amp; Urbain
                </p>
              </div>
              <h1 className="lign-text-hero font-extrabold text-[#14213D] max-w-xl mb-5 sm:mb-6">
                La ligne du vestiaire abidjanais.
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#3A4966] max-w-md mb-5 sm:mb-6">
                Pièces en stock à Abidjan, prix net sans surprise. Livraison offerte et remise
                sécurisée par PIN &amp; QR.
              </p>

              {/* Rotating Minimal Streetwear Info Banner — Admin-Managed (5s cadence) */}
              <div className="w-full mb-4 sm:mb-5">
                <HeroStreetwearBanner
                  config={heroBanners}
                  onSelectCategory={(cat) => onOpenStudio(cat)}
                />
              </div>

              {/* Clean Streetwear Category Shortcut Buttons — Real Dark-Navy Transparent Product Visuals */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mb-6 sm:mb-7">
                {(['Vêtements', 'Chaussures', 'Accessoires'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onOpenStudio(cat)}
                    className="group flex flex-col items-center justify-center gap-1.5 py-3 px-2.5 sm:py-3.5 sm:px-3 border papier-mache-surface ios-surface-card text-[#14213D] hover:bg-[#FAF6EE] hover:-translate-y-0.5 hover:border-[#14213D]/35 hover:shadow-[0_12px_26px_-10px_rgba(20,33,61,0.18)] rounded-[18px] lign-transition"
                  >
                    <StreetwearCategoryVisual
                      category={cat}
                      failed={imgErrors[`cat-${cat}`]}
                      onError={() => markImageError(`cat-${cat}`)}
                    />
                    <span className="text-xs font-bold tracking-tight whitespace-nowrap text-[#14213D]">
                      {cat}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenStudio('Tout')}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] bg-[#14213D] text-[#F5F1E8] px-6 py-3.5 rounded-[14px] text-sm font-semibold shadow-[0_8px_22px_-6px_rgba(20,33,61,0.38)] hover:bg-[#0D172B] lign-transition whitespace-nowrap shrink-0"
                >
                  Explorer la boutique
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          {/* Editorial Portrait Column — Exposition Title + Dual Mannequin Stage */}
          <div className="md:col-span-6 order-2 flex flex-col justify-center max-w-[500px] w-full mx-auto md:ml-auto md:mr-0">
            <HeroMannequinStage
              products={products}
              heroMannequin={heroMannequin}
              sectionHeading="Exposition"
              onSelectProduct={openProductDetail}
              onBuyFullOutfit={onBuyFullOutfit}
            />
          </div>
        </div>
      </section>

      {/* CLEAN BLEU MARINE FOOTER — LOGO + À PROPOS (POP-UP) + COPYRIGHTS LIGN & OUEST DYNAMICS */}
      <footer className="bg-[#14213D] text-[#F5F1E8] border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-[#CBD5E1]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <LignWordmark inverted size="sm" />
              <button
                type="button"
                onClick={onOpenAbout}
                className="text-[11px] font-medium text-[#F5F1E8]/85 hover:text-white underline underline-offset-4 decoration-white/35 hover:decoration-white lign-transition whitespace-nowrap cursor-pointer"
              >
                À propos
              </button>
              <span aria-hidden="true" className="text-white/25 hidden sm:inline">
                ·
              </span>
              <span>
                © {new Date().getFullYear()} LIGN · Tous droits réservés (OAPI) ·
                © {new Date().getFullYear()} Ouest Dynamics.
              </span>
            </div>
            <span
              className="inline-flex items-center shrink-0 self-start sm:self-center"
              title="Côte d'Ivoire"
              aria-label="Drapeau de la Côte d'Ivoire"
            >
              <svg
                width="24"
                height="16"
                viewBox="0 0 24 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="border border-white/20"
              >
                <rect width="8" height="16" fill="#F77F00" />
                <rect x="8" width="8" height="16" fill="#FFFFFF" />
                <rect x="16" width="8" height="16" fill="#009E60" />
              </svg>
            </span>
          </div>
        </div>
      </footer>

      {/* STUDIO POP-UP SHEET — NATIVE iOS BOTTOM SHEET & SEGMENTED CONTROL */}
      {studioOpen && !activeProduct && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-5 lg:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-modal-title"
          onClick={onCloseStudio}
        >
          <SwipeableSheet
            onClose={onCloseStudio}
            className="papier-mache-surface ios-sheet-shadow ios-sheet-enter w-full max-w-[1160px] h-[94dvh] sm:h-auto sm:max-h-[90dvh] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-white/55 flex flex-col overflow-hidden text-[#14213D]"
          >
            <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
              <div className="pt-2.5 pb-0.5 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              {/* Studio Header & iOS Segmented Category Tabs */}
              <div className="px-4 sm:px-7 py-3 sm:py-4 border-b border-[#14213D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 id="studio-modal-title" className="lign-text-h1 font-bold text-[#14213D]">
                    {selectedCategory === 'Nouveautés'
                      ? 'Nouvelles Collections'
                      : selectedCategory === 'Best-sellers'
                        ? 'Articles les plus vendus'
                        : 'Boutique'}
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-0.5">
                    {selectedCategory === 'Nouveautés'
                      ? 'Derniers drops streetwear & urbains · Stock physique Abidjan'
                      : selectedCategory === 'Best-sellers'
                        ? 'Les pièces les plus demandées · Livraison offerte'
                        : 'Stock physique Abidjan · Prix net TTC · Livraison offerte'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseStudio}
                  aria-label="Fermer la Boutique"
                  className="sm:hidden w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.08] text-[#14213D] hover:bg-[#14213D]/15 lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="ios-segmented-tray flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full"
                  role="tablist"
                  aria-label="Filtrer par catégorie de la Boutique"
                >
                  {CATEGORIES.map((category) => {
                    const active = selectedCategory === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(category)}
                        className={`px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                          active ? 'ios-segmented-active' : 'ios-segmented-idle'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={onCloseStudio}
                  aria-label="Fermer la Boutique"
                  className="hidden sm:inline-flex w-9 h-9 items-center justify-center rounded-full bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] hover:bg-[#14213D]/12 shrink-0 lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>
            </div>

            {/* Studio Product Grid — Multi-Angle Card Swipe (3 angles directly on card) */}
            <div className="p-4 sm:p-7 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {filteredProducts.map((product) => {
                  const totalStock = Object.values(product.stockBySize).reduce((a, b) => a + b, 0);
                  const isOutOfStock = totalStock <= 0;
                  const galleryImages =
                    product.gallery && product.gallery.length > 0
                      ? product.gallery
                      : [product.image];
                  const slideCount = Math.max(
                    1,
                    Math.min(
                      3,
                      galleryImages.length > 1 ? galleryImages.length : product.angles.length
                    )
                  );
                  const currentSlide = (cardAngleById[product.id] ?? 0) % slideCount;
                  const slideImgSrc =
                    galleryImages.length > 1
                      ? galleryImages[currentSlide] || product.image
                      : product.image;
                  const slideZoomClass =
                    galleryImages.length > 1
                      ? 'scale-100 object-center'
                      : product.angles[currentSlide]?.zoomClass || 'scale-100 object-center';
                  const slideAngleLabel =
                    galleryImages.length > 1
                      ? `Vue 0${currentSlide + 1}`
                      : product.angles[currentSlide]?.label || 'Face';

                  return (
                    <article
                      key={product.id}
                      onClick={() => openProductDetail(product)}
                      className="group cursor-pointer flex flex-col bg-transparent border-0 outline-none overflow-hidden lign-transition hover:-translate-y-0.5"
                    >
                      <div
                        className="relative aspect-[4/5] papier-mache-card rounded-[20px] overflow-hidden select-none shadow-[0_6px_18px_-8px_rgba(20,33,61,0.14)]"
                        onTouchStart={(e) => {
                          swipeStartXRef.current[product.id] = e.touches[0].clientX;
                        }}
                        onTouchEnd={(e) => {
                          const startX = swipeStartXRef.current[product.id];
                          if (startX === undefined || slideCount <= 1) return;
                          const dx = e.changedTouches[0].clientX - startX;
                          if (Math.abs(dx) > 32) {
                            e.stopPropagation();
                            cycleCardAngle(product.id, dx < 0 ? 1 : -1, slideCount);
                          }
                        }}
                      >
                        {!imgErrors[product.id] ? (
                          <img
                            src={slideImgSrc}
                            alt={`${product.name} — ${slideAngleLabel}`}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => markImageError(product.id)}
                            className={`w-full h-full object-cover lign-transition ${slideZoomClass} ${
                              isOutOfStock ? 'opacity-60 grayscale' : ''
                            }`}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#3A4966]">
                            <span className="font-mono-tabular text-[11px]">{product.sku}</span>
                            <span className="text-xs sm:text-sm font-semibold text-[#14213D] mt-2">
                              {product.name}
                            </span>
                          </div>
                        )}

                        {isOutOfStock && (
                          <div className="absolute top-2.5 left-2.5 bg-[#14213D]/90 backdrop-blur-md text-[#F5F1E8] px-2.5 py-1 rounded-full font-mono-tabular text-[10px] font-bold uppercase">
                            Épuisé
                          </div>
                        )}

                        {/* Left/right buttons hidden — angle switch via swipe or bottom indicator dots */}

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 flex items-center justify-between gap-2">
                          <div className="bg-[#F7F2EA]/85 backdrop-blur-md rounded-full px-2.5 py-0.5 sm:py-1 border border-white/60">
                            <span className="font-mono-tabular text-[10px] sm:text-[11px] font-medium text-[#14213D]">
                              {product.sku}
                            </span>
                          </div>

                          {slideCount > 1 && (
                            <div
                              className="flex items-center gap-1 bg-[#F7F2EA]/85 backdrop-blur-md rounded-full px-2 py-1.5 border border-white/60"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {Array.from({ length: slideCount }).map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  aria-label={`Angle ${idx + 1}`}
                                  onClick={() =>
                                    setCardAngleById((prev) => ({ ...prev, [product.id]: idx }))
                                  }
                                  className={`h-1.5 rounded-full lign-transition ${
                                    idx === currentSlide
                                      ? 'w-4 bg-[#14213D]'
                                      : 'w-1.5 bg-[#14213D]/30 hover:bg-[#14213D]/60'
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 pb-1 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-[#3A4966] mb-1">
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                isOutOfStock
                                  ? 'text-[#DC2626] font-semibold'
                                  : totalStock <= 4
                                    ? 'text-[#B45309] font-semibold'
                                    : ''
                              }
                            >
                              {isOutOfStock
                                ? 'Rupture'
                                : totalStock <= 4
                                  ? `Plus que ${totalStock}`
                                  : `${totalStock} en stock`}
                            </span>
                            {product.eligibleTryOn3070 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#B45309] font-medium">Essai 30/70</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-xs sm:text-base font-semibold text-[#14213D] leading-snug">
                            {product.name}
                          </h3>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3 pt-1">
                          <div>
                            <p className="font-mono-tabular text-sm sm:text-base font-bold text-[#14213D]">
                              {formatFCFA(product.priceFcfa)}
                            </p>
                            <p className="text-[10px] sm:text-[11px] font-semibold text-[#15803D] mt-0.5">
                              Livraison offerte
                            </p>
                          </div>
                          <span className="hidden sm:inline text-xs font-semibold text-[#14213D] group-hover:underline underline-offset-4 whitespace-nowrap shrink-0">
                            {isOutOfStock ? 'Voir détails' : 'Configurer'}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </SwipeableSheet>
        </div>
      )}

      {/* CONTIGUOUS PRODUCT DETAIL SHEET (PDP) — NATIVE iOS PRESENTATION */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 lg:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
        >
          <SwipeableSheet
            onClose={() => setActiveProduct(null)}
            className="papier-mache-surface ios-sheet-shadow ios-sheet-enter w-full max-w-[1120px] h-[95dvh] sm:h-auto sm:max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-white/55 grid grid-cols-1 lg:grid-cols-12 text-[#14213D]"
          >
            {/* LEFT: STUDIO GALLERY & ANGLES */}
            <div className="lg:col-span-7 papier-mache-card flex flex-col justify-between p-4 sm:p-6">
              <div
                data-swipe-handle="true"
                className="touch-none cursor-grab active:cursor-grabbing mb-3"
              >
                <div className="pb-2.5 flex justify-center" aria-hidden="true">
                  <div className="ios-grabber" />
                </div>
                <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/55 backdrop-blur-sm text-xs font-semibold text-[#14213D] hover:bg-white/80 lign-transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
                  Retour Boutique
                </button>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline font-mono-tabular text-[11px] text-[#3A4966]">
                    {activeProduct.angles[activeAngleIdx]?.spec}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Fermer la fiche produit"
                    className="lg:hidden w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.08] text-[#14213D]"
                  >
                    <X className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              </div>
              </div>

              <div
                className="relative aspect-[4/5] max-h-[420px] sm:max-h-[500px] w-full mx-auto rounded-[22px] overflow-hidden flex items-center justify-center shadow-[0_12px_30px_-10px_rgba(20,33,61,0.16)] select-none"
                onTouchStart={(e) => {
                  swipeStartXRef.current['__pdp__'] = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  const startX = swipeStartXRef.current['__pdp__'];
                  const totalAngles = activeProduct.angles.length;
                  if (startX === undefined || totalAngles <= 1) return;
                  const dx = e.changedTouches[0].clientX - startX;
                  if (Math.abs(dx) > 32) {
                    setActiveAngleIdx((prev) => (prev + (dx < 0 ? 1 : -1) + totalAngles) % totalAngles);
                  }
                }}
              >
                {!imgErrors[activeProduct.id] ? (
                  <img
                    src={activeProduct.image}
                    alt={`${activeProduct.name} — ${activeProduct.angles[activeAngleIdx]?.label}`}
                    referrerPolicy="no-referrer"
                    style={
                      activeProduct.has360View && activeAngleIdx === 4
                        ? {
                            transform: `perspective(900px) rotateY(${rotation360}deg)`,
                            transition: 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }
                        : undefined
                    }
                    className={`w-full h-full object-cover lign-transition ${
                      activeAngleIdx === 4
                        ? 'scale-100 object-center'
                        : activeProduct.angles[activeAngleIdx]?.zoomClass || 'scale-100'
                    }`}
                  />
                ) : (
                  <div className="text-center p-8 text-[#3A4966]">
                    <p className="font-mono-tabular text-xs">{activeProduct.sku}</p>
                    <p className="text-sm font-semibold text-[#14213D] mt-2">
                      {activeProduct.name}
                    </p>
                  </div>
                )}

                {activeProduct.angles.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Vue précédente"
                      onClick={() =>
                        setActiveAngleIdx(
                          (prev) => (prev - 1 + activeProduct.angles.length) % activeProduct.angles.length
                        )
                      }
                      className="ios-no-scale absolute inset-y-0 left-0 w-1/4 bg-transparent opacity-0 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Vue suivante"
                      onClick={() =>
                        setActiveAngleIdx((prev) => (prev + 1) % activeProduct.angles.length)
                      }
                      className="ios-no-scale absolute inset-y-0 right-0 w-1/4 bg-transparent opacity-0 cursor-pointer"
                    />
                  </>
                )}
              </div>

              {activeProduct.has360View && activeAngleIdx === 4 && (
                <div className="mt-4 papier-mache-surface ios-surface-card rounded-[16px] border p-3.5">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#14213D]">
                      <RotateCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                      Plateau motorisé 360°
                    </span>
                    <span className="font-mono-tabular text-[#3A4966]">{rotation360}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={rotation360}
                    onChange={(e) => setRotation360(Number(e.target.value))}
                    aria-label="Orientation 360 degrés de la chaussure"
                    className="w-full accent-[#14213D] cursor-pointer"
                  />
                </div>
              )}

              {/* Simple interactive switch progress bar */}
              {activeProduct.angles.length > 1 && (
                <div className="mt-4 px-1">
                  <div
                    role="tablist"
                    aria-label="Changer d’angle produit"
                    className="flex items-center gap-1.5 w-full"
                  >
                    {activeProduct.angles.map((angle, idx) => {
                      const isReached = idx <= activeAngleIdx;
                      const isCurrent = idx === activeAngleIdx;
                      return (
                        <button
                          key={angle.index}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          aria-label={angle.label}
                          onClick={() => setActiveAngleIdx(idx)}
                          className="group flex-1 py-2 cursor-pointer focus-visible:outline-2"
                        >
                          <span
                            className={`block h-[3.5px] w-full rounded-full transition-all duration-300 ${
                              isCurrent
                                ? 'bg-[#14213D] h-[4px]'
                                : isReached
                                  ? 'bg-[#14213D]/55 group-hover:bg-[#14213D]/80'
                                  : 'bg-[#14213D]/18 group-hover:bg-[#14213D]/35'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: CONTIGUOUS PURCHASE MODULE */}
            <div className="lg:col-span-5 p-5 sm:p-7 pb-safe flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="text-xs text-[#3A4966] flex items-center gap-2">
                    <span className="font-mono-tabular font-medium text-[#14213D]">
                      {activeProduct.sku}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProduct.category}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Fermer la fiche produit"
                    className="hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-full bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] hover:bg-[#14213D]/12 lign-transition"
                  >
                    <X className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>

                <h2 id="pdp-title" className="lign-text-h1 font-bold text-[#14213D] mt-2">
                  {activeProduct.name}
                </h2>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#14213D]/10">
                  <p className="lign-text-price text-[#14213D]">
                    {formatFCFA(activeProduct.priceFcfa)}
                  </p>
                  <span className="text-xs font-semibold text-[#15803D]">
                    Livraison offerte sur le Grand Abidjan
                  </span>
                </div>

                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <span className="font-semibold text-[#14213D]">
                      {activeProduct.category === 'Chaussures' ? 'Pointure EU' : 'Taille'}
                    </span>
                    <span className="font-mono-tabular text-[#3A4966]">
                      Stock disponible : {activeProduct.stockBySize[selectedSize] ?? 0} unité(s)
                    </span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {activeProduct.sizes.map((size) => {
                      const inStock = (activeProduct.stockBySize[size] ?? 0) > 0;
                      const active = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!inStock}
                          onClick={() => handleSizeChange(size)}
                          className={`min-h-[44px] py-2 font-mono-tabular text-xs font-semibold rounded-[12px] border lign-transition ${
                            active
                              ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-sm'
                              : inStock
                                ? 'papier-mache-surface text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/45'
                                : 'papier-mache-card text-[#7A8496] border-[#14213D]/8 line-through cursor-not-allowed'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeProduct.eligibleTryOn3070 && (
                  <div className="mt-5 border border-[#B45309]/30 papier-mache-bg rounded-[18px] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
                    {forceFullPrepay ? (
                      <div className="flex items-start gap-2.5 text-xs text-[#991B1B]">
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                        <div>
                          <p className="font-bold">Option Essai 30/70 suspendue sur votre profil</p>
                          <p className="mt-1 text-[#3A4966]">
                            Suite à votre note client (&lt; 3,0/5), le prépaiement intégral 100 %
                            est requis pour cette commande.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-bold text-[#B45309]">
                              Option Essai LIGN 30/70 Zero-Touch
                            </p>
                            <p className="text-xs text-[#3A4966] mt-1 leading-relaxed">
                              Réglez 30 % maintenant ({formatFCFA(activeProduct.priceFcfa * 0.3)}),
                              essayez 15 min à la livraison avec une pointure de secours gratuite,
                              puis soldez 70 % ({formatFCFA(activeProduct.priceFcfa * 0.7)}).
                            </p>
                          </div>
                          {/* Authentic Native iOS UISwitch */}
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enableTryOn3070}
                            aria-label="Activer l'option Essai LIGN 30/70"
                            onClick={() => setEnableTryOn3070((prev) => !prev)}
                            className={`relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-[2px] lign-transition ${
                              enableTryOn3070 ? 'bg-[#15803D]' : 'bg-[#14213D]/20'
                            }`}
                          >
                            <span
                              className={`block h-[27px] w-[27px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.22)] transition-transform duration-200 ${
                                enableTryOn3070 ? 'translate-x-[20px]' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        {enableTryOn3070 && (
                          <div className="mt-3 pt-3 border-t border-[#14213D]/10 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[#14213D]">
                              Pointure de secours gratuite :
                            </span>
                            <div className="flex items-center gap-1.5">
                              {getAdjacentSizes(activeProduct, selectedSize).map((alt) => (
                                <button
                                  key={alt}
                                  type="button"
                                  onClick={() => setBackupSize(alt)}
                                  className={`px-3 py-1.5 font-mono-tabular text-xs font-semibold rounded-[10px] border lign-transition ${
                                    backupSize === alt
                                      ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-sm'
                                      : 'papier-mache-surface text-[#14213D] border-[#14213D]/15'
                                  }`}
                                >
                                  EU {alt}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div className="mt-5 space-y-2 text-xs text-[#3A4966]">
                  <p>
                    <strong className="text-[#14213D]">Matières :</strong> {activeProduct.composition}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  type="button"
                  disabled={(activeProduct.stockBySize[selectedSize] ?? 0) <= 0}
                  onClick={handleConfirmAdd}
                  className="w-full min-h-[52px] py-3.5 px-4 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] disabled:opacity-45 disabled:cursor-not-allowed rounded-[15px] shadow-[0_10px_24px_-6px_rgba(20,33,61,0.38)] text-xs sm:text-sm font-bold tracking-wide lign-transition font-mono-tabular"
                >
                  {(activeProduct.stockBySize[selectedSize] ?? 0) <= 0
                    ? 'TAILLE EN RUPTURE DE STOCK'
                    : activeProduct.eligibleTryOn3070 && enableTryOn3070 && !forceFullPrepay
                      ? `RÉSERVER ESSAI 30/70 — ${formatFCFA(activeProduct.priceFcfa * 0.3)}`
                      : `ACQUÉRIR À - ${formatFCFA(activeProduct.priceFcfa)}`}
                </button>

                <div className="border border-[#14213D]/10 papier-mache-card rounded-[16px] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.75} />
                    <span className="text-[#14213D]">
                      <strong className="font-mono-tabular">LIVRAISON OFFERTE</strong> — Grand
                      Abidjan (0 FCFA)
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ArrowRightLeft
                      className={`w-4 h-4 shrink-0 ${
                        activeProduct.eligibleTryOn3070 ? 'text-[#B45309]' : 'text-[#3A4966]'
                      }`}
                      strokeWidth={1.75}
                    />
                    <span className="text-[#14213D]">
                      <strong className="font-mono-tabular">ESSAI LIGN 30/70</strong> —{' '}
                      {activeProduct.eligibleTryOn3070
                        ? 'Chaussures (Option Active)'
                        : 'Exclusif Chaussures · 100 % électronique'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.75} />
                    <span className="text-[#14213D]">
                      <strong className="font-mono-tabular">ÉCHANGE 48H</strong> — Ou Avoir Crédité
                      +10 %
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#3A4966]">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.75} />
                  <span>Scellé de sécurité LIGN — ABJ & validation finale par code OTP.</span>
                </div>
              </div>
            </div>
          </SwipeableSheet>
        </div>
      )}
    </div>
  );
};
