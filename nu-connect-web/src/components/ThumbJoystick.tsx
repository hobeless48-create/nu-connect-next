import React, { useRef, useState } from 'react';
import type { Point2D } from '../types';

interface ThumbJoystickProps {
  vectorRef: React.MutableRefObject<Point2D>;
}

const MAX_RADIUS = 34;

export const ThumbJoystick: React.FC<ThumbJoystickProps> = React.memo(({ vectorRef }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<Point2D>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const updateFromClientPoint = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 2) {
      setKnobOffset({ x: 0, y: 0 });
      vectorRef.current = { x: 0, y: 0 };
      return;
    }

    const clampedDist = Math.min(MAX_RADIUS, dist);
    const nx = dx / dist;
    const ny = dy / dist;
    const ox = nx * clampedDist;
    const oy = ny * clampedDist;
    const strength = clampedDist / MAX_RADIUS;

    setKnobOffset({ x: ox, y: oy });
    vectorRef.current = { x: nx * strength, y: ny * strength };
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    vectorRef.current = { x: 0, y: 0 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active capture target
    }
    setIsDragging(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release failures
    }
    resetStick();
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="จอยสติ๊กบังคับทิศทาง 360 องศา"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={resetStick}
      style={{ touchAction: 'none' }}
      className={`pointer-events-auto relative flex h-24 w-24 shrink-0 select-none items-center justify-center rounded-full border-2 shadow-lg transition-colors sm:h-28 sm:w-28 ${
        isDragging
          ? 'border-orange-400 bg-white/95'
          : 'border-slate-200/90 bg-white/88'
      }`}
    >
      {/* Subtle 4-way guide ring */}
      <div className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-slate-300" />
      <span className="pointer-events-none absolute top-1.5 text-[9px] font-bold text-slate-400">
        ▲
      </span>
      <span className="pointer-events-none absolute bottom-1.5 text-[9px] font-bold text-slate-400">
        ▼
      </span>
      <span className="pointer-events-none absolute left-2 text-[9px] font-bold text-slate-400">
        ◀
      </span>
      <span className="pointer-events-none absolute right-2 text-[9px] font-bold text-slate-400">
        ▶
      </span>

      {/* Thumb Knob */}
      <div
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
        className={`pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-md ${
          isDragging
            ? 'border-orange-700 bg-orange-500 text-white'
            : 'border-orange-500 bg-orange-400 text-white'
        }`}
      >
        <span className="h-3 w-3 rounded-full bg-white/90" />
      </div>
    </div>
  );
});
