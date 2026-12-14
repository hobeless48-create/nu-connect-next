import React, { useEffect, useRef, useState } from 'react';
import type { AvatarConfig, Point2D, RigClipName } from '../types';
import {
  getCachedAvatarBundle,
  loadAvatarBundle,
  type LoadedAvatarBundle,
} from '../services/avatarLoader';
import {
  drawRiggedAvatar,
  getCachedAvatarRigBundle,
  loadAvatarRigBundle,
  type LoadedRigBundle,
} from '../services/avatarRig';

interface AvatarCanvasProps {
  config: AvatarConfig;
  size?: number;
  className?: string;
  showAnchorGuide?: boolean;
  animationClip?: RigClipName;
  animate?: boolean;
  showBones?: boolean;
  interactiveLook?: boolean;
  seed?: number;
  onCatalogLoaded?: (bundle: LoadedAvatarBundle) => void;
}

export const AvatarCanvas: React.FC<AvatarCanvasProps> = ({
  config,
  size = 240,
  className = '',
  showAnchorGuide = false,
  animationClip,
  animate = true,
  showBones = false,
  interactiveLook = false,
  seed = 0,
  onCatalogLoaded,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bundle, setBundle] = useState<LoadedAvatarBundle | null>(() => getCachedAvatarBundle());
  const [rigBundle, setRigBundle] = useState<LoadedRigBundle | null>(() => getCachedAvatarRigBundle());
  const [error, setError] = useState<string | null>(null);

  const targetLookRef = useRef<Point2D>({ x: 0, y: 0 });
  const currentLookRef = useRef<Point2D>({ x: 0, y: 0 });

  const effectiveClip: RigClipName =
    animationClip ?? (config.walkBounce ? 'walk' : 'idle');

  useEffect(() => {
    let active = true;
    if (!bundle) {
      loadAvatarBundle()
        .then((loaded) => {
          if (!active) return;
          setBundle(loaded);
          if (loaded.failedFiles.length > 0) {
            setError(`โหลดบางเลเยอร์ไม่สำเร็จ: ${loaded.failedFiles.join(', ')}`);
          }
          onCatalogLoaded?.(loaded);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดอวาตาร์ได้');
        });
    } else {
      onCatalogLoaded?.(bundle);
    }

    if (!rigBundle) {
      loadAvatarRigBundle().then((loadedRig) => {
        if (active) setRigBundle(loadedRig);
      });
    }

    return () => {
      active = false;
    };
  }, [bundle, rigBundle, onCatalogLoaded]);

  useEffect(() => {
    if (!bundle) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = bundle.catalog.canvas;
    const { x: ax, y: ay } = bundle.catalog.anchor;
    let rafId: number | null = null;
    const clipStartTs = performance.now();
    let prevTs = clipStartTs;

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - prevTs) / 1000));
      prevTs = now;

      if (interactiveLook) {
        const lerp = 1 - Math.exp(-10 * dt);
        currentLookRef.current.x += (targetLookRef.current.x - currentLookRef.current.x) * lerp;
        currentLookRef.current.y += (targetLookRef.current.y - currentLookRef.current.y) * lerp;
      } else {
        currentLookRef.current = { x: 0, y: 0 };
      }

      const elapsedSec = animate ? (now - clipStartTs) / 1000 : 0;

      ctx.clearRect(0, 0, width, height);
      drawRiggedAvatar(ctx, bundle, rigBundle, config, {
        clip: effectiveClip,
        timeSec: elapsedSec,
        seed,
        lookTarget: interactiveLook ? currentLookRef.current : undefined,
        showBones,
        loopOneShot: true,
      });

      if (showAnchorGuide) {
        ctx.save();
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(1, 1, width - 2, height - 2);
        ctx.beginPath();
        ctx.moveTo(ax, 0);
        ctx.lineTo(ax, height);
        ctx.moveTo(0, ay);
        ctx.lineTo(width, ay);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.strokeStyle = '#E86F1F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ax, ay, 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (animate) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw(performance.now());

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    animate,
    bundle,
    config,
    effectiveClip,
    interactiveLook,
    rigBundle,
    seed,
    showAnchorGuide,
    showBones,
  ]);

  const handlePointerLook = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactiveLook) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    targetLookRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const resetPointerLook = () => {
    targetLookRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      onPointerMove={handlePointerLook}
      onPointerDown={handlePointerLook}
      onPointerLeave={resetPointerLook}
      onPointerCancel={resetPointerLook}
      className={`relative inline-flex items-center justify-center overflow-hidden ${
        interactiveLook ? 'cursor-crosshair touch-none' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <canvas
        ref={canvasRef}
        width={bundle?.catalog.canvas.width ?? 512}
        height={bundle?.catalog.canvas.height ?? 512}
        className="h-full w-full object-contain"
        aria-label="อวาตาร์ Chibi NU CONNECT"
      />
      {!bundle && !error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-white/80 text-xs font-medium text-slate-600">
          <span className="mb-1.5 h-5 w-5 animate-spin rounded-full border-2 border-orange-200 border-t-orange-500" />
          กำลังโหลดอวาตาร์…
        </div>
      )}
      {error && (
        <div className="absolute inset-x-2 bottom-2 rounded-lg border border-red-200 bg-red-50/95 px-2 py-1 text-center text-[11px] font-medium text-red-700">
          {error}
        </div>
      )}
    </div>
  );
};
