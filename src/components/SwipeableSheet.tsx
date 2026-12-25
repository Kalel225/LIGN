import React, { useEffect, useRef, useState } from 'react';

interface SwipeableSheetProps {
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
  /** Minimum vertical pull distance (px) required to dismiss */
  dismissDistance?: number;
  /** Optional click handler (defaults to stopping propagation) */
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

/**
 * Wraps any modal/sheet panel so users can smoothly close it by swiping/dragging
 * downward (via touch or mouse), in addition to the close button and backdrop click.
 * Respects internal scrolling: dragging down only engages when pulling from a
 * `[data-swipe-handle="true"]` area (grabber/header) OR when the scrollable
 * container under the pointer is already at `scrollTop <= 2`.
 */
export const SwipeableSheet: React.FC<SwipeableSheetProps> = ({
  onClose,
  className = '',
  children,
  dismissDistance = 88,
  onClick,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const stateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    locked: boolean;
    fromHandle: boolean;
    scrollEl: HTMLElement | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    locked: false,
    fromHandle: false,
    scrollEl: null,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const findScrollableParent = (node: HTMLElement | null): HTMLElement | null => {
    let cur = node;
    const root = sheetRef.current;
    while (cur && cur !== root) {
      const style = window.getComputedStyle(cur);
      const overflowY = style.overflowY;
      if (
        (overflowY === 'auto' || overflowY === 'scroll') &&
        cur.scrollHeight > cur.clientHeight + 2
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    if (root && root.scrollHeight > root.clientHeight + 2) {
      return root;
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Never hijack form controls or explicitly excluded interactive widgets
    if (target.closest('input, textarea, select, [data-no-swipe-close="true"]')) {
      return;
    }

    const fromHandle = Boolean(target.closest('[data-swipe-handle="true"]'));
    // Always let buttons and links behave natively without drag interference
    if (target.closest('button, a')) {
      return;
    }

    const scrollEl = fromHandle ? null : findScrollableParent(target);
    if (!fromHandle && scrollEl && scrollEl.scrollTop > 2) {
      return;
    }

    stateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      locked: false,
      fromHandle,
      scrollEl,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.active || s.pointerId !== e.pointerId) return;

    const dx = e.clientX - s.startX;
    const dy = e.clientY - s.startY;

    if (!s.locked) {
      // Wait for small intentional movement
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;

      // Cancel if moving horizontally or upward (normal scroll)
      if (dy <= 0 || Math.abs(dx) > dy * 1.15) {
        s.active = false;
        s.pointerId = null;
        return;
      }

      // If started inside scrollable content and user scrolled away from top, abort
      if (!s.fromHandle && s.scrollEl && s.scrollEl.scrollTop > 2) {
        s.active = false;
        s.pointerId = null;
        return;
      }

      s.locked = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors
      }
    }

    const nextY = Math.max(0, dy);
    setDragY(nextY);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = stateRef.current;
    if (!s.active || s.pointerId !== e.pointerId) return;

    const dy = Math.max(0, e.clientY - s.startY);
    const elapsed = Math.max(1, Date.now() - s.startTime);
    const velocity = dy / elapsed; // px per ms
    const wasLocked = s.locked;

    s.active = false;
    s.pointerId = null;
    s.locked = false;

    if (!wasLocked) return;

    setIsDragging(false);

    if (dy >= dismissDistance || (velocity >= 0.55 && dy >= 36)) {
      setIsDismissing(true);
      setDragY(window.innerHeight * 0.65);
      window.setTimeout(() => {
        onClose();
      }, 170);
    } else {
      setDragY(0);
    }
  };

  const progress = Math.min(1, dragY / 360);

  return (
    <div
      ref={sheetRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(e);
      }}
      style={
        dragY > 0 || isDismissing
          ? {
              transform: `translate3d(0, ${dragY}px, 0)`,
              opacity: isDismissing ? 0 : Math.max(0.55, 1 - progress * 0.45),
              transition: isDragging
                ? 'none'
                : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease-out',
              animation: 'none',
            }
          : undefined
      }
      className={`${className} will-change-transform`}
    >
      {children}
    </div>
  );
};
