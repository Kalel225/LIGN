import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { HERO_FEMALE_IMAGE, HERO_IMAGE } from '../data/catalog';
import { HeroMannequinLook, Product } from '../types/lign';
import { formatFCFA } from '../utils/sonicBranding';
import { LignWordmark } from './LignWordmark';

interface MannequinCallout {
  key: string;
  index: string;
  role: string;
  side: 'left' | 'right';
  anchorX: number;
  anchorY: number;
  elbowX: number;
  labelX: number;
  labelY: number;
  product: Product;
}

interface HeroMannequinStageProps {
  products: Product[];
  heroMannequin: HeroMannequinLook;
  sectionHeading?: string;
  onSelectProduct?: (product: Product) => void;
  onBuyFullOutfit?: (outfitProducts: Product[], lookLabel: string) => void;
  controlledIndex?: 0 | 1;
  onIndexChange?: (idx: 0 | 1) => void;
  autoPan?: boolean;
  compactPreview?: boolean;
}

export const HeroMannequinStage: React.FC<HeroMannequinStageProps> = ({
  products,
  heroMannequin,
  sectionHeading,
  onSelectProduct,
  onBuyFullOutfit,
  controlledIndex,
  onIndexChange,
  autoPan = true,
  compactPreview = false,
}) => {
  const [internalIndex, setInternalIndex] = useState<0 | 1>(0);
  const activeIndex: 0 | 1 = controlledIndex !== undefined ? controlledIndex : internalIndex;

  // Separate explicit click-pinned state from mouse-only hover state so clicking/tapping
  // a callout button never gets cancelled by a preceding mouseenter event.
  const [pinnedCalloutKey, setPinnedCalloutKey] = useState<string | null>(null);
  const [hoveredCalloutKey, setHoveredCalloutKey] = useState<string | null>(null);
  const effectiveCalloutKey = pinnedCalloutKey ?? hoveredCalloutKey;

  const [isDragging, setIsDragging] = useState(false);
  const [imgErrors, setImgErrors] = useState<{ male?: boolean; female?: boolean }>({});

  const stageRef = useRef<HTMLDivElement | null>(null);
  const hoverCloseTimer = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startProgress: number;
    hasMoved: boolean;
    lockedAxis: 'none' | 'x' | 'y';
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startProgress: 0,
    hasMoved: false,
    lockedAxis: 'none',
  });

  const animControlsRef = useRef<ReturnType<typeof animate> | null>(null);

  // Continuous 0 (Homme, left) -> 1 (Femme, right)
  const cameraProgress = useMotionValue<number>(activeIndex);

  const runCameraTransition = (target: 0 | 1, duration: number) => {
    animControlsRef.current?.stop();
    animControlsRef.current = animate(cameraProgress, target, {
      duration,
      ease: [0.32, 0.72, 0, 1],
    });
  };

  // Sync cameraProgress smoothly whenever activeIndex changes (auto-pan or controlled prop)
  useEffect(() => {
    if (dragStateRef.current.active) return;
    runCameraTransition(activeIndex, 0.9);
    return () => {
      animControlsRef.current?.stop();
    };
  }, [activeIndex, cameraProgress]);

  // Continuous 10s ping-pong studio pan (left -> right -> left) paused while dragging or inspecting a piece
  useEffect(() => {
    if (!autoPan || controlledIndex !== undefined || isDragging || effectiveCalloutKey !== null) {
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setTimeout(() => {
      setInternalIndex((prev) => (prev === 0 ? 1 : 0));
    }, 10000);
    return () => window.clearTimeout(timer);
  }, [autoPan, controlledIndex, activeIndex, isDragging, effectiveCalloutKey]);

  const closeAllCallouts = () => {
    clearHoverCloseTimer();
    setPinnedCalloutKey(null);
    setHoveredCalloutKey(null);
  };

  const commitIndex = (next: 0 | 1) => {
    closeAllCallouts();
    const indexChanged = next !== activeIndex;
    if (controlledIndex === undefined) {
      setInternalIndex(next);
    }
    onIndexChange?.(next);
    // If snapping back to the same index after a partial swipe, animate back smoothly;
    // otherwise the activeIndex effect handles the single smooth transition with zero overlap.
    if (!indexChanged) {
      runCameraTransition(next, 0.55);
    }
  };

  // Pure GPU-composited side-by-side studio cyclorama glide (transform + opacity ONLY, 60/120fps)
  const maleX = useTransform(cameraProgress, [0, 1], ['0%', '-100%']);
  const maleScale = useTransform(cameraProgress, [0, 0.5, 1], [1, 0.985, 0.97]);
  const maleOpacity = useTransform(cameraProgress, [0, 0.75, 1], [1, 0.85, 0.4]);

  const femaleX = useTransform(cameraProgress, [0, 1], ['100%', '0%']);
  const femaleScale = useTransform(cameraProgress, [0, 0.5, 1], [0.97, 0.985, 1]);
  const femaleOpacity = useTransform(cameraProgress, [0, 0.25, 1], [0.4, 0.85, 1]);

  // Callout labels gently vanish as soon as the glide begins, crisp when locked on subject
  const maleUiOpacity = useTransform(cameraProgress, [0, 0.14], [1, 0]);
  const femaleUiOpacity = useTransform(cameraProgress, [0.86, 1], [0, 1]);

  const clearHoverCloseTimer = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };

  const scheduleHoverClose = () => {
    clearHoverCloseTimer();
    hoverCloseTimer.current = window.setTimeout(() => {
      setHoveredCalloutKey(null);
    }, 320);
  };

  useEffect(() => {
    return () => clearHoverCloseTimer();
  }, []);

  // Close active piece popover when clicking anywhere outside the card or callout triggers
  useEffect(() => {
    if (!effectiveCalloutKey) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-callout-card="true"]')) return;
      if (target.closest('[data-callout-trigger="true"]')) return;
      setPinnedCalloutKey(null);
      setHoveredCalloutKey(null);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPinnedCalloutKey(null);
        setHoveredCalloutKey(null);
      }
    };
    document.addEventListener('pointerdown', handleOutsidePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [effectiveCalloutKey]);

  useEffect(() => {
    setImgErrors((prev) => ({ ...prev, male: false }));
  }, [heroMannequin.image]);

  useEffect(() => {
    setImgErrors((prev) => ({ ...prev, female: false }));
  }, [heroMannequin.female?.image]);

  // Real-time horizontal drag / touch swipe handler for turning the studio camera
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, [data-callout-card="true"]')) return;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startProgress: cameraProgress.get(),
      hasMoved: false,
      lockedAxis: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.lockedAxis === 'none') {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        // Vertical scroll gesture on mobile: release drag
        drag.active = false;
        drag.lockedAxis = 'y';
        return;
      }
      drag.lockedAxis = 'x';
      drag.hasMoved = true;
      animControlsRef.current?.stop();
      setIsDragging(true);
      closeAllCallouts();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture error
      }
    }

    const width = stageRef.current?.clientWidth || 380;
    // 1:1 natural swipe tracking across the frame width
    const nextProgress = Math.min(1, Math.max(0, drag.startProgress - dx / width));
    cameraProgress.set(nextProgress);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const current = cameraProgress.get();
    const moved = drag.hasMoved;
    drag.active = false;
    drag.pointerId = null;
    drag.hasMoved = false;

    if (moved) {
      setIsDragging(false);
      let target: 0 | 1 = activeIndex;
      if (activeIndex === 0) {
        target = current > 0.2 || dx < -36 ? 1 : 0;
      } else {
        target = current < 0.8 || dx > 36 ? 0 : 1;
      }
      commitIndex(target);
    }
  };

  // Horizontal two-finger trackpad swipe support
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 14) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 550) return;
    wheelLockRef.current = now;
    if (e.deltaX > 0 && activeIndex === 0) {
      commitIndex(1);
    } else if (e.deltaX < 0 && activeIndex === 1) {
      commitIndex(0);
    }
  };

  const maleCallouts = useMemo<MannequinCallout[]>(() => {
    const list: MannequinCallout[] = [];
    const push = (
      id: string,
      index: string,
      role: string,
      side: 'left' | 'right',
      anchorX: number,
      anchorY: number,
      elbowX: number,
      labelX: number,
      labelY: number
    ) => {
      const product = products.find((p) => p.id === id);
      if (product) {
        list.push({
          key: `male-${role}-${product.id}`,
          index,
          role,
          side,
          anchorX,
          anchorY,
          elbowX,
          labelX,
          labelY,
          product,
        });
      }
    };
    push(heroMannequin.topProductId, '01', 'Haut', 'left', 43, 33, 29, 19, 27);
    push(heroMannequin.watchProductId, '02', 'Accessoire', 'right', 64.5, 52.5, 73, 81, 46);
    push(heroMannequin.bottomProductId, '03', 'Bas', 'left', 43, 66, 29, 19, 63);
    push(heroMannequin.shoeProductId, '04', 'Chaussures', 'right', 58, 88.5, 70, 80, 78);
    return list;
  }, [products, heroMannequin]);

  const femaleLook = heroMannequin.female;
  const femaleCallouts = useMemo<MannequinCallout[]>(() => {
    const list: MannequinCallout[] = [];
    if (!femaleLook) return list;
    const push = (
      id: string,
      index: string,
      role: string,
      side: 'left' | 'right',
      anchorX: number,
      anchorY: number,
      elbowX: number,
      labelX: number,
      labelY: number
    ) => {
      const product = products.find((p) => p.id === id);
      if (product) {
        list.push({
          key: `female-${role}-${product.id}`,
          index,
          role,
          side,
          anchorX,
          anchorY,
          elbowX,
          labelX,
          labelY,
          product,
        });
      }
    };
    // Exact calibrated coordinates for the feminine Abidjan studio portrait
    push(femaleLook.topProductId, '01', 'Haut', 'right', 59, 31, 71, 81, 26);
    push(femaleLook.accessoryProductId, '02', 'Accessoire', 'left', 38, 61, 28, 19, 54);
    push(femaleLook.bottomProductId, '03', 'Bas', 'right', 60, 64, 72, 81, 61);
    push(femaleLook.shoeProductId, '04', 'Chaussures', 'left', 49, 88, 33, 21, 78);
    return list;
  }, [products, femaleLook]);

  const maleOutfitProducts = useMemo(
    () => maleCallouts.map((c) => c.product),
    [maleCallouts]
  );
  const maleOutfitTotal = useMemo(
    () => maleOutfitProducts.reduce((sum, p) => sum + p.priceFcfa, 0),
    [maleOutfitProducts]
  );

  const femaleOutfitProducts = useMemo(
    () => femaleCallouts.map((c) => c.product),
    [femaleCallouts]
  );
  const femaleOutfitTotal = useMemo(
    () => femaleOutfitProducts.reduce((sum, p) => sum + p.priceFcfa, 0),
    [femaleOutfitProducts]
  );

  const maleTitle = heroMannequin.title?.trim() || 'Ligne Urbaine · Homme';
  const femaleTitle = femaleLook?.title?.trim() || 'Ligne Architecture · Femme';
  const currentOutfitTitle = activeIndex === 0 ? maleTitle : femaleTitle;

  const activeCallout = useMemo(() => {
    const currentCallouts = activeIndex === 0 ? maleCallouts : femaleCallouts;
    return currentCallouts.find((c) => c.key === effectiveCalloutKey) || null;
  }, [activeIndex, maleCallouts, femaleCallouts, effectiveCalloutKey]);

  // Safe placement inside the 3:4 frame — clears the bottom full-outfit button cleanly
  const getPopoverPlacementClass = (callout: MannequinCallout): string => {
    const horizontal =
      callout.side === 'left'
        ? 'left-3 right-3 sm:right-auto sm:left-3 sm:w-[244px]'
        : 'left-3 right-3 sm:left-auto sm:right-3 sm:w-[244px]';

    if (callout.labelY >= 54) {
      return `${onBuyFullOutfit && !compactPreview ? 'bottom-[58px]' : 'bottom-3'} ${horizontal}`;
    }
    if (callout.labelY < 36) {
      return `top-4 ${horizontal}`;
    }
    return `top-[34%] ${horizontal}`;
  };

  const handleCalloutTriggerClick = (e: React.MouseEvent, key: string) => {
    e.stopPropagation();
    clearHoverCloseTimer();
    setHoveredCalloutKey(null);
    setPinnedCalloutKey((prev) => (prev === key ? null : key));
  };

  const renderCalloutsLayer = (
    callouts: MannequinCallout[],
    isActive: boolean,
    uiOpacity: typeof maleUiOpacity
  ) => (
    <motion.div
      style={{ opacity: uiOpacity }}
      className={`absolute inset-0 z-20 ${
        isActive && !isDragging ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
    >
      {/* Architectural SVG Leader Lines connecting anchor dot to offset margin label */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {callouts.map((callout) => {
          const isFocused = effectiveCalloutKey === callout.key;
          return (
            <polyline
              key={callout.key}
              points={`${callout.anchorX},${callout.anchorY} ${callout.elbowX},${callout.labelY} ${callout.labelX},${callout.labelY}`}
              fill="none"
              stroke={isFocused ? '#14213D' : 'rgba(20, 33, 61, 0.65)'}
              strokeWidth={isFocused ? 1.5 : 1}
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>

      {/* Anchor Dots + Offset Indexation Labels */}
      {callouts.map((callout) => {
        const isFocused = effectiveCalloutKey === callout.key;
        return (
          <React.Fragment key={callout.key}>
            <button
              type="button"
              data-callout-trigger="true"
              style={{ top: `${callout.anchorY}%`, left: `${callout.anchorX}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                dragStateRef.current.hasMoved = false;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                clearHoverCloseTimer();
                if (!pinnedCalloutKey) setHoveredCalloutKey(callout.key);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                scheduleHoverClose();
              }}
              onClick={(e) => handleCalloutTriggerClick(e, callout.key)}
              aria-label={`Afficher ${callout.role} : ${callout.product.name}`}
              aria-expanded={isFocused}
              className="ios-no-scale absolute -translate-x-1/2 -translate-y-1/2 z-30 p-3 group cursor-pointer"
            >
              <span
                className={`block w-3 h-3 rounded-full border-[1.5px] shadow-sm lign-transition ${
                  isFocused
                    ? 'bg-[#14213D] border-white ring-4 ring-[#14213D]/25 scale-115'
                    : 'bg-white/95 border-[#14213D] group-hover:bg-[#14213D] group-hover:border-white group-hover:scale-115'
                }`}
              />
            </button>

            <button
              type="button"
              data-callout-trigger="true"
              style={{ top: `${callout.labelY}%`, left: `${callout.labelX}%` }}
              onPointerDown={(e) => {
                e.stopPropagation();
                dragStateRef.current.hasMoved = false;
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                clearHoverCloseTimer();
                if (!pinnedCalloutKey) setHoveredCalloutKey(callout.key);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                scheduleHoverClose();
              }}
              onClick={(e) => handleCalloutTriggerClick(e, callout.key)}
              aria-expanded={isFocused}
              className={`ios-no-scale absolute -translate-x-1/2 -translate-y-1/2 z-30 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border font-mono-tabular font-semibold tracking-tight shadow-[0_4px_14px_rgba(20,33,61,0.12)] lign-transition whitespace-nowrap cursor-pointer ${
                compactPreview ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
              } ${
                isFocused
                  ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                  : 'bg-[#F7F2EA]/95 text-[#14213D] border-white/85 hover:bg-[#14213D] hover:text-[#F5F1E8] hover:border-[#14213D]'
              }`}
            >
              <span className="opacity-65">{callout.index}</span>
              <span>{callout.role}</span>
            </button>
          </React.Fragment>
        );
      })}
    </motion.div>
  );

  return (
    <div className="w-full">
      {/* Editorial Header Above the Portrait Frame — 100% Clear of the Mannequin's Head */}
      <div className="w-full flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-2.5 px-1 min-h-[20px]">
        {sectionHeading && (
          <h2 className="text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.14em] text-[#14213D]/65 shrink-0">
            {sectionHeading}
          </h2>
        )}
        <div className={`min-w-0 flex-1 flex ${sectionHeading ? 'justify-end' : 'justify-start'}`}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={`${activeIndex}-${currentOutfitTitle}`}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs sm:text-[13.5px] font-extrabold tracking-tight text-[#14213D] truncate"
              title={currentOutfitTitle}
            >
              {currentOutfitTitle}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onWheel={handleWheel}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') {
            scheduleHoverClose();
          }
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            closeAllCallouts();
          }
        }}
        className={`relative ${
          onBuyFullOutfit && !compactPreview ? 'aspect-[3/4.3]' : 'aspect-[3/4]'
        } w-full rounded-[28px] border border-white/65 bg-[#DDE1E6] shadow-[0_20px_50px_-14px_rgba(20,33,61,0.16),0_2px_6px_rgba(20,33,61,0.05)] select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* CLIPPED GPU-ACCELERATED CYCLORAMA VIEWPORT — SILKY 60/120FPS GLIDE */}
        <div className="relative w-full h-full rounded-[27px] overflow-hidden bg-gradient-to-b from-[#DFE3E8] via-[#DDE1E6] to-[#D7DCE1]">
          {/* 01 · MANNEQUIN HOMME (LEFT CYCLORAMA POSITION) */}
          <motion.div
            style={{
              x: maleX,
              scale: maleScale,
              opacity: maleOpacity,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className={`absolute inset-0 w-full h-full will-change-transform ${
              activeIndex === 0 ? 'z-20 pointer-events-auto' : 'z-10 pointer-events-none'
            }`}
            onClick={() => {
              if (!dragStateRef.current.hasMoved) closeAllCallouts();
            }}
          >
            {/* Portrait Photo + Callouts Area (leaves bottom 48px clear so shoes are 100% visible above the outfit button) */}
            <div
              className={`absolute inset-x-0 top-0 ${
                onBuyFullOutfit && !compactPreview ? 'bottom-[48px]' : 'bottom-0'
              }`}
            >
              {!imgErrors.male ? (
                <img
                  src={heroMannequin.image || HERO_IMAGE}
                  alt="Mannequin Homme LIGN — Surchemise coton lourd, pantalon tailleur double pli, montre chronographe acier et derby cuir grainé"
                  draggable={false}
                  loading="eager"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((prev) => ({ ...prev, male: true }))}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#3A4966]">
                  <LignWordmark size="lg" />
                  <p className="text-xs font-mono-tabular mt-4">STUDIO ABIDJAN</p>
                </div>
              )}

              {/* Seamless studio floor fade into the #DDE1E6 bottom strip */}
              {onBuyFullOutfit && !compactPreview && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#DDE1E6] to-transparent"
                />
              )}

              {renderCalloutsLayer(maleCallouts, activeIndex === 0, maleUiOpacity)}
            </div>

            {/* Compact Streetwear Full-Outfit Button — Mannequin Homme (sits neatly below shoes) */}
            {onBuyFullOutfit && !compactPreview && maleOutfitProducts.length > 0 && (
              <motion.div
                style={{ opacity: maleUiOpacity }}
                className={`absolute bottom-2 inset-x-3 z-30 flex justify-center ${
                  activeIndex === 0 && !isDragging ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragStateRef.current.hasMoved = false;
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllCallouts();
                    onBuyFullOutfit(maleOutfitProducts, maleTitle);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[34px] px-4 py-1.5 rounded-full bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] border border-white/15 shadow-[0_6px_16px_-4px_rgba(13,23,43,0.35)] text-[11px] sm:text-xs font-semibold lign-transition cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  <span>Ce Outfit est à</span>
                  <span className="font-mono-tabular font-bold text-[#EFE8DC]">
                    {formatFCFA(maleOutfitTotal)}
                  </span>
                </button>
              </motion.div>
            )}
          </motion.div>

          {/* 02 · MANNEQUIN FEMME MÉTISSE (RIGHT CYCLORAMA POSITION) */}
          <motion.div
            style={{
              x: femaleX,
              scale: femaleScale,
              opacity: femaleOpacity,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
            className={`absolute inset-0 w-full h-full will-change-transform ${
              activeIndex === 1 ? 'z-20 pointer-events-auto' : 'z-10 pointer-events-none'
            }`}
            onClick={() => {
              if (!dragStateRef.current.hasMoved) closeAllCallouts();
            }}
          >
            {/* Portrait Photo + Callouts Area (leaves bottom 48px clear so shoes are 100% visible above the outfit button) */}
            <div
              className={`absolute inset-x-0 top-0 ${
                onBuyFullOutfit && !compactPreview ? 'bottom-[48px]' : 'bottom-0'
              }`}
            >
              {!imgErrors.female ? (
                <img
                  src={femaleLook?.image || HERO_FEMALE_IMAGE}
                  alt="Mannequin Femme LIGN — Look complet studio Abidjan"
                  draggable={false}
                  loading="eager"
                  decoding="sync"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((prev) => ({ ...prev, female: true }))}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#3A4966]">
                  <LignWordmark size="lg" />
                  <p className="text-xs font-mono-tabular mt-4">STUDIO ABIDJAN</p>
                </div>
              )}

              {/* Seamless studio floor fade into the #DDE1E6 bottom strip */}
              {onBuyFullOutfit && !compactPreview && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#DDE1E6] to-transparent"
                />
              )}

              {renderCalloutsLayer(femaleCallouts, activeIndex === 1, femaleUiOpacity)}
            </div>

            {/* Compact Streetwear Full-Outfit Button — Mannequin Femme (sits neatly below shoes) */}
            {onBuyFullOutfit && !compactPreview && femaleOutfitProducts.length > 0 && (
              <motion.div
                style={{ opacity: femaleUiOpacity }}
                className={`absolute bottom-2 inset-x-3 z-30 flex justify-center ${
                  activeIndex === 1 && !isDragging ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragStateRef.current.hasMoved = false;
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllCallouts();
                    onBuyFullOutfit(femaleOutfitProducts, femaleTitle);
                  }}
                  className="inline-flex items-center justify-center gap-2 min-h-[34px] px-4 py-1.5 rounded-full bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] border border-white/15 shadow-[0_6px_16px_-4px_rgba(13,23,43,0.35)] text-[11px] sm:text-xs font-semibold lign-transition cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
                  <span>Ce Outfit est à</span>
                  <span className="font-mono-tabular font-bold text-[#EFE8DC]">
                    {formatFCFA(femaleOutfitTotal)}
                  </span>
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* FLOATING HOVER / CLICK ARTICLE INFO CARD — 100% VISIBLE & INTERACTIVE */}
        <AnimatePresence>
          {activeCallout && !isDragging && (
            <motion.div
              key={activeCallout.key}
              data-callout-card="true"
              initial={{ opacity: 0, y: 6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'mouse') return;
                clearHoverCloseTimer();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'mouse') return;
                scheduleHoverClose();
              }}
              onClick={(e) => e.stopPropagation()}
              className={`absolute z-40 pointer-events-auto ios-glass-popover rounded-[20px] p-3.5 text-[#14213D] ${getPopoverPlacementClass(
                activeCallout
              )}`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#14213D]/10">
                <span className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966] truncate">
                  {activeCallout.index} · {activeCallout.role} · #{activeCallout.product.sku}
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllCallouts();
                  }}
                  aria-label="Fermer l’aperçu"
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] shrink-0 lign-transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>

              <div className="flex items-center gap-3 py-2.5">
                <img
                  src={activeCallout.product.image}
                  alt={activeCallout.product.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-14 object-cover papier-mache-card rounded-[12px] border border-[#14213D]/10 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#14213D] leading-snug line-clamp-2">
                    {activeCallout.product.name}
                  </p>
                  <p className="font-mono-tabular text-xs font-bold text-[#15803D] mt-1">
                    {formatFCFA(activeCallout.product.priceFcfa)} NET
                  </p>
                  <p className="text-[10px] font-medium text-[#15803D] mt-0.5">
                    {activeCallout.product.eligibleTryOn3070
                      ? 'Essai 30/70 · Livraison offerte'
                      : 'Livraison offerte · Grand Abidjan'}
                  </p>
                </div>
              </div>

              {onSelectProduct && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    const chosen = activeCallout.product;
                    closeAllCallouts();
                    onSelectProduct(chosen);
                  }}
                  className="w-full py-2.5 px-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-[11px] font-semibold rounded-[12px] shadow-sm inline-flex items-center justify-center gap-1.5 lign-transition cursor-pointer"
                >
                  <span>Voir la pièce</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
