import type {
  AvatarConfig,
  AvatarLayerSpec,
  Point2D,
  RigBoneName,
  RigBoneSpec,
  RigClipName,
  RigManifest,
} from '../types';
import {
  getSortedEnabledLayers,
  type LoadedAvatarBundle,
} from './avatarLoader';

const RIG_BASE = './assets/avatar/rig/';

export const DEFAULT_RIG_BONES: Record<RigBoneName, RigBoneSpec> = {
  root: { parent: null, x: 256, y: 448 },
  pelvis: { parent: 'root', x: 256, y: 374 },
  leg_l: { parent: 'pelvis', x: 234, y: 388 },
  leg_r: { parent: 'pelvis', x: 278, y: 388 },
  torso: { parent: 'pelvis', x: 256, y: 356 },
  arm_l: { parent: 'torso', x: 214, y: 312 },
  arm_r: { parent: 'torso', x: 298, y: 312 },
  head: { parent: 'torso', x: 256, y: 296 },
  hair_back: { parent: 'head', x: 256, y: 244 },
  hair_front: { parent: 'head', x: 256, y: 232 },
};

const BONE_ORDER: RigBoneName[] = [
  'root',
  'pelvis',
  'leg_l',
  'leg_r',
  'torso',
  'arm_l',
  'arm_r',
  'head',
  'hair_back',
  'hair_front',
];

export interface LoadedRigBundle {
  loaded: boolean;
  manifest: RigManifest | null;
  images: Map<string, HTMLImageElement>;
  blinkImages: Map<string, HTMLImageElement>;
}

export interface BoneLocalTransform {
  dx: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
}

export interface BoneWorldTransform {
  name: RigBoneName;
  restX: number;
  restY: number;
  wx: number;
  wy: number;
  rot: number;
  sx: number;
  sy: number;
}

export interface SolvedRigPose {
  bones: Record<RigBoneName, BoneWorldTransform>;
  isBlinking: boolean;
  blinkSquash: number;
  shadowScaleX: number;
  shadowScaleY: number;
  shadowAlpha: number;
}

export interface RigDrawOptions {
  clip?: RigClipName;
  timeSec?: number;
  seed?: number;
  lookTarget?: Point2D;
  showBones?: boolean;
  loopOneShot?: boolean;
  qualityScale?: number;
}

let cachedRigBundle: LoadedRigBundle | null = null;
let pendingRigPromise: Promise<LoadedRigBundle> | null = null;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const load = (useCors: boolean) => {
      const img = new Image();
      img.decoding = 'async';
      if (useCors) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => resolve(img);
      img.onerror = () => {
        if (useCors) {
          load(false);
        } else {
          reject(new Error(`Failed to load rig asset: ${url}`));
        }
      };
      img.src = url;
    };
    load(true);
  });
}

export function getCachedAvatarRigBundle(): LoadedRigBundle | null {
  return cachedRigBundle;
}

export async function loadAvatarRigBundle(): Promise<LoadedRigBundle> {
  if (cachedRigBundle) return cachedRigBundle;
  if (pendingRigPromise) return pendingRigPromise;

  pendingRigPromise = (async () => {
    const emptyBundle: LoadedRigBundle = {
      loaded: false,
      manifest: null,
      images: new Map(),
      blinkImages: new Map(),
    };

    try {
      const res = await fetch(`${RIG_BASE}rig-manifest.json`, { cache: 'no-cache' });
      if (!res.ok) {
        cachedRigBundle = emptyBundle;
        return emptyBundle;
      }

      const manifest = (await res.json()) as RigManifest;
      if (!manifest || !manifest.bones || !manifest.baseParts) {
        cachedRigBundle = emptyBundle;
        return emptyBundle;
      }

      const images = new Map<string, HTMLImageElement>();
      const blinkImages = new Map<string, HTMLImageElement>();
      const uniqueFiles = new Set<string>();

      Object.values(manifest.baseParts).forEach((f) => uniqueFiles.add(f));
      Object.values(manifest.outfitParts ?? {}).forEach((parts) => {
        Object.values(parts).forEach((f) => uniqueFiles.add(f));
      });

      const fileImageCache = new Map<string, HTMLImageElement>();
      await Promise.all(
        Array.from(uniqueFiles).map(async (file) => {
          try {
            const img = await loadImage(`${RIG_BASE}${file}`);
            fileImageCache.set(file, img);
          } catch {
            // Optional/missing part handled below
          }
        })
      );

      for (const [key, file] of Object.entries(manifest.baseParts)) {
        const img = fileImageCache.get(file);
        if (img) images.set(`base:${key}`, img);
      }

      for (const [outfitId, parts] of Object.entries(manifest.outfitParts ?? {})) {
        for (const [partName, file] of Object.entries(parts)) {
          const img = fileImageCache.get(file);
          if (img) images.set(`outfit:${outfitId}:${partName}`, img);
        }
      }

      await Promise.all(
        Object.entries(manifest.blinkFaces ?? {}).map(async ([faceId, file]) => {
          try {
            const img = await loadImage(`${RIG_BASE}${file}`);
            blinkImages.set(faceId, img);
          } catch {
            // Ignore missing optional blink image
          }
        })
      );

      const essentialOk = Object.keys(manifest.baseParts).every((part) =>
        images.has(`base:${part}`)
      );

      cachedRigBundle = {
        loaded: essentialOk,
        manifest,
        images,
        blinkImages,
      };
      return cachedRigBundle;
    } catch {
      cachedRigBundle = emptyBundle;
      return emptyBundle;
    }
  })();

  try {
    return await pendingRigPromise;
  } catch {
    pendingRigPromise = null;
    const fallback: LoadedRigBundle = {
      loaded: false,
      manifest: null,
      images: new Map(),
      blinkImages: new Map(),
    };
    cachedRigBundle = fallback;
    return fallback;
  }
}

function createZeroLocalPose(): Record<RigBoneName, BoneLocalTransform> {
  return {
    root: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    pelvis: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    leg_l: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    leg_r: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    torso: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    arm_l: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    arm_r: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    head: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    hair_back: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
    hair_front: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
  };
}

export function solveRigPose(
  bonesSpec: Record<RigBoneName, RigBoneSpec>,
  clip: RigClipName,
  timeSec: number,
  seed = 0,
  lookTarget?: Point2D,
  loopOneShot = true
): SolvedRigPose {
  const local = createZeroLocalPose();
  const t = timeSec;

  // Deterministic per-character blink period (2.8s - 5.0s)
  const blinkPeriod = 2.8 + ((Math.abs(Math.sin(seed * 12.9898)) * 43758.5453) % 1) * 2.2;
  const blinkPhase = (t + seed * 1.37) % blinkPeriod;
  const blinkWindow = 0.16;
  let isBlinking = false;
  let blinkSquash = 0;
  if (blinkPhase < blinkWindow) {
    const p = blinkPhase / blinkWindow;
    const curve = Math.sin(p * Math.PI);
    isBlinking = curve > 0.35;
    blinkSquash = curve;
  }

  let shadowScaleX = 1;
  let shadowScaleY = 1;
  let shadowAlpha = 1;

  if (clip === 'idle') {
    const breath = Math.sin((t + seed * 0.7) * 2.3);
    const sway = Math.sin((t + seed * 0.4) * 1.45);
    local.pelvis.dy = -breath * 1.2;
    local.torso.dy = -breath * 1.5;
    local.torso.sy = 1 + breath * 0.018;
    local.torso.sx = 1 - breath * 0.01;
    local.arm_l.rot = 0.04 + sway * 0.035;
    local.arm_r.rot = -0.04 - sway * 0.035;
    local.head.rot = sway * 0.024;
    local.head.dy = -breath * 0.8;
    local.hair_back.rot = -sway * 0.032;
    local.hair_front.rot = sway * 0.025;
  } else if (clip === 'walk') {
    const phase = t * Math.PI * 2.4;
    const stepSin = Math.sin(phase);
    const stepArc = Math.abs(stepSin);
    const leftLift = Math.max(0, Math.sin(phase));
    const rightLift = Math.max(0, -Math.sin(phase));

    local.pelvis.dy = -stepArc * 11;
    local.pelvis.rot = stepSin * 0.03;
    local.leg_l.rot = stepSin * 0.42;
    local.leg_l.dy = -leftLift * 7;
    local.leg_r.rot = -stepSin * 0.42;
    local.leg_r.dy = -rightLift * 7;

    local.torso.rot = stepSin * 0.045;
    local.torso.sy = 1 + (stepArc - 0.45) * 0.028;
    local.torso.sx = 1 - (stepArc - 0.45) * 0.02;

    // Arms swing opposite to legs
    local.arm_l.rot = -stepSin * 0.38;
    local.arm_r.rot = stepSin * 0.38;

    // Head counter-balances slightly
    local.head.rot = -stepSin * 0.025;
    local.head.dy = Math.sin(phase - 0.5) * 1.6;

    // Secondary physics lag on hair
    const hairLag = Math.sin(phase - 0.85);
    local.hair_back.rot = hairLag * 0.075;
    local.hair_back.dy = Math.abs(hairLag) * 3.5;
    local.hair_front.rot = hairLag * 0.045;

    shadowScaleX = 1 - stepArc * 0.14;
    shadowScaleY = 1 - stepArc * 0.12;
    shadowAlpha = 1 - stepArc * 0.18;
  } else if (clip === 'wave') {
    const dur = 1.8;
    const p = loopOneShot ? (t % dur) / dur : Math.min(1, t / dur);
    const env = Math.sin(Math.min(1, p) * Math.PI);
    const raiseWeight = p < 0.15 ? p / 0.15 : p > 0.85 ? (1 - p) / 0.15 : 1;
    const waveOsc = Math.sin(p * Math.PI * 6);
    const happyHop = Math.abs(Math.sin(p * Math.PI * 3));

    local.pelvis.dy = -happyHop * 5 * raiseWeight;
    local.torso.rot = -0.04 * raiseWeight;
    local.torso.sy = 1 + happyHop * 0.02 * raiseWeight;
    local.arm_l.rot = 0.12 * raiseWeight;
    local.arm_r.rot = -2.05 * raiseWeight + waveOsc * 0.28 * raiseWeight;
    local.head.rot = 0.13 * raiseWeight + waveOsc * 0.03 * raiseWeight;
    local.hair_back.rot = -waveOsc * 0.05 * raiseWeight;
    local.hair_front.rot = waveOsc * 0.035 * raiseWeight;
    shadowScaleX = 1 - env * 0.06;
  } else if (clip === 'jump') {
    const dur = 0.95;
    const p = loopOneShot ? (t % dur) / dur : Math.min(1, t / dur);

    if (p < 0.18) {
      // Crouch preparation
      const c = Math.sin((p / 0.18) * (Math.PI / 2));
      local.pelvis.dy = c * 10;
      local.torso.sy = 1 - c * 0.08;
      local.torso.sx = 1 + c * 0.07;
      local.leg_l.rot = c * 0.18;
      local.leg_r.rot = -c * 0.18;
      local.arm_l.rot = -c * 0.35;
      local.arm_r.rot = c * 0.35;
      shadowScaleX = 1 + c * 0.1;
    } else if (p < 0.78) {
      // Airborne arc
      const airP = (p - 0.18) / 0.6;
      const arc = Math.sin(airP * Math.PI);
      local.pelvis.dy = -arc * 46;
      local.torso.sy = 1 + arc * 0.05;
      local.torso.sx = 1 - arc * 0.04;
      local.arm_l.rot = 1.6 * arc;
      local.arm_r.rot = -1.6 * arc;
      local.leg_l.rot = -0.22 * arc;
      local.leg_r.rot = 0.22 * arc;
      local.hair_back.rot = arc * 0.09;
      local.hair_front.dy = arc * 3.5;
      shadowScaleX = 1 - arc * 0.32;
      shadowScaleY = 1 - arc * 0.28;
      shadowAlpha = 1 - arc * 0.35;
    } else {
      // Soft squash landing
      const l = Math.sin(((p - 0.78) / 0.22) * Math.PI);
      local.pelvis.dy = l * 9;
      local.torso.sy = 1 - l * 0.07;
      local.torso.sx = 1 + l * 0.06;
      local.arm_l.rot = l * 0.25;
      local.arm_r.rot = -l * 0.25;
      local.hair_back.dy = l * 4;
      shadowScaleX = 1 + l * 0.08;
    }
  }

  // Apply Live2D-style Look-At offset on head/torso/hair
  if (lookTarget) {
    const lx = Math.max(-1, Math.min(1, lookTarget.x));
    const ly = Math.max(-1, Math.min(1, lookTarget.y));
    local.torso.rot += lx * 0.035;
    local.head.rot += lx * 0.14;
    local.head.dx += lx * 5.5;
    local.head.dy += ly * 3.8;
    local.hair_front.dx += lx * 2.5;
    local.hair_front.dy += ly * 1.8;
    local.hair_back.dx -= lx * 3.2;
    local.hair_back.dy -= ly * 1.4;
  }

  // Forward Kinematics Hierarchy Solver
  const world = {} as Record<RigBoneName, BoneWorldTransform>;

  for (const name of BONE_ORDER) {
    const spec = bonesSpec[name];
    const loc = local[name];
    const parentName = spec.parent as RigBoneName | null;

    if (!parentName || !world[parentName]) {
      world[name] = {
        name,
        restX: spec.x,
        restY: spec.y,
        wx: spec.x + loc.dx,
        wy: spec.y + loc.dy,
        rot: loc.rot,
        sx: loc.sx,
        sy: loc.sy,
      };
    } else {
      const parent = world[parentName];
      const offX = spec.x - parent.restX + loc.dx;
      const offY = spec.y - parent.restY + loc.dy;
      const cos = Math.cos(parent.rot);
      const sin = Math.sin(parent.rot);
      const scaledX = offX * parent.sx;
      const scaledY = offY * parent.sy;

      world[name] = {
        name,
        restX: spec.x,
        restY: spec.y,
        wx: parent.wx + scaledX * cos - scaledY * sin,
        wy: parent.wy + scaledX * sin + scaledY * cos,
        rot: parent.rot + loc.rot,
        sx: parent.sx * loc.sx,
        sy: parent.sy * loc.sy,
      };
    }
  }

  return {
    bones: world,
    isBlinking,
    blinkSquash,
    shadowScaleX,
    shadowScaleY,
    shadowAlpha,
  };
}

interface TrimmedSprite {
  canvas: HTMLCanvasElement;
  ox: number;
  oy: number;
  srcW: number;
  srcH: number;
}

const trimmedSpriteCache = new Map<string, TrimmedSprite | null>();
let scratchCanvas: HTMLCanvasElement | null = null;
let canReadCanvasPixels = true;

function getScratchContext(width: number, height: number): CanvasRenderingContext2D | null {
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
  }
  if (scratchCanvas.width !== width || scratchCanvas.height !== height) {
    scratchCanvas.width = width;
    scratchCanvas.height = height;
  }
  const sCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (sCtx) {
    sCtx.clearRect(0, 0, width, height);
  }
  return sCtx;
}

function buildUntrimmedSprite(
  width: number,
  height: number,
  qualityScale: number,
  images: CanvasImageSource[]
): TrimmedSprite | null {
  const dstW = Math.max(1, Math.round(width * qualityScale));
  const dstH = Math.max(1, Math.round(height * qualityScale));
  const out = document.createElement('canvas');
  out.width = dstW;
  out.height = dstH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;
  for (const img of images) {
    outCtx.drawImage(img, 0, 0, dstW, dstH);
  }
  return { canvas: out, ox: 0, oy: 0, srcW: width, srcH: height };
}

function trimScratchToSprite(
  width: number,
  height: number,
  qualityScale: number,
  images: CanvasImageSource[]
): TrimmedSprite | null {
  if (!scratchCanvas) return buildUntrimmedSprite(width, height, qualityScale, images);
  const sCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return buildUntrimmedSprite(width, height, qualityScale, images);

  let data: Uint8ClampedArray;
  try {
    data = sCtx.getImageData(0, 0, width, height).data;
  } catch {
    // Sandboxed/non-CORS canvas taint fallback: drop tainted scratch & render full scaled sprite
    canReadCanvasPixels = false;
    scratchCanvas = null;
    return buildUntrimmedSprite(width, height, qualityScale, images);
  }
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      if (data[rowOffset + x * 4 + 3] > 2) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const pad = 2;
  const ox = Math.max(0, minX - pad);
  const oy = Math.max(0, minY - pad);
  const ex = Math.min(width, maxX + 1 + pad);
  const ey = Math.min(height, maxY + 1 + pad);
  const srcW = ex - ox;
  const srcH = ey - oy;

  const dstW = Math.max(1, Math.round(srcW * qualityScale));
  const dstH = Math.max(1, Math.round(srcH * qualityScale));
  const out = document.createElement('canvas');
  out.width = dstW;
  out.height = dstH;
  const outCtx = out.getContext('2d');
  if (!outCtx) return null;

  outCtx.drawImage(scratchCanvas, ox, oy, srcW, srcH, 0, 0, dstW, dstH);
  return { canvas: out, ox, oy, srcW, srcH };
}

function getOrBuildTrimmedSprite(
  cacheKey: string,
  width: number,
  height: number,
  qualityScale: number,
  images: CanvasImageSource[]
): TrimmedSprite | null {
  if (images.length === 0) return null;
  const cached = trimmedSpriteCache.get(cacheKey);
  if (cached !== undefined) return cached;

  if (!canReadCanvasPixels) {
    const fallback = buildUntrimmedSprite(width, height, qualityScale, images);
    trimmedSpriteCache.set(cacheKey, fallback);
    return fallback;
  }

  const sCtx = getScratchContext(width, height);
  if (!sCtx) return null;

  for (const img of images) {
    sCtx.drawImage(img, 0, 0, width, height);
  }

  const sprite = trimScratchToSprite(width, height, qualityScale, images);
  trimmedSpriteCache.set(cacheKey, sprite);
  return sprite;
}

function drawTrimmedAtBone(
  ctx: CanvasRenderingContext2D,
  sprite: TrimmedSprite,
  bone: BoneWorldTransform
): void {
  ctx.save();
  ctx.translate(bone.wx, bone.wy);
  ctx.rotate(bone.rot);
  ctx.scale(bone.sx, bone.sy);
  ctx.translate(-bone.restX, -bone.restY);
  ctx.drawImage(sprite.canvas, sprite.ox, sprite.oy, sprite.srcW, sprite.srcH);
  ctx.restore();
}

export function drawRigDebugBones(
  ctx: CanvasRenderingContext2D,
  bonesSpec: Record<RigBoneName, RigBoneSpec>,
  pose: SolvedRigPose,
  flipped: boolean,
  anchorX: number
): void {
  ctx.save();
  if (flipped) {
    ctx.translate(anchorX, 0);
    ctx.scale(-1, 1);
    ctx.translate(-anchorX, 0);
  }

  // Bone connection segments
  for (const name of BONE_ORDER) {
    const spec = bonesSpec[name];
    if (!spec.parent) continue;
    const child = pose.bones[name];
    const parent = pose.bones[spec.parent as RigBoneName];
    if (!child || !parent) continue;

    ctx.strokeStyle = 'rgba(14, 165, 233, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(parent.wx, parent.wy);
    ctx.lineTo(child.wx, child.wy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(parent.wx, parent.wy);
    ctx.lineTo(child.wx, child.wy);
    ctx.stroke();
  }

  // Gold pivot rings
  for (const name of BONE_ORDER) {
    const b = pose.bones[name];
    ctx.fillStyle = name === 'root' ? '#0D9488' : '#F59E0B';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(b.wx, b.wy, name === 'root' ? 5.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawLayeredFallbackRig(
  ctx: CanvasRenderingContext2D,
  avatarBundle: LoadedAvatarBundle,
  config: AvatarConfig,
  pose: SolvedRigPose,
  qualityScale: number,
  lookTarget?: Point2D
): void {
  const { width, height } = avatarBundle.catalog.canvas;
  const { x: ax, y: ay } = avatarBundle.catalog.anchor;
  const orderedLayers = getSortedEnabledLayers(avatarBundle.catalog, config.enabledLayerIds);
  const qKey = qualityScale.toFixed(2);

  const pelvis = pose.bones.pelvis;
  const torso = pose.bones.torso;
  const head = pose.bones.head;
  const hairBack = pose.bones.hair_back;
  const hairFront = pose.bones.hair_front;

  const lx = lookTarget ? Math.max(-1, Math.min(1, lookTarget.x)) : 0;
  const ly = lookTarget ? Math.max(-1, Math.min(1, lookTarget.y)) : 0;

  for (const layer of orderedLayers) {
    const img = avatarBundle.images.get(layer.id);
    if (!img) continue;
    const sprite = getOrBuildTrimmedSprite(
      `fb|${avatarBundle.images.size}|${layer.id}|${qKey}`,
      width,
      height,
      qualityScale,
      [img]
    );
    if (!sprite) continue;

    ctx.save();
    if (layer.category === 'shadow') {
      ctx.translate(ax, ay);
      if (config.flipped) ctx.scale(-1, 1);
      ctx.scale(pose.shadowScaleX, pose.shadowScaleY);
      ctx.globalAlpha *= pose.shadowAlpha;
      ctx.translate(-ax, -ay);
      ctx.drawImage(sprite.canvas, sprite.ox, sprite.oy, sprite.srcW, sprite.srcH);
    } else if (layer.category === 'hair_back') {
      if (config.flipped) {
        ctx.translate(ax, 0);
        ctx.scale(-1, 1);
        ctx.translate(-ax, 0);
      }
      drawTrimmedAtBone(ctx, sprite, hairBack);
    } else if (layer.category === 'hair_front') {
      if (config.flipped) {
        ctx.translate(ax, 0);
        ctx.scale(-1, 1);
        ctx.translate(-ax, 0);
      }
      drawTrimmedAtBone(ctx, sprite, hairFront);
    } else if (layer.category === 'accessory') {
      if (config.flipped) {
        ctx.translate(ax, 0);
        ctx.scale(-1, 1);
        ctx.translate(-ax, 0);
      }
      drawTrimmedAtBone(ctx, sprite, head);
    } else if (layer.category === 'face') {
      if (config.flipped) {
        ctx.translate(ax, 0);
        ctx.scale(-1, 1);
        ctx.translate(-ax, 0);
      }
      const blinkScaleY = 1 - pose.blinkSquash * 0.22;
      ctx.translate(head.wx + lx * 1.5, head.wy - 48 + ly * 1.2);
      ctx.rotate(head.rot);
      ctx.scale(head.sx, head.sy * blinkScaleY);
      ctx.translate(-head.restX, -(head.restY - 48));
      ctx.drawImage(sprite.canvas, sprite.ox, sprite.oy, sprite.srcW, sprite.srcH);
    } else {
      if (config.flipped) {
        ctx.translate(ax, 0);
        ctx.scale(-1, 1);
        ctx.translate(-ax, 0);
      }
      const combinedBone: BoneWorldTransform = {
        ...torso,
        wx: pelvis.wx + (torso.wx - pelvis.wx) * 0.65,
        wy: torso.wy,
      };
      drawTrimmedAtBone(ctx, sprite, combinedBone);
    }
    ctx.restore();
  }
}

/**
 * Renders the avatar using the 10-bone 2D Skeletal Rig when `rigBundle.loaded === true`,
 * or gracefully falls back to procedural skeletal motion on the layered v1/v2 sprites.
 * Uses tight bounding-box cropped & pre-composited bone sprites for 60 FPS Plaza fillrate.
 */
export function drawRiggedAvatar(
  ctx: CanvasRenderingContext2D,
  avatarBundle: LoadedAvatarBundle,
  rigBundle: LoadedRigBundle | null,
  config: AvatarConfig,
  options: RigDrawOptions = {}
): SolvedRigPose {
  const {
    clip = config.walkBounce ? 'walk' : 'idle',
    timeSec = performance.now() / 1000,
    seed = 0,
    lookTarget,
    showBones = false,
    loopOneShot = true,
    qualityScale: rawQualityScale = 1,
  } = options;

  const qualityScale = Math.max(0.25, Math.min(1, rawQualityScale));
  const qKey = qualityScale.toFixed(2);
  const { width, height } = avatarBundle.catalog.canvas;
  const { x: ax, y: ay } = avatarBundle.catalog.anchor;
  const bonesSpec = rigBundle?.loaded && rigBundle.manifest
    ? rigBundle.manifest.bones
    : DEFAULT_RIG_BONES;

  const pose = solveRigPose(bonesSpec, clip, timeSec, seed, lookTarget, loopOneShot);

  if (!rigBundle?.loaded || !rigBundle.manifest) {
    drawLayeredFallbackRig(ctx, avatarBundle, config, pose, qualityScale, lookTarget);
    if (showBones) {
      drawRigDebugBones(ctx, bonesSpec, pose, config.flipped, ax);
    }
    return pose;
  }

  const manifest = rigBundle.manifest;
  const orderedLayers = getSortedEnabledLayers(avatarBundle.catalog, config.enabledLayerIds);

  let shadowLayer: AvatarLayerSpec | undefined;
  let outfitLayer: AvatarLayerSpec | undefined;
  let faceLayer: AvatarLayerSpec | undefined;
  const hairBackLayers: AvatarLayerSpec[] = [];
  const hairFrontLayers: AvatarLayerSpec[] = [];
  const armLAccs: AvatarLayerSpec[] = [];
  const armRAccs: AvatarLayerSpec[] = [];
  const torsoAccs: AvatarLayerSpec[] = [];
  const headAccs: AvatarLayerSpec[] = [];

  for (const layer of orderedLayers) {
    switch (layer.category) {
      case 'shadow':
        shadowLayer = layer;
        break;
      case 'outfit':
        outfitLayer = layer;
        break;
      case 'face':
        faceLayer = layer;
        break;
      case 'hair_back':
        hairBackLayers.push(layer);
        break;
      case 'hair_front':
        hairFrontLayers.push(layer);
        break;
      case 'accessory': {
        const bone = manifest.accessoryBones?.[layer.id] ?? 'head';
        if (bone === 'arm_l') armLAccs.push(layer);
        else if (bone === 'arm_r') armRAccs.push(layer);
        else if (bone === 'torso') torsoAccs.push(layer);
        else headAccs.push(layer);
        break;
      }
      default:
        break;
    }
  }

  const outfitId = outfitLayer?.id ?? null;

  ctx.save();
  if (config.flipped) {
    ctx.translate(ax, 0);
    ctx.scale(-1, 1);
    ctx.translate(-ax, 0);
  }

  // 1. Shadow (root) — tight cropped sprite
  if (shadowLayer) {
    const shadowImg = avatarBundle.images.get(shadowLayer.id);
    if (shadowImg) {
      const shadowSprite = getOrBuildTrimmedSprite(
        `sh|${avatarBundle.images.size}|${shadowLayer.id}|${qKey}`,
        width,
        height,
        qualityScale,
        [shadowImg]
      );
      if (shadowSprite) {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.scale(pose.shadowScaleX, pose.shadowScaleY);
        ctx.globalAlpha *= pose.shadowAlpha;
        ctx.translate(-ax, -ay);
        ctx.drawImage(
          shadowSprite.canvas,
          shadowSprite.ox,
          shadowSprite.oy,
          shadowSprite.srcW,
          shadowSprite.srcH
        );
        ctx.restore();
      }
    }
  }

  // 2. Hair Back (pre-composited + tight cropped)
  if (hairBackLayers.length > 0) {
    const hbImgs: CanvasImageSource[] = [];
    for (const l of hairBackLayers) {
      const img = avatarBundle.images.get(l.id);
      if (img) hbImgs.push(img);
    }
    const hbSprite = getOrBuildTrimmedSprite(
      `hb|${avatarBundle.images.size}|${hairBackLayers.map((l) => l.id).join(',')}|${qKey}`,
      width,
      height,
      qualityScale,
      hbImgs
    );
    if (hbSprite) drawTrimmedAtBone(ctx, hbSprite, pose.bones.hair_back);
  }

  // 3-7. Rigged Limbs & Torso (with bound hand/torso accessories baked into same-bone sprite!)
  const limbParts: Array<{
    name: 'leg_l' | 'leg_r' | 'arm_l' | 'arm_r' | 'torso';
    accs: AvatarLayerSpec[];
  }> = [
    { name: 'leg_l', accs: [] },
    { name: 'leg_r', accs: [] },
    { name: 'arm_l', accs: armLAccs },
    { name: 'arm_r', accs: armRAccs },
    { name: 'torso', accs: torsoAccs },
  ];

  for (const part of limbParts) {
    const partImgs: CanvasImageSource[] = [];
    const baseImg = rigBundle.images.get(`base:${part.name}`);
    if (baseImg) partImgs.push(baseImg);
    if (outfitId) {
      const outImg = rigBundle.images.get(`outfit:${outfitId}:${part.name}`);
      if (outImg) partImgs.push(outImg);
    }
    for (const acc of part.accs) {
      const accImg = avatarBundle.images.get(acc.id);
      if (accImg) partImgs.push(accImg);
    }

    const accKey = part.accs.map((a) => a.id).join(',');
    const partSprite = getOrBuildTrimmedSprite(
      `limb|${rigBundle.images.size}|${avatarBundle.images.size}|${outfitId ?? 'none'}|${part.name}|${accKey}|${qKey}`,
      width,
      height,
      qualityScale,
      partImgs
    );
    if (partSprite) {
      drawTrimmedAtBone(ctx, partSprite, pose.bones[part.name]);
    }
  }

  // 8-9. Pre-composited Head (rig_base_head + face/blink in 1 sprite!)
  const headImgs: CanvasImageSource[] = [];
  const headBaseImg = rigBundle.images.get('base:head');
  if (headBaseImg) headImgs.push(headBaseImg);

  let faceStateKey = 'none';
  if (faceLayer) {
    const blinkImg = pose.isBlinking ? rigBundle.blinkImages.get(faceLayer.id) : undefined;
    const faceImg = blinkImg ?? avatarBundle.images.get(faceLayer.id);
    if (faceImg) headImgs.push(faceImg);
    faceStateKey = `${faceLayer.id}:${blinkImg ? 'blink' : 'open'}`;
  }

  const headSprite = getOrBuildTrimmedSprite(
    `head|${rigBundle.images.size}|${avatarBundle.images.size}|${faceStateKey}|${qKey}`,
    width,
    height,
    qualityScale,
    headImgs
  );
  if (headSprite) {
    drawTrimmedAtBone(ctx, headSprite, pose.bones.head);
  }

  // 10. Hair Front (drawn above head & face, below head accessories)
  if (hairFrontLayers.length > 0) {
    const hfImgs: CanvasImageSource[] = [];
    for (const l of hairFrontLayers) {
      const img = avatarBundle.images.get(l.id);
      if (img) hfImgs.push(img);
    }
    const hfSprite = getOrBuildTrimmedSprite(
      `hf|${avatarBundle.images.size}|${hairFrontLayers.map((l) => l.id).join(',')}|${qKey}`,
      width,
      height,
      qualityScale,
      hfImgs
    );
    if (hfSprite) drawTrimmedAtBone(ctx, hfSprite, pose.bones.hair_front);
  }

  // 11. Head Accessories (zIndex 70 — drawn above hair_front on head bone)
  if (headAccs.length > 0) {
    const hAccImgs: CanvasImageSource[] = [];
    for (const acc of headAccs) {
      const accImg = avatarBundle.images.get(acc.id);
      if (accImg) hAccImgs.push(accImg);
    }
    const hAccSprite = getOrBuildTrimmedSprite(
      `hacc|${avatarBundle.images.size}|${headAccs.map((a) => a.id).join(',')}|${qKey}`,
      width,
      height,
      qualityScale,
      hAccImgs
    );
    if (hAccSprite) drawTrimmedAtBone(ctx, hAccSprite, pose.bones.head);
  }

  ctx.restore();

  if (showBones) {
    drawRigDebugBones(ctx, bonesSpec, pose, config.flipped, ax);
  }

  return pose;
}
