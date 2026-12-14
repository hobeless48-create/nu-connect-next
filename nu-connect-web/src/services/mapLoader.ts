import type { MapPropSpec, MapZonesConfig } from '../types';

const MAP_BASE = './assets/map/';

export const FALLBACK_MAP_ZONES: MapZonesConfig = {
  world: { width: 1600, height: 1000 },
  background: 'map_bg.png',
  spawn: { x: 800, y: 640 },
  walkBounds: { minX: 140, maxX: 1460, minY: 310, maxY: 910 },
  props: [
    {
      id: 'nu_fountain',
      file: 'prop_fountain.png',
      width: 320,
      height: 260,
      x: 800,
      y: 520,
      anchor: { x: 0.5, y: 0.78 },
      collision: { rx: 95, ry: 48 },
      interaction: null,
    },
    {
      id: 'uno_table',
      file: 'prop_uno_table.png',
      width: 260,
      height: 210,
      x: 420,
      y: 650,
      anchor: { x: 0.5, y: 0.78 },
      collision: { rx: 78, ry: 40 },
      interaction: { type: 'uno', label: 'เล่น UNO Party', radius: 145 },
    },
    {
      id: 'study_gazebo',
      file: 'prop_study_gazebo.png',
      width: 300,
      height: 260,
      x: 1180,
      y: 540,
      anchor: { x: 0.5, y: 0.8 },
      collision: { rx: 90, ry: 46 },
      interaction: { type: 'quick_match', label: 'หาเพื่อนติว / Quick Match', radius: 160 },
    },
    {
      id: 'cafe_booth',
      file: 'prop_cafe_booth.png',
      width: 280,
      height: 250,
      x: 1190,
      y: 780,
      anchor: { x: 0.5, y: 0.82 },
      collision: { rx: 82, ry: 42 },
      interaction: { type: 'cafe_coupon', label: 'รับคูปองคาเฟ่ท่าโพธิ์', radius: 155 },
    },
    {
      id: 'tree_left',
      file: 'prop_tree.png',
      width: 200,
      height: 240,
      x: 240,
      y: 440,
      anchor: { x: 0.5, y: 0.85 },
      collision: { rx: 40, ry: 22 },
      interaction: null,
    },
    {
      id: 'tree_right',
      file: 'prop_tree.png',
      width: 200,
      height: 240,
      x: 1380,
      y: 440,
      anchor: { x: 0.5, y: 0.85 },
      collision: { rx: 40, ry: 22 },
      interaction: null,
    },
  ],
};

export interface LoadedMapBundle {
  config: MapZonesConfig;
  backgroundImage: HTMLImageElement | null;
  propImages: Map<string, HTMLImageElement>;
  stats: {
    configLoaded: boolean;
    backgroundLoaded: boolean;
    propsLoaded: number;
    propsTotal: number;
    usingFallback: boolean;
  };
}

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
          reject(new Error(`Failed to load map asset: ${url}`));
        }
      };
      img.src = url;
    };
    load(true);
  });
}

export async function loadMapBundle(): Promise<LoadedMapBundle> {
  let config: MapZonesConfig = FALLBACK_MAP_ZONES;
  let configLoaded = false;

  try {
    const res = await fetch(`${MAP_BASE}map-zones.json`, { cache: 'no-cache' });
    if (res.ok) {
      const parsed = (await res.json()) as MapZonesConfig;
      if (parsed && parsed.world && Array.isArray(parsed.props)) {
        config = parsed;
        configLoaded = true;
      }
    }
  } catch {
    config = FALLBACK_MAP_ZONES;
  }

  let backgroundImage: HTMLImageElement | null = null;
  try {
    backgroundImage = await loadImage(`${MAP_BASE}${config.background}`);
  } catch {
    backgroundImage = null;
  }

  const uniqueFiles = Array.from(new Set(config.props.map((p) => p.file)));
  const fileImageMap = new Map<string, HTMLImageElement>();

  await Promise.all(
    uniqueFiles.map(async (file) => {
      try {
        const img = await loadImage(`${MAP_BASE}${file}`);
        fileImageMap.set(file, img);
      } catch {
        // Stylized 2.5D fallback will render for missing files
      }
    })
  );

  const propImages = new Map<string, HTMLImageElement>();
  for (const prop of config.props) {
    const img = fileImageMap.get(prop.file);
    if (img) propImages.set(prop.id, img);
  }

  const propsLoaded = propImages.size;
  const propsTotal = config.props.length;
  const backgroundLoaded = backgroundImage !== null;

  return {
    config,
    backgroundImage,
    propImages,
    stats: {
      configLoaded,
      backgroundLoaded,
      propsLoaded,
      propsTotal,
      usingFallback: !configLoaded || !backgroundLoaded || propsLoaded < propsTotal,
    },
  };
}

/**
 * Stylized 2.5D Canvas fallback if map_bg.png fails to load
 */
export function drawFallbackBackground(
  ctx: CanvasRenderingContext2D,
  config: MapZonesConfig
): void {
  const { width, height } = config.world;
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 290);
  skyGrad.addColorStop(0, '#BCE3FF');
  skyGrad.addColorStop(1, '#EFF8FF');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, 290);

  // Stylized NU Plaza building silhouettes
  ctx.fillStyle = '#F7EFE2';
  ctx.strokeStyle = '#6A4E3B';
  ctx.lineWidth = 3;
  ctx.fillRect(480, 95, 640, 185);
  ctx.strokeRect(480, 95, 640, 185);
  ctx.fillStyle = '#E86F1F';
  ctx.beginPath();
  ctx.moveTo(450, 100);
  ctx.lineTo(800, 22);
  ctx.lineTo(1150, 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Grass margins
  ctx.fillStyle = '#9ED47A';
  ctx.fillRect(0, 280, width, height - 280);

  // Stone plaza floor inside walkBounds
  const b = config.walkBounds;
  ctx.fillStyle = '#F3E5D0';
  ctx.beginPath();
  ctx.roundRect(b.minX - 24, b.minY - 24, b.maxX - b.minX + 48, b.maxY - b.minY + 48, 36);
  ctx.fill();
  ctx.strokeStyle = '#C9B393';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Subtle tile grid
  ctx.strokeStyle = 'rgba(180, 150, 115, 0.22)';
  ctx.lineWidth = 1.5;
  for (let gx = b.minX; gx <= b.maxX; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, b.minY - 15);
    ctx.lineTo(gx, b.maxY + 15);
    ctx.stroke();
  }
  for (let gy = b.minY; gy <= b.maxY; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(b.minX - 15, gy);
    ctx.lineTo(b.maxX + 15, gy);
    ctx.stroke();
  }
}

/**
 * Stylized 2.5D Canvas fallback if any individual prop PNG fails to load
 */
export function drawFallbackProp(
  ctx: CanvasRenderingContext2D,
  prop: MapPropSpec
): void {
  const left = prop.x - prop.width * prop.anchor.x;
  const top = prop.y - prop.height * prop.anchor.y;
  const cx = prop.x;
  const cy = prop.y - 24;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(40, 28, 18, 0.16)';
  ctx.beginPath();
  ctx.ellipse(prop.x, prop.y, prop.collision.rx * 1.05, prop.collision.ry * 1.05, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#4A3129';
  ctx.lineWidth = 3;

  if (prop.id === 'nu_fountain') {
    ctx.fillStyle = '#E8DFD1';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, 110, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6CC7F2';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 92, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7F1E5';
    ctx.fillRect(cx - 20, cy - 75, 40, 85);
    ctx.strokeRect(cx - 20, cy - 75, 40, 85);
  } else if (prop.id.startsWith('tree')) {
    ctx.fillStyle = '#8B5A3C';
    ctx.fillRect(cx - 14, cy - 42, 28, 60);
    ctx.strokeRect(cx - 14, cy - 42, 28, 60);
    ctx.fillStyle = '#62B85B';
    ctx.beginPath();
    ctx.arc(cx, cy - 72, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = prop.id === 'uno_table' ? '#D99B66' : prop.id === 'cafe_booth' ? '#FFF4E6' : '#F3C998';
    ctx.beginPath();
    ctx.roundRect(left + 28, top + 40, prop.width - 56, prop.height - 80, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E86F1F';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(prop.interaction?.label || prop.id, cx, cy - 10);
  }
  ctx.restore();
}
