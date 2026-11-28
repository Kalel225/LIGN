import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChevronDown,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { HeroMannequinLook, LegalDocKey, Product, ProductCategory } from '../types/lign';
import { formatFCFA } from '../utils/sonicBranding';
import { HeroMannequinStage } from './HeroMannequinStage';
import { LignWordmark } from './LignWordmark';

interface StorefrontViewProps {
  products: Product[];
  heroMannequin: HeroMannequinLook;
  studioOpen: boolean;
  onOpenStudio: (category?: 'Tout' | ProductCategory) => void;
  onCloseStudio: () => void;
  initialStudioCategory: 'Tout' | ProductCategory;
  onAddToCart: (
    product: Product,
    size: string,
    isTryOn3070: boolean,
    backupSize?: string
  ) => void;
  onOpenLegal: (doc: LegalDocKey) => void;
  onNavigateAdmin: () => void;
  onNavigateLivreur: () => void;
  onNavigateHub: () => void;
}

const CATEGORIES: ('Tout' | ProductCategory)[] = [
  'Tout',
  'Chaussures',
  'Vêtements',
  'Accessoires',
];

function getAbidjanGmtTime(): string {
  const now = new Date();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  return `${hh}h${mm} GMT`;
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  products,
  heroMannequin,
  studioOpen,
  onOpenStudio,
  onCloseStudio,
  initialStudioCategory,
  onAddToCart,
  onOpenLegal,
  onNavigateAdmin,
  onNavigateLivreur,
  onNavigateHub,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Tout' | ProductCategory>(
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
  const [openFooterPart, setOpenFooterPart] = useState<Record<string, boolean>>({});

  const toggleFooterPart = (key: string) => {
    setOpenFooterPart((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    setSelectedCategory(initialStudioCategory);
  }, [initialStudioCategory, studioOpen]);

  useEffect(() => {
    const id = window.setInterval(() => setGmtTime(getAbidjanGmtTime()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'Tout') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const openProductDetail = (product: Product) => {
    const firstAvailable =
      product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) || product.sizes[0];
    setActiveProduct(product);
    setSelectedSize(firstAvailable);
    setEnableTryOn3070(product.eligibleTryOn3070);
    setActiveAngleIdx(0);
    setRotation360(0);

    if (product.eligibleTryOn3070) {
      const idx = product.sizes.indexOf(firstAvailable);
      const next = product.sizes[idx + 1] || product.sizes[idx - 1] || '';
      setBackupSize(next);
    } else {
      setBackupSize('');
    }
  };

  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
    if (activeProduct?.eligibleTryOn3070) {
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
    onAddToCart(
      activeProduct,
      selectedSize,
      activeProduct.eligibleTryOn3070 && enableTryOn3070,
      activeProduct.eligibleTryOn3070 && enableTryOn3070 ? backupSize : undefined
    );
    setActiveProduct(null);
    onCloseStudio();
  };

  const markImageError = (key: string) => {
    setImgErrors((prev) => ({ ...prev, [key]: true }));
  };

  return (
    <div className="papier-mache-bg text-[#14213D]">
      {/* SPACIOUS EDITORIAL HERO — FULL BREATHING ROOM, SCROLL TO REACH FOOTER */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 sm:pt-10 sm:pb-16 lg:min-h-[calc(100svh-64px)] lg:flex lg:items-center">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-8 lg:gap-12 items-stretch w-full">
          {/* Text Column */}
          <div className="md:col-span-6 flex flex-col justify-between py-1 lg:py-6 order-1">
            <div>
              <p className="font-mono-tabular text-xs font-medium text-[#3A4966] mb-4 sm:mb-5">
                Abidjan, {gmtTime}
              </p>
              <h1 className="lign-text-hero font-extrabold text-[#14213D] max-w-xl mb-5 sm:mb-6">
                La ligne claire du vestiaire abidjanais.
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#3A4966] max-w-lg mb-7 sm:mb-8">
                Chaque pièce est photographiée dans notre studio à Abidjan et stockée localement.
                Le prix affiché est le prix net payé : livraison offerte sur le Grand Abidjan,
                règlement 100 % électronique et remise validée par code OTP.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenStudio('Tout')}
                  className="inline-flex items-center justify-center gap-2.5 bg-[#14213D] text-[#F5F1E8] px-6 py-3.5 rounded-none text-sm font-semibold hover:bg-[#0D172B] lign-transition whitespace-nowrap shrink-0"
                >
                  Explorer le Studio
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenStudio('Chaussures')}
                  className="inline-flex items-center justify-center gap-2 border border-[#14213D] text-[#14213D] bg-transparent px-5 py-3.5 rounded-none text-sm font-semibold hover:bg-[#14213D]/5 lign-transition whitespace-nowrap shrink-0"
                >
                  Essai 30/70 Chaussures
                </button>
              </div>
            </div>

            <div className="mt-8 sm:mt-10 pt-6 border-t border-[#BEB099] grid grid-cols-3 gap-4 sm:gap-6">
              <div>
                <p className="font-mono-tabular text-xs sm:text-sm font-bold text-[#15803D]">
                  Livraison offerte
                </p>
                <p className="text-[11px] sm:text-xs text-[#3A4966] mt-1 leading-snug">
                  Grand Abidjan · 0 FCFA
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-xs sm:text-sm font-bold text-[#14213D]">
                  30 / 70 %
                </p>
                <p className="text-[11px] sm:text-xs text-[#3A4966] mt-1 leading-snug">
                  Essai chaussures 10 min
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-xs sm:text-sm font-bold text-[#15803D]">
                  +10 % Avoir
                </p>
                <p className="text-[11px] sm:text-xs text-[#3A4966] mt-1 leading-snug">
                  Échange 48h ou crédit
                </p>
              </div>
            </div>
          </div>

          {/* Editorial Portrait Column — Dual Mannequin Camera Pan Stage (Zero Bottom Description) */}
          <div className="md:col-span-6 order-2 flex items-center max-w-[500px] w-full mx-auto md:ml-auto md:mr-0">
            <HeroMannequinStage
              products={products}
              heroMannequin={heroMannequin}
              onSelectProduct={openProductDetail}
            />
          </div>
        </div>
      </section>

      {/* COMPACT BLEU MARINE FOOTER WITH PLAIN-TEXT COLLAPSIBLE DROPDOWNS */}
      <footer className="bg-[#14213D] text-[#F5F1E8] border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-6 items-start">
            {/* Part 1: LIGN COMMERCE CI SARL */}
            <div>
              <button
                type="button"
                aria-expanded={!!openFooterPart.company}
                onClick={() => toggleFooterPart('company')}
                className="inline-flex items-center gap-1.5 py-1 text-left text-xs font-semibold text-white hover:text-[#CBD5E1] rounded-none lign-transition"
              >
                <span>LIGN COMMERCE CI SARL</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-[#CBD5E1] transition-transform duration-200 ${
                    openFooterPart.company ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
              {openFooterPart.company && (
                <div className="pt-2 space-y-2 text-xs text-[#CBD5E1]">
                  <p className="leading-relaxed">
                    Cocody Deux-Plateaux, Rue des Jardins, Abidjan, Côte d’Ivoire. Achat-revente
                    curaté en stock propre.
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5 text-xs font-semibold text-[#F5F1E8]">
                    <a
                      href="/admin"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        onNavigateAdmin();
                      }}
                      className="hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Admin
                    </a>
                    <span aria-hidden="true" className="text-white/35">
                      ·
                    </span>
                    <a
                      href="/livreur"
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
                          return;
                        }
                        e.preventDefault();
                        onNavigateLivreur();
                      }}
                      className="hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Livreur
                    </a>
                    <span aria-hidden="true" className="text-white/35">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={onNavigateHub}
                      className="hover:underline underline-offset-4 whitespace-nowrap"
                    >
                      Charte & Dossier
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Part 2: Conformité & Contrats */}
            <div>
              <button
                type="button"
                aria-expanded={!!openFooterPart.legal}
                onClick={() => toggleFooterPart('legal')}
                className="inline-flex items-center gap-1.5 py-1 text-left text-xs font-semibold text-white hover:text-[#CBD5E1] rounded-none lign-transition"
              >
                <span>Conformité & Contrats OHADA / ARTCI</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-[#CBD5E1] transition-transform duration-200 ${
                    openFooterPart.legal ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
              {openFooterPart.legal && (
                <div className="pt-2 flex flex-col items-start gap-1.5 text-xs text-[#CBD5E1]">
                  <button
                    type="button"
                    onClick={() => onOpenLegal('mentions')}
                    className="hover:text-white lign-transition text-left"
                  >
                    Mentions Légales (lign.ci)
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('cgv')}
                    className="hover:text-white lign-transition text-left"
                  >
                    Conditions Générales de Vente (CGV)
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('artci')}
                    className="hover:text-white lign-transition text-left"
                  >
                    Confidentialité & Données (ARTCI Loi n° 2013-450)
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLegal('charter_livreur')}
                    className="hover:text-white lign-transition text-left"
                  >
                    Charte Livreur Zero-Touch
                  </button>
                </div>
              )}
            </div>

            {/* Part 3: Paiements Électroniques */}
            <div>
              <button
                type="button"
                aria-expanded={!!openFooterPart.payments}
                onClick={() => toggleFooterPart('payments')}
                className="inline-flex items-center gap-1.5 py-1 text-left text-xs font-semibold text-white hover:text-[#CBD5E1] rounded-none lign-transition"
              >
                <span>Paiements Électroniques</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 text-[#CBD5E1] transition-transform duration-200 ${
                    openFooterPart.payments ? 'rotate-180' : ''
                  }`}
                  strokeWidth={1.75}
                />
              </button>
              {openFooterPart.payments && (
                <div className="pt-2 space-y-1.5 text-xs text-[#CBD5E1]">
                  <p className="leading-relaxed">
                    Wave · Orange Money · MTN MoMo · Moov Money · Visa · Mastercard
                  </p>
                  <p className="font-mono-tabular text-[11px] text-[#F59E0B]">
                    Règle Zéro Espèces à la livraison
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-white/15 flex items-center justify-between gap-4 text-[11px] text-[#CBD5E1]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <LignWordmark inverted size="sm" />
              <span>
                © {new Date().getFullYear()} LIGN COMMERCE CI SARL · Tous droits réservés (OAPI).
              </span>
            </div>
            <span
              className="inline-flex items-center shrink-0"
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

      {/* STUDIO POP-UP MODAL — MOBILE-FIRST 2-COL GRID, BORDERLESS ITEMS ON HOVER, SQUARE BUTTONS */}
      {studioOpen && !activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#14213D]/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-5 lg:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="studio-modal-title"
          onClick={onCloseStudio}
        >
          <div
            className="papier-mache-surface w-full max-w-[1160px] h-[94dvh] sm:h-auto sm:max-h-[90dvh] border-t sm:border border-[#BEB099] flex flex-col overflow-hidden text-[#14213D]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Studio Header & Scrollable Category Tabs */}
            <div className="px-4 sm:px-7 py-4 sm:py-5 border-b border-[#BEB099] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shrink-0">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 id="studio-modal-title" className="lign-text-h1 font-bold text-[#14213D]">
                    Studio
                  </h2>
                  <p className="text-xs text-[#3A4966] mt-0.5">
                    Stock physique Abidjan · Prix net TTC · Livraison offerte
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCloseStudio}
                  aria-label="Fermer le Studio"
                  className="sm:hidden p-2 text-[#14213D] hover:bg-[#D2C5AF] rounded-none"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex items-center gap-1 p-1 papier-mache-card overflow-x-auto no-scrollbar max-w-full"
                  role="tablist"
                  aria-label="Filtrer par catégorie du Studio"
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
                        className={`px-3.5 py-2 text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#14213D] text-[#F5F1E8]'
                            : 'text-[#3A4966] hover:text-[#14213D]'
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
                  aria-label="Fermer le Studio"
                  className="hidden sm:inline-flex p-2 text-[#3A4966] hover:text-[#14213D] rounded-none shrink-0"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Studio Product Grid — Borderless Articles on Idle & Hover */}
            <div className="p-4 sm:p-7 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                {filteredProducts.map((product) => {
                  const totalStock = Object.values(product.stockBySize).reduce((a, b) => a + b, 0);
                  return (
                    <article
                      key={product.id}
                      onClick={() => openProductDetail(product)}
                      className="group cursor-pointer flex flex-col bg-transparent border-0 outline-none overflow-hidden lign-transition hover:-translate-y-0.5"
                    >
                      <div className="relative aspect-[4/5] papier-mache-card overflow-hidden">
                        {!imgErrors[product.id] ? (
                          <img
                            src={product.image}
                            alt={`${product.name} — Photographie studio LIGN Abidjan`}
                            referrerPolicy="no-referrer"
                            onError={() => markImageError(product.id)}
                            className="w-full h-full object-cover object-center group-hover:scale-[1.03] lign-transition"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#3A4966]">
                            <span className="font-mono-tabular text-[11px]">{product.sku}</span>
                            <span className="text-xs sm:text-sm font-semibold text-[#14213D] mt-2">
                              {product.name}
                            </span>
                          </div>
                        )}
                        <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 papier-mache-surface/95 px-2 py-0.5 sm:px-2.5 sm:py-1">
                          <span className="font-mono-tabular text-[10px] sm:text-[11px] font-medium text-[#14213D]">
                            {product.sku}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 pb-1 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-[#3A4966] mb-1">
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{totalStock} en stock</span>
                            {product.eligibleTryOn3070 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#B45309] font-medium">30/70</span>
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
                            Configurer
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTIGUOUS PRODUCT DETAIL MODAL (PDP) — RESPONSIVE MOBILE & TABLET */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#14213D]/60 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4 lg:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-title"
          onClick={() => setActiveProduct(null)}
        >
          <div
            className="papier-mache-surface w-full max-w-[1120px] h-[100dvh] sm:h-auto sm:max-h-[92vh] overflow-y-auto border-0 sm:border border-[#BEB099] grid grid-cols-1 lg:grid-cols-12 text-[#14213D]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* LEFT: STUDIO GALLERY & ANGLES */}
            <div className="lg:col-span-7 papier-mache-card flex flex-col justify-between p-4 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <button
                  type="button"
                  onClick={() => setActiveProduct(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14213D] hover:underline py-1"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
                  Retour Studio
                </button>
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline font-mono-tabular text-[11px] text-[#3A4966]">
                    {activeProduct.angles[activeAngleIdx]?.spec}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="Fermer la fiche produit"
                    className="lg:hidden p-1.5 text-[#14213D]"
                  >
                    <X className="w-5 h-5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <div className="relative aspect-[4/5] max-h-[420px] sm:max-h-[500px] w-full mx-auto overflow-hidden flex items-center justify-center">
                {!imgErrors[activeProduct.id] ? (
                  <img
                    src={activeProduct.image}
                    alt={`${activeProduct.name} — ${activeProduct.angles[activeAngleIdx]?.label}`}
                    referrerPolicy="no-referrer"
                    style={
                      activeProduct.has360View && activeAngleIdx === 4
                        ? {
                            transform: `perspective(900px) rotateY(${rotation360}deg)`,
                            transition: 'transform 120ms cubic-bezier(0.2, 0, 0, 1)',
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
              </div>

              {activeProduct.has360View && activeAngleIdx === 4 && (
                <div className="mt-4 papier-mache-surface border border-[#BEB099] p-3">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#14213D]">
                      <RotateCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Plateau motorisé 360° Studio Abidjan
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

              <div className="mt-4 flex sm:grid sm:grid-cols-5 gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                {activeProduct.angles.map((angle, idx) => {
                  const isCurrent = idx === activeAngleIdx;
                  return (
                    <button
                      key={angle.index}
                      type="button"
                      onClick={() => setActiveAngleIdx(idx)}
                      className={`px-3 py-2 text-left rounded-none border lign-transition shrink-0 sm:shrink ${
                        isCurrent
                          ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                          : 'papier-mache-surface text-[#14213D] border-[#BEB099] hover:border-[#14213D]'
                      }`}
                    >
                      <span className="block font-mono-tabular text-[10px] opacity-75">
                        Plan {angle.index}
                      </span>
                      <span className="block text-[11px] font-medium whitespace-nowrap sm:truncate">
                        {angle.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: CONTIGUOUS PURCHASE MODULE */}
            <div className="lg:col-span-5 p-5 sm:p-7 flex flex-col justify-between gap-6">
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
                    className="hidden lg:inline-flex p-1.5 text-[#3A4966] hover:text-[#14213D] rounded-none"
                  >
                    <X className="w-5 h-5" strokeWidth={1.5} />
                  </button>
                </div>

                <h2 id="pdp-title" className="lign-text-h1 font-bold text-[#14213D] mt-2">
                  {activeProduct.name}
                </h2>

                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#BEB099]">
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
                      Stock dépôt : {activeProduct.stockBySize[selectedSize] ?? 0} unité(s)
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
                          className={`min-h-[42px] py-2 font-mono-tabular text-xs font-semibold rounded-none border lign-transition ${
                            active
                              ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                              : inStock
                                ? 'papier-mache-surface text-[#14213D] border-[#B4A68E] hover:border-[#14213D]'
                                : 'papier-mache-card text-[#7A8496] border-[#BEB099] line-through cursor-not-allowed'
                          }`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeProduct.eligibleTryOn3070 && (
                  <div className="mt-5 border border-[#B45309]/45 papier-mache-bg p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#B45309]">
                          Option Essai LIGN 30/70 Zero-Touch
                        </p>
                        <p className="text-xs text-[#3A4966] mt-1 leading-relaxed">
                          Réglez 30 % maintenant ({formatFCFA(activeProduct.priceFcfa * 0.3)}),
                          essayez 10 min à la livraison avec une pointure de secours gratuite, puis
                          soldez 70 % ({formatFCFA(activeProduct.priceFcfa * 0.7)}).
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enableTryOn3070}
                        onClick={() => setEnableTryOn3070((prev) => !prev)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-none border lign-transition whitespace-nowrap shrink-0 ${
                          enableTryOn3070
                            ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                            : 'papier-mache-card text-[#14213D] border-[#B4A68E]'
                        }`}
                      >
                        {enableTryOn3070 ? 'Activé' : 'Activer'}
                      </button>
                    </div>

                    {enableTryOn3070 && (
                      <div className="mt-3 pt-3 border-t border-[#BEB099] flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#14213D]">
                          Pointure de secours gratuite :
                        </span>
                        <div className="flex items-center gap-1.5">
                          {getAdjacentSizes(activeProduct, selectedSize).map((alt) => (
                            <button
                              key={alt}
                              type="button"
                              onClick={() => setBackupSize(alt)}
                              className={`px-2.5 py-1.5 font-mono-tabular text-xs font-semibold rounded-none border ${
                                backupSize === alt
                                  ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                                  : 'papier-mache-surface text-[#14213D] border-[#B4A68E]'
                              }`}
                            >
                              EU {alt}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 space-y-2 text-xs text-[#3A4966]">
                  <p>
                    <strong className="text-[#14213D]">Matières :</strong> {activeProduct.composition}
                  </p>
                  <p>
                    <strong className="text-[#14213D]">Coupe & Conseil :</strong>{' '}
                    {activeProduct.fitNote}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  className="w-full py-4 px-4 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] rounded-none text-xs sm:text-sm font-bold tracking-wide lign-transition font-mono-tabular"
                >
                  {activeProduct.eligibleTryOn3070 && enableTryOn3070
                    ? `RÉSERVER ESSAI 30/70 — ${formatFCFA(activeProduct.priceFcfa * 0.3)}`
                    : `ACQUÉRIR — ${formatFCFA(activeProduct.priceFcfa)} (LIVRAISON OFFERTE)`}
                </button>

                <div className="border border-[#14213D]/30 papier-mache-card p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Check className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.5} />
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
                      strokeWidth={1.5}
                    />
                    <span className="text-[#14213D]">
                      <strong className="font-mono-tabular">ESSAI LIGN 30/70</strong> —{' '}
                      {activeProduct.eligibleTryOn3070
                        ? 'Chaussures (Option Active)'
                        : 'Exclusif Chaussures · 100 % électronique'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.5} />
                    <span className="text-[#14213D]">
                      <strong className="font-mono-tabular">ÉCHANGE 48H</strong> — Ou Avoir Crédité
                      +10 %
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-[#3A4966]">
                  <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.5} />
                  <span>Scellé de sécurité LIGN — ABJ & validation finale par code OTP.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
