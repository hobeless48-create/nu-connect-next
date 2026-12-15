import type { RigManifest } from '../types';
import { loadOptionalImages } from './imageLoader';

const RIG_BASE = './assets/avatar/rig/';

export interface LoadedRigBundle {
  loaded: boolean;
  manifest: RigManifest | null;
  images: Map<string, HTMLImageElement>;
  blinkImages: Map<string, HTMLImageElement>;
}

let cachedRigBundle: LoadedRigBundle | null = null;
let pendingRigPromise: Promise<LoadedRigBundle> | null = null;

export function getCachedAvatarRigBundle(): LoadedRigBundle | null {
  return cachedRigBundle;
}

export function loadAvatarRigBundle(): Promise<LoadedRigBundle> {
  pendingRigPromise ??= fetchRig().then(bundle => {
    cachedRigBundle = bundle;
    return bundle;
  });
  return pendingRigPromise;
}

async function fetchRig(): Promise<LoadedRigBundle> {
  const fallback: LoadedRigBundle = {
    loaded: false,
    manifest: null,
    images: new Map(),
    blinkImages: new Map(),
  };

  try {
    const res = await fetch(RIG_BASE + 'rig-manifest.json', { cache: 'no-cache' });
    if (!res.ok) return fallback;
    const manifest = (await res.json()) as RigManifest;
    if (!manifest?.bones || !manifest.baseParts) return fallback;

    const base = Object.entries(manifest.baseParts);
    const outfits = Object.entries(manifest.outfitParts ?? {});
    const blinks = Object.entries(manifest.blinkFaces ?? {});
    const files = await loadOptionalImages(RIG_BASE, [
      ...Object.values(manifest.baseParts),
      ...outfits.flatMap(([, parts]) => Object.values(parts)),
      ...blinks.map(([, file]) => file),
    ]);

    const images = new Map<string, HTMLImageElement>();
    const blinkImages = new Map<string, HTMLImageElement>();
    for (const [part, file] of base) {
      const image = files.get(file);
      if (image) images.set(`base:${part}`, image);
    }
    for (const [outfit, parts] of outfits) {
      for (const [part, file] of Object.entries(parts)) {
        const image = files.get(file);
        if (image) images.set(`outfit:${outfit}:${part}`, image);
      }
    }
    for (const [face, file] of blinks) {
      const image = files.get(file);
      if (image) blinkImages.set(face, image);
    }
    return { loaded: base.every(([, file]) => files.has(file)), manifest, images, blinkImages };
  } catch {
    return fallback;
  }
}
