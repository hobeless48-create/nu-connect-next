import type { AvatarCatalog, AvatarConfig, AvatarLayerSpec } from '../types';

const AVATAR_BASE = './assets/avatar/';

export interface LoadedAvatarBundle {
  catalog: AvatarCatalog;
  images: Map<string, HTMLImageElement>;
  failedFiles: string[];
}

export interface BounceTransform {
  liftY: number;
  tiltRad: number;
  bodyScaleX: number;
  bodyScaleY: number;
  shadowScaleX: number;
  shadowScaleY: number;
  shadowAlpha: number;
}

export interface HairStylePair {
  suffix: string;
  label: string;
  backLayer: AvatarLayerSpec | null;
  frontLayer: AvatarLayerSpec | null;
  layerIds: string[];
}

let cachedBundle: LoadedAvatarBundle | null = null;
let pendingPromise: Promise<LoadedAvatarBundle> | null = null;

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
          reject(new Error(`Failed to load avatar image: ${url}`));
        }
      };
      img.src = url;
    };
    load(true);
  });
}

export function getCachedAvatarBundle(): LoadedAvatarBundle | null {
  return cachedBundle;
}

export async function loadAvatarBundle(): Promise<LoadedAvatarBundle> {
  if (cachedBundle) return cachedBundle;
  if (pendingPromise) return pendingPromise;

  pendingPromise = (async () => {
    const res = await fetch(`${AVATAR_BASE}avatar-catalog.json`, { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} loading avatar-catalog.json`);
    }
    const catalog = (await res.json()) as AvatarCatalog;
    if (!catalog || !Array.isArray(catalog.layers) || !Array.isArray(catalog.presets)) {
      throw new Error('Invalid avatar-catalog.json schema');
    }

    const images = new Map<string, HTMLImageElement>();
    const failedFiles: string[] = [];

    await Promise.all(
      catalog.layers.map(async (layer) => {
        try {
          const img = await loadImage(`${AVATAR_BASE}${layer.file}`);
          images.set(layer.id, img);
        } catch {
          failedFiles.push(layer.file);
        }
      })
    );

    cachedBundle = { catalog, images, failedFiles };
    return cachedBundle;
  })();

  try {
    return await pendingPromise;
  } catch (err) {
    pendingPromise = null;
    throw err;
  }
}

/**
 * Resolves preferred layer IDs (e.g. v2 catalog IDs) against the loaded catalog,
 * seamlessly falling back to v1 fallback IDs when v2 layers are not present yet.
 */
export function resolveAvailableLayers(
  preferredIds: string[] | undefined,
  fallbackIds: string[],
  catalog: AvatarCatalog | null
): string[] {
  if (!catalog) return fallbackIds;

  const catalogById = new Map(catalog.layers.map((layer) => [layer.id, layer]));
  const availablePreferred = (preferredIds ?? []).filter((id) => catalogById.has(id));
  const availableFallback = fallbackIds.filter((id) => catalogById.has(id));

  if (availablePreferred.length === 0) {
    return availableFallback;
  }

  // Group chosen layers by category; preferred wins when that category exists in catalog
  const preferredCategories = new Set<string>();
  const resolved: string[] = [];

  for (const id of availablePreferred) {
    const spec = catalogById.get(id);
    if (!spec) continue;
    preferredCategories.add(spec.category);
    resolved.push(id);
  }

  for (const id of availableFallback) {
    const spec = catalogById.get(id);
    if (!spec) continue;
    // Always preserve essential base categories if preferred lacked them
    if (!preferredCategories.has(spec.category)) {
      resolved.push(id);
    }
  }

  return Array.from(new Set(resolved));
}

/**
 * Automatically pairs `hair_back_<suffix>` and `hair_front_<suffix>` from catalog layers
 * so switching hairstyles updates front & back hair in a single tap (supports v1 & v2).
 */
export function extractHairStylePairs(catalog: AvatarCatalog): HairStylePair[] {
  const pairMap = new Map<
    string,
    { backLayer: AvatarLayerSpec | null; frontLayer: AvatarLayerSpec | null }
  >();

  for (const layer of catalog.layers) {
    if (layer.category === 'hair_back') {
      const suffix = layer.id.replace(/^hair_back_/, '');
      const entry = pairMap.get(suffix) ?? { backLayer: null, frontLayer: null };
      entry.backLayer = layer;
      pairMap.set(suffix, entry);
    } else if (layer.category === 'hair_front') {
      const suffix = layer.id.replace(/^hair_front_/, '');
      const entry = pairMap.get(suffix) ?? { backLayer: null, frontLayer: null };
      entry.frontLayer = layer;
      pairMap.set(suffix, entry);
    }
  }

  return Array.from(pairMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([suffix, entry]) => {
      const rawLabel =
        entry.frontLayer?.label || entry.backLayer?.label || `ทรงผม ${suffix}`;
      const cleanLabel = rawLabel.split(' (')[0];
      const layerIds: string[] = [];
      if (entry.backLayer) layerIds.push(entry.backLayer.id);
      if (entry.frontLayer) layerIds.push(entry.frontLayer.id);
      return {
        suffix,
        label: cleanLabel,
        backLayer: entry.backLayer,
        frontLayer: entry.frontLayer,
        layerIds,
      };
    });
}

export function computeAvatarBounce(active: boolean, elapsedSec: number): BounceTransform {
  if (!active) {
    return {
      liftY: 0,
      tiltRad: 0,
      bodyScaleX: 1,
      bodyScaleY: 1,
      shadowScaleX: 1,
      shadowScaleY: 1,
      shadowAlpha: 1,
    };
  }
  const phase = elapsedSec * Math.PI * 2.2;
  const stepArc = Math.abs(Math.sin(phase));
  const liftY = -stepArc * 14;
  const tiltRad = Math.sin(phase) * 0.026;
  const stretch = (stepArc - 0.45) * 0.032;

  return {
    liftY,
    tiltRad,
    bodyScaleX: 1 - stretch * 0.8,
    bodyScaleY: 1 + stretch,
    shadowScaleX: 1 - stepArc * 0.14,
    shadowScaleY: 1 - stepArc * 0.12,
    shadowAlpha: 1 - stepArc * 0.18,
  };
}

const sortedLayerCache = new Map<string, AvatarLayerSpec[]>();
const staticCompositeCache = new Map<string, HTMLCanvasElement>();

export function getSortedEnabledLayers(
  catalog: AvatarCatalog,
  enabledLayerIds: string[]
): AvatarLayerSpec[] {
  const key = `${catalog.version}|${catalog.layers.length}|${enabledLayerIds.join('|')}`;
  const cached = sortedLayerCache.get(key);
  if (cached) return cached;

  const enabledSet = new Set(enabledLayerIds);
  const sorted = [...catalog.layers]
    .filter((layer) => enabledSet.has(layer.id))
    .sort((a, b) => a.zIndex - b.zIndex);
  sortedLayerCache.set(key, sorted);
  return sorted;
}

function drawLayersDirect(
  ctx: CanvasRenderingContext2D,
  bundle: LoadedAvatarBundle,
  config: AvatarConfig,
  bounce: BounceTransform
): void {
  const { width, height } = bundle.catalog.canvas;
  const { x: ax, y: ay } = bundle.catalog.anchor;
  const orderedLayers = getSortedEnabledLayers(bundle.catalog, config.enabledLayerIds);

  for (const layer of orderedLayers) {
    const img = bundle.images.get(layer.id);
    if (!img) continue;

    ctx.save();
    if (layer.category === 'shadow') {
      ctx.translate(ax, ay);
      if (config.flipped) ctx.scale(-1, 1);
      ctx.scale(bounce.shadowScaleX, bounce.shadowScaleY);
      ctx.globalAlpha *= bounce.shadowAlpha;
      ctx.translate(-ax, -ay);
      ctx.drawImage(img, 0, 0, width, height);
    } else {
      ctx.translate(ax, ay + bounce.liftY);
      if (config.flipped) ctx.scale(-1, 1);
      ctx.rotate(bounce.tiltRad);
      ctx.scale(bounce.bodyScaleX, bounce.bodyScaleY);
      ctx.translate(-ax, -ay);
      ctx.drawImage(img, 0, 0, width, height);
    }
    ctx.restore();
  }
}

const STATIC_NEUTRAL_BOUNCE: BounceTransform = {
  liftY: 0,
  tiltRad: 0,
  bodyScaleX: 1,
  bodyScaleY: 1,
  shadowScaleX: 1,
  shadowScaleY: 1,
  shadowAlpha: 1,
};

/**
 * Draws the 512x512 avatar onto `ctx` inside `[0, 0, 512, 512]` (caller can scale/translate around anchor).
 * Static (non-bouncing) configurations are cached to an offscreen canvas so idle avatars cost 1 drawImage.
 */
export function drawAvatarOnContext(
  ctx: CanvasRenderingContext2D,
  bundle: LoadedAvatarBundle,
  config: AvatarConfig,
  bounce: BounceTransform
): void {
  const { width, height } = bundle.catalog.canvas;
  const isNeutral =
    bounce.liftY === 0 &&
    bounce.tiltRad === 0 &&
    bounce.bodyScaleX === 1 &&
    bounce.bodyScaleY === 1 &&
    bounce.shadowScaleX === 1 &&
    bounce.shadowScaleY === 1 &&
    bounce.shadowAlpha === 1;

  if (!isNeutral) {
    drawLayersDirect(ctx, bundle, config, bounce);
    return;
  }

  const cacheKey = `${bundle.images.size}|${config.flipped ? 'F' : 'N'}|${config.enabledLayerIds.join('|')}`;
  let offscreen = staticCompositeCache.get(cacheKey);
  if (!offscreen) {
    offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const offCtx = offscreen.getContext('2d');
    if (offCtx) {
      drawLayersDirect(offCtx, bundle, config, STATIC_NEUTRAL_BOUNCE);
      staticCompositeCache.set(cacheKey, offscreen);
    } else {
      drawLayersDirect(ctx, bundle, config, bounce);
      return;
    }
  }

  ctx.drawImage(offscreen, 0, 0, width, height);
}
