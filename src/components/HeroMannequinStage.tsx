import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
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
  onSelectProduct?: (product: Product) => void;
  controlledIndex?: 0 | 1;
  onIndexChange?: (idx: 0 | 1) => void;
  autoPan?: boolean;
  compactPreview?: boolean;
}

export const HeroMannequinStage: React.FC<HeroMannequinStageProps> = ({
  products,
  heroMannequin,
  onSelectProduct,
  controlledIndex,
  onIndexChange,
  compactPreview = false,
}) => {
  const [internalIndex, setInternalIndex] = useState<0 | 1>(0);
  const activeIndex: 0 | 1 = controlledIndex !== undefined ? controlledIndex : internalIndex;

  const [activeCalloutKey, setActiveCalloutKey] = useState<string | null>(null);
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

  // Continuous 0 (For Him, default) -> 1 (For Her, camera turned right)
  const cameraProgress = useMotionValue<number>(activeIndex);
  // Subtle GPU translate3d studio depth parallax
  const parallaxX = useMotionValue<number>(0);
  const parallaxY = useMotionValue<number>(0);
  const bgParallaxX = useTransform(parallaxX, (v) => v * -0.5);
  const bgParallaxY = useTransform(parallaxY, (v) => v * -0.5);

  // Sync cameraProgress smoothly whenever activeIndex changes (click or controlled prop)
  useEffect(() => {
    if (dragStateRef.current.active) return;
    const controls = animate(cameraProgress, activeIndex, {
      duration: 0.98,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [activeIndex, cameraProgress]);

  const commitIndex = (next: 0 | 1) => {
    setActiveCalloutKey(null);
    if (controlledIndex === undefined) {
      setInternalIndex(next);
    }
    onIndexChange?.(next);
    animate(cameraProgress, next, {
      duration: 0.96,
      ease: [0.22, 1, 0.36, 1],
    });
  };

  // True 3D camera yaw/pan + overlapping crossfade (blur/fade fondu enchaîné)
  const maleX = useTransform(cameraProgress, [0, 0.5, 1], ['0%', '-30%', '-58%']);
  const maleRotateY = useTransform(cameraProgress, [0, 0.5, 1], [0, -14, -26]);
  const maleScale = useTransform(cameraProgress, [0, 0.5, 1], [1, 0.965, 0.93]);
  const maleOpacity = useTransform(cameraProgress, [0, 0.18, 0.5, 0.84, 1], [1, 0.94, 0.52, 0.12, 0]);
  const maleFilter = useTransform(
    cameraProgress,
    [0, 0.14, 0.5, 0.85, 1],
    [
      'blur(0px) brightness(1)',
      'blur(1.5px) brightness(0.99)',
      'blur(7px) brightness(0.96)',
      'blur(11px) brightness(0.92)',
      'blur(14px) brightness(0.9)',
    ]
  );
  const maleOverlayOpacity = useTransform(cameraProgress, [0, 0.45, 1], [0, 0.12, 0.24]);

  const femaleX = useTransform(cameraProgress, [0, 0.5, 1], ['58%', '30%', '0%']);
  const femaleRotateY = useTransform(cameraProgress, [0, 0.5, 1], [26, 14, 0]);
  const femaleScale = useTransform(cameraProgress, [0, 0.5, 1], [0.93, 0.965, 1]);
  const femaleOpacity = useTransform(cameraProgress, [0, 0.16, 0.5, 0.82, 1], [0, 0.12, 0.52, 0.94, 1]);
  const femaleFilter = useTransform(
    cameraProgress,
    [0, 0.15, 0.5, 0.86, 1],
    [
      'blur(14px) brightness(0.9)',
      'blur(11px) brightness(0.92)',
      'blur(7px) brightness(0.96)',
      'blur(1.5px) brightness(0.99)',
      'blur(0px) brightness(1)',
    ]
  );
  const femaleOverlayOpacity = useTransform(cameraProgress, [0, 0.55, 1], [0.24, 0.12, 0]);

  // Optical studio light sweep moving opposite to camera yaw during the pan
  const lightSweepX = useTransform(cameraProgress, [0, 1], ['18%', '-18%']);
  const seamFeatherOpacity = useTransform(cameraProgress, [0, 0.2, 0.5, 0.8, 1], [0, 0.75, 0.95, 0.75, 0]);

  // Callout labels gently vanish while turning camera, crisp when locked on subject
  const maleUiOpacity = useTransform(cameraProgress, [0, 0.16], [1, 0]);
  const femaleUiOpacity = useTransform(cameraProgress, [0.84, 1], [0, 1]);

  // Live indicator dot along the <--------> slide track (For Her on left = 0%, For Him on right = 100%)
  const slideCuePercent = useTransform(cameraProgress, [0, 1], ['84%', '16%']);

  const clearHoverCloseTimer = () => {
    if (hoverCloseTimer.current !== null) {
      window.clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };

  const scheduleHoverClose = () => {
    clearHoverCloseTimer();
    hoverCloseTimer.current = window.setTimeout(() => {
      setActiveCalloutKey(null);
    }, 190);
  };

  useEffect(() => {
    return () => clearHoverCloseTimer();
  }, []);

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
    // Subtle GPU depth parallax on desktop hover (never interferes with horizontal camera drag)
    if (e.pointerType === 'mouse' && stageRef.current && !dragStateRef.current.active) {
      const rect = stageRef.current.getBoundingClientRect();
      const normX = (e.clientX - rect.left) / rect.width - 0.5;
      const normY = (e.clientY - rect.top) / rect.height - 0.5;
      parallaxX.set(normX * 10);
      parallaxY.set(normY * 8);
    }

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
      setIsDragging(true);
      setActiveCalloutKey(null);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture error
      }
    }

    const width = stageRef.current?.clientWidth || 380;
    // Swiping left (dx < 0) pans camera right toward Her (0 -> 1); swiping right pans back to Him (1 -> 0)
    const nextProgress = Math.min(1, Math.max(0, drag.startProgress - dx / (width * 0.72)));
    cameraProgress.set(nextProgress);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const current = cameraProgress.get();
    drag.active = false;
    drag.pointerId = null;

    if (drag.hasMoved) {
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
    push(heroMannequin.topProductId, '01', 'Haut', 'left', 43, 33, 28, 17, 27);
    push(heroMannequin.watchProductId, '02', 'Montre', 'right', 64.5, 52.5, 74, 84, 46);
    push(heroMannequin.bottomProductId, '03', 'Bas', 'left', 43, 68, 28, 17, 65);
    push(heroMannequin.shoeProductId, '04', 'Chaussures', 'right', 58, 91.5, 71, 82, 86);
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
    push(femaleLook.topProductId, '01', 'Haut', 'right', 59, 31, 72, 84, 26);
    push(femaleLook.accessoryProductId, '02', 'Sac', 'left', 38, 63, 27, 16, 56);
    push(femaleLook.bottomProductId, '03', 'Bas', 'right', 60, 64, 73, 84, 63);
    push(femaleLook.shoeProductId, '04', 'Chaussures', 'left', 49, 90.5, 32, 19, 86);
    return list;
  }, [products, femaleLook]);

  const activeCallout = useMemo(() => {
    const currentCallouts = activeIndex === 0 ? maleCallouts : femaleCallouts;
    return currentCallouts.find((c) => c.key === activeCalloutKey) || null;
  }, [activeIndex, maleCallouts, femaleCallouts, activeCalloutKey]);

  // Safe placement inside the 3:4 frame — bottom items anchor to bottom edge so 100% of card is always visible
  const getPopoverPlacementClass = (callout: MannequinCallout): string => {
    const horizontal =
      callout.side === 'left'
        ? 'left-3 right-3 sm:right-auto sm:left-3 sm:w-[244px]'
        : 'left-3 right-3 sm:left-auto sm:right-3 sm:w-[244px]';

    if (callout.labelY >= 54) {
      return `bottom-3 ${horizontal}`;
    }
    if (callout.labelY < 36) {
      return `top-11 ${horizontal}`;
    }
    return `top-[34%] ${horizontal}`;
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
          const isFocused = activeCalloutKey === callout.key;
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
        const isFocused = activeCalloutKey === callout.key;
        return (
          <React.Fragment key={callout.key}>
            <button
              type="button"
              style={{ top: `${callout.anchorY}%`, left: `${callout.anchorX}%` }}
              onMouseEnter={() => {
                clearHoverCloseTimer();
                setActiveCalloutKey(callout.key);
              }}
              onMouseLeave={scheduleHoverClose}
              onClick={(e) => {
                e.stopPropagation();
                clearHoverCloseTimer();
                setActiveCalloutKey((prev) => (prev === callout.key ? null : callout.key));
              }}
              aria-label={`Afficher ${callout.role} : ${callout.product.name}`}
              className="ios-no-scale absolute -translate-x-1/2 -translate-y-1/2 z-20 p-2.5 group cursor-pointer"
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
              style={{ top: `${callout.labelY}%`, left: `${callout.labelX}%` }}
              onMouseEnter={() => {
                clearHoverCloseTimer();
                setActiveCalloutKey(callout.key);
              }}
              onMouseLeave={scheduleHoverClose}
              onClick={(e) => {
                e.stopPropagation();
                clearHoverCloseTimer();
                setActiveCalloutKey((prev) => (prev === callout.key ? null : callout.key));
              }}
              aria-expanded={isFocused}
              className={`ios-no-scale absolute -translate-x-1/2 -translate-y-1/2 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border backdrop-blur-md font-mono-tabular font-semibold tracking-tight shadow-[0_4px_14px_rgba(20,33,61,0.12)] lign-transition whitespace-nowrap cursor-pointer ${
                compactPreview ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
              } ${
                isFocused
                  ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D]'
                  : 'bg-[#F7F2EA]/88 text-[#14213D] border-white/75 hover:bg-[#14213D] hover:text-[#F5F1E8] hover:border-[#14213D]'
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
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onWheel={handleWheel}
      onMouseLeave={() => {
        scheduleHoverClose();
        animate(parallaxX, 0, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
        animate(parallaxY, 0, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setActiveCalloutKey(null);
        }
      }}
      className={`relative aspect-[3/4] w-full rounded-[28px] border border-white/60 bg-[#E3E5E7] shadow-[0_20px_50px_-14px_rgba(20,33,61,0.18),0_2px_6px_rgba(20,33,61,0.06)] select-none touch-pan-y ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* CLIPPED 3D CAMERA PAN VIEWPORT */}
      <div
        className="relative w-full h-full rounded-[27px] overflow-hidden"
        style={{ perspective: '1150px', perspectiveOrigin: '50% 48%' }}
      >
        {/* Continuous Shared Studio Cyclorama Ambient Backdrop with subtle GPU parallax */}
        <motion.div
          aria-hidden="true"
          style={{ x: lightSweepX, translateX: bgParallaxX, translateY: bgParallaxY }}
          className="absolute inset-y-0 -inset-x-1/4 pointer-events-none bg-[radial-gradient(ellipse_at_50%_38%,rgba(255,255,255,0.45)_0%,rgba(227,229,231,0.1)_58%,rgba(20,33,61,0.06)_100%)]"
        />

        {/* 01 · MANNEQUIN HOMME (DEFAULT CENTER CAMERA TARGET) */}
        <motion.div
          style={{
            x: maleX,
            rotateY: maleRotateY,
            scale: maleScale,
            opacity: maleOpacity,
            transformOrigin: 'center center',
            transformStyle: 'preserve-3d',
          }}
          className="absolute inset-0 w-full h-full will-change-[transform,opacity]"
          onClick={() => {
            if (!dragStateRef.current.hasMoved) setActiveCalloutKey(null);
          }}
        >
          {!imgErrors.male ? (
            <motion.img
              src={heroMannequin.image || HERO_IMAGE}
              alt="Mannequin Homme LIGN — Surchemise coton lourd, pantalon tailleur double pli, montre chronographe acier et derby cuir grainé"
              draggable={false}
              referrerPolicy="no-referrer"
              style={{ filter: maleFilter }}
              onError={() => setImgErrors((prev) => ({ ...prev, male: true }))}
              className={`w-full h-full object-cover object-center will-change-[filter] ${
                activeIndex === 0 && !isDragging ? 'lign-mannequin-poise' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#3A4966]">
              <LignWordmark size="lg" />
              <p className="text-xs font-mono-tabular mt-4">STUDIO ABIDJAN</p>
            </div>
          )}

          {/* Optical depth shadow when camera pans right away from Him */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: maleOverlayOpacity }}
            className="absolute inset-0 pointer-events-none bg-gradient-to-l from-[#14213D]/30 via-transparent to-transparent"
          />

          {/* Seamless cyclorama edge feather during turn */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: seamFeatherOpacity }}
            className="absolute inset-y-0 right-0 w-16 pointer-events-none bg-gradient-to-l from-[#E3E5E7] to-transparent"
          />

          {renderCalloutsLayer(maleCallouts, activeIndex === 0, maleUiOpacity)}
        </motion.div>

        {/* 02 · MANNEQUIN FEMME MÉTISSE (STANDING TO THE RIGHT — REVEALED AS CAMERA TURNS RIGHT) */}
        <motion.div
          style={{
            x: femaleX,
            rotateY: femaleRotateY,
            scale: femaleScale,
            opacity: femaleOpacity,
            transformOrigin: 'center center',
            transformStyle: 'preserve-3d',
          }}
          className="absolute inset-0 w-full h-full will-change-[transform,opacity]"
          onClick={() => {
            if (!dragStateRef.current.hasMoved) setActiveCalloutKey(null);
          }}
        >
          {!imgErrors.female ? (
            <motion.img
              src={femaleLook?.image || HERO_FEMALE_IMAGE}
              alt="Mannequin Femme LIGN — Blazer cropped structuré écru, jupe midi tailleur plissée, mini sac architecture cuir mat et escarpins slingback"
              draggable={false}
              referrerPolicy="no-referrer"
              style={{ filter: femaleFilter }}
              onError={() => setImgErrors((prev) => ({ ...prev, female: true }))}
              className={`w-full h-full object-cover object-center will-change-[filter] ${
                activeIndex === 1 && !isDragging ? 'lign-mannequin-poise' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#3A4966]">
              <LignWordmark size="lg" />
              <p className="text-xs font-mono-tabular mt-4">STUDIO ABIDJAN</p>
            </div>
          )}

          {/* Optical depth shadow before camera locks onto Her */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: femaleOverlayOpacity }}
            className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#14213D]/30 via-transparent to-transparent"
          />

          {/* Seamless cyclorama edge feather during turn */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: seamFeatherOpacity }}
            className="absolute inset-y-0 left-0 w-16 pointer-events-none bg-gradient-to-r from-[#E3E5E7] to-transparent"
          />

          {renderCalloutsLayer(femaleCallouts, activeIndex === 1, femaleUiOpacity)}
        </motion.div>

        {/* TOP-RIGHT EDITORIAL SLIDE INVITATION (NO BUTTONS — CLEAN TEXT ONLY) */}
        <div
          className="absolute top-3 right-3.5 z-20 inline-flex items-center gap-2 text-[#14213D] pointer-events-auto"
          aria-label="Glisser pour tourner la caméra entre For Him et For Her"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              commitIndex(1);
            }}
            className={`font-mono-tabular text-[10px] sm:text-[11px] tracking-wide whitespace-nowrap lign-transition cursor-pointer ${
              activeIndex === 1
                ? 'font-bold text-[#14213D] underline underline-offset-4'
                : 'font-medium text-[#14213D]/60 hover:text-[#14213D]'
            }`}
          >
            For Her
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              commitIndex(activeIndex === 0 ? 1 : 0);
            }}
            aria-label="Tourner la caméra entre For Her et For Him"
            className="relative inline-flex items-center px-1 py-1 text-[#14213D]/80 hover:text-[#14213D] cursor-pointer"
          >
            <span className="font-mono-tabular text-[10px] tracking-[-0.08em] leading-none select-none">
              &lt;--------&gt;
            </span>
            <motion.span
              aria-hidden="true"
              style={{ left: slideCuePercent }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#14213D] pointer-events-none"
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              commitIndex(0);
            }}
            className={`font-mono-tabular text-[10px] sm:text-[11px] tracking-wide whitespace-nowrap lign-transition cursor-pointer ${
              activeIndex === 0
                ? 'font-bold text-[#14213D] underline underline-offset-4'
                : 'font-medium text-[#14213D]/60 hover:text-[#14213D]'
            }`}
          >
            For Him
          </button>
        </div>
      </div>

      {/* FLOATING HOVER / CLICK ARTICLE INFO CARD — 100% VISIBLE FOR TOP, MID & BOTTOM ITEMS */}
      <AnimatePresence>
        {activeCallout && !isDragging && (
          <motion.div
            key={activeCallout.key}
            data-callout-card="true"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            onMouseEnter={clearHoverCloseTimer}
            onMouseLeave={scheduleHoverClose}
            onClick={(e) => e.stopPropagation()}
            className={`absolute z-30 ios-glass-popover rounded-[20px] p-3.5 text-[#14213D] ${getPopoverPlacementClass(
              activeCallout
            )}`}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#14213D]/10">
              <span className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966] truncate">
                {activeCallout.index} · {activeCallout.role} · #{activeCallout.product.sku}
              </span>
              <button
                type="button"
                onClick={() => setActiveCalloutKey(null)}
                aria-label="Fermer l’aperçu"
                className="w-6 h-6 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] shrink-0 lign-transition"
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
                onClick={() => {
                  const chosen = activeCallout.product;
                  setActiveCalloutKey(null);
                  onSelectProduct(chosen);
                }}
                className="w-full py-2.5 px-3 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-[11px] font-semibold rounded-[12px] shadow-sm inline-flex items-center justify-center gap-1.5 lign-transition"
              >
                <span>Voir la pièce</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
