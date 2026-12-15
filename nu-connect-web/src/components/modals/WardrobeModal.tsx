import React, { useMemo, useState } from 'react';
import { Bone, FlipHorizontal2, Footprints, RotateCcw, Sparkles } from 'lucide-react';
import type { AvatarCatalog, AvatarConfig, AvatarLayerSpec, RigClipName } from '../../types';
import { extractHairStylePairs } from '../../services/avatarLoader';
import { soundEffects } from '../../services/soundEffects';
import { AvatarCanvas } from '../AvatarCanvas';
import { ModalShell } from './ModalShell';

interface WardrobeModalProps {
  catalog: AvatarCatalog | null;
  config: AvatarConfig;
  rigLoaded: boolean;
  showBones: boolean;
  onToggleShowBones: (enabled: boolean) => void;
  onChange: (next: AvatarConfig) => void;
  onSelectPreset: (presetId: string) => void;
  onClose: () => void;
}

const RIG_PREVIEW_CLIPS: Array<{ clip: RigClipName; label: string }> = [
  { clip: 'idle', label: 'ยืนหายใจ' },
  { clip: 'walk', label: 'เดิน' },
  { clip: 'wave', label: 'โบกมือ' },
  { clip: 'jump', label: 'กระโดด' },
];

function cleanLabel(label: string): string {
  return label.split(' (', 1)[0] ?? label;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  catalog,
  config,
  rigLoaded,
  showBones,
  onToggleShowBones,
  onChange,
  onSelectPreset,
  onClose,
}) => {
  const [previewClip, setPreviewClip] = useState<RigClipName>(
    config.walkBounce ? 'walk' : 'idle'
  );
  const outfits = useMemo(
    () => catalog?.layers.filter((l) => l.category === 'outfit') ?? [],
    [catalog]
  );
  const hairPairs = useMemo(
    () => (catalog ? extractHairStylePairs(catalog) : []),
    [catalog]
  );
  const faces = useMemo(
    () => catalog?.layers.filter((l) => l.category === 'face') ?? [],
    [catalog]
  );
  const accessories = useMemo(
    () => catalog?.layers.filter((l) => l.category === 'accessory') ?? [],
    [catalog]
  );
  const sortedAllLayers = useMemo(
    () => (catalog ? [...catalog.layers].sort((a, b) => b.zIndex - a.zIndex) : []),
    [catalog]
  );

  const selectSingleCategoryLayer = (
    category: AvatarLayerSpec['category'],
    layerId: string
  ) => {
    if (!catalog) return;
    soundEffects.playClick();
    const categoryIds = new Set(
      catalog.layers.filter((l) => l.category === category).map((l) => l.id)
    );
    const filtered = config.enabledLayerIds.filter((id) => !categoryIds.has(id));
    onChange({ ...config, enabledLayerIds: [...filtered, layerId] });
  };

  const selectHairPair = (layerIds: string[]) => {
    if (!catalog) return;
    soundEffects.playClick();
    const hairIds = new Set(
      catalog.layers
        .filter((l) => l.category === 'hair_back' || l.category === 'hair_front')
        .map((l) => l.id)
    );
    const filtered = config.enabledLayerIds.filter((id) => !hairIds.has(id));
    onChange({ ...config, enabledLayerIds: [...filtered, ...layerIds] });
  };

  const toggleAccessory = (layerId: string) => {
    const exists = config.enabledLayerIds.includes(layerId);
    const nextIds = exists
      ? config.enabledLayerIds.filter((id) => id !== layerId)
      : [...config.enabledLayerIds, layerId];
    onChange({ ...config, enabledLayerIds: nextIds });
  };

  const clearAccessories = () => {
    if (!catalog) return;
    const accIds = new Set(
      catalog.layers.filter((l) => l.category === 'accessory').map((l) => l.id)
    );
    onChange({
      ...config,
      enabledLayerIds: config.enabledLayerIds.filter((id) => !accIds.has(id)),
    });
  };

  const toggleRawLayer = (layerId: string) => {
    const exists = config.enabledLayerIds.includes(layerId);
    const nextIds = exists
      ? config.enabledLayerIds.filter((id) => id !== layerId)
      : [...config.enabledLayerIds, layerId];
    onChange({ ...config, enabledLayerIds: nextIds });
  };

  const activeHairSuffix = useMemo(() => {
    const pair = hairPairs.find((p) =>
      p.layerIds.some((id) => config.enabledLayerIds.includes(id))
    );
    return pair?.suffix ?? null;
  }, [config.enabledLayerIds, hairPairs]);

  return (
    <ModalShell
      title="ห้องแต่งตัวอวาตาร์ (Wardrobe)"
      subtitle="เลือกชุด ทรงผม ใบหน้า ไอเทมเสริมแบบไดนามิก รองรับทั้งชุด v1 และชุดขยาย v2 อัตโนมัติ"
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <div className="grid gap-5 md:grid-cols-[255px_minmax(0,1fr)]">
        {/* Live Preview */}
        <div className="flex flex-col items-center gap-2.5 self-start rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50 to-amber-50 p-3.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
              rigLoaded
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-amber-200'
            }`}
          >
            {rigLoaded
              ? '2D Skeletal Rig (10 กระดูก)'
              : 'โหมด Layered + Procedural Rig (รอชิ้นส่วน Rig)'}
          </span>

          <AvatarCanvas
            config={config}
            size={215}
            showAnchorGuide
            animationClip={previewClip}
            animate
            showBones={showBones}
            interactiveLook
          />

          <p className="text-center text-[10.5px] font-medium text-slate-600">
            เลื่อนเมาส์/นิ้วบนตัวละครเพื่อมองตาม (Live2D Look-At)
          </p>

          {/* 4 Rig Animation Clips */}
          <div className="grid w-full grid-cols-4 gap-1">
            {RIG_PREVIEW_CLIPS.map((item) => {
              const active = previewClip === item.clip;
              return (
                <button
                  key={item.clip}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPreviewClip(item.clip)}
                  className={`min-h-[40px] rounded-xl border px-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="grid w-full grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...config, flipped: !config.flipped })}
              aria-pressed={config.flipped}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
                config.flipped
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FlipHorizontal2 className="h-4 w-4" />
              <span>พลิกซ้าย-ขวา</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextWalk = !config.walkBounce;
                onChange({ ...config, walkBounce: nextWalk });
                setPreviewClip(nextWalk ? 'walk' : 'idle');
              }}
              aria-pressed={config.walkBounce}
              className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
                config.walkBounce
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Footprints className="h-4 w-4" />
              <span>Walk Bounce</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleShowBones(!showBones)}
            aria-pressed={showBones}
            className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
              showBones
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bone className="h-4 w-4" />
            <span>แสดงโครงกระดูก (Spine Rig)</span>
          </button>

          <p className="text-center text-[11px] text-slate-500">
            แคตตาล็อก v{catalog?.version ?? '1.0.0'} · {catalog?.layers.length ?? 0} เลเยอร์
          </p>
        </div>

        {/* Dynamic Category Controls */}
        <div className="space-y-4">
          {/* 1. Presets */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">ชุดแนะนำ (Presets)</h3>
              <button
                type="button"
                onClick={() => onSelectPreset(config.presetId)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-orange-600 hover:bg-orange-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>คืนค่าชุดนี้</span>
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {catalog?.presets.map((preset) => {
                const active = config.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`flex min-h-[54px] items-center gap-2.5 rounded-2xl border p-2 text-left transition ${
                      active
                        ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-400'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={`./assets/avatar/${preset.preview}`}
                      alt={preset.label}
                      className="h-11 w-11 shrink-0 rounded-xl border border-slate-100 bg-white object-contain"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900">
                        {cleanLabel(preset.label)}
                      </div>
                      <div className="truncate text-[10.5px] text-slate-500">{preset.id}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Outfits (Single Select) */}
          <div>
            <h3 className="mb-1.5 text-sm font-bold text-slate-900">
              ชุดคณะ (Outfits · เลือกทีละ 1 ชุด)
            </h3>
            <div className="flex flex-wrap gap-2">
              {outfits.map((outfit) => {
                const active = config.enabledLayerIds.includes(outfit.id);
                return (
                  <button
                    key={outfit.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectSingleCategoryLayer('outfit', outfit.id)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {cleanLabel(outfit.label)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Hairstyles (Paired hair_back_* + hair_front_*) */}
          <div>
            <h3 className="mb-1.5 text-sm font-bold text-slate-900">
              ทรงผม (จับคู่ผมหน้า–ผมหลังอัตโนมัติ)
            </h3>
            <div className="flex flex-wrap gap-2">
              {hairPairs.map((pair) => {
                const active = activeHairSuffix === pair.suffix;
                return (
                  <button
                    key={pair.suffix}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectHairPair(pair.layerIds)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                      active
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {pair.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Faces (Single Select) */}
          <div>
            <h3 className="mb-1.5 text-sm font-bold text-slate-900">
              ใบหน้า (Faces · เลือกทีละ 1 แบบ)
            </h3>
            <div className="flex flex-wrap gap-2">
              {faces.map((face) => {
                const active = config.enabledLayerIds.includes(face.id);
                return (
                  <button
                    key={face.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectSingleCategoryLayer('face', face.id)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                      active
                        ? 'border-amber-500 bg-amber-500 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {cleanLabel(face.label)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Accessories (Multi Select + Clear All) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                ไอเทมเสริม (เปิด/ปิดได้หลายชิ้น)
              </h3>
              <button
                type="button"
                onClick={clearAccessories}
                className="min-h-[36px] rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                ถอดทั้งหมด
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {accessories.map((acc) => {
                const active = config.enabledLayerIds.includes(acc.id);
                return (
                  <button
                    key={acc.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleAccessory(acc.id)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                      active
                        ? 'border-orange-500 bg-orange-50 text-orange-800 ring-1 ring-orange-400'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{cleanLabel(acc.label)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Collapsible QA Raw Layer Inspector */}
          <details className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <summary className="cursor-pointer select-none text-xs font-bold text-slate-800">
              ตรวจเลเยอร์ละเอียด (QA) — {sortedAllLayers.length} เลเยอร์
            </summary>
            <ul className="mt-2.5 space-y-1.5">
              {sortedAllLayers.map((layer) => {
                const enabled = config.enabledLayerIds.includes(layer.id);
                return (
                  <li key={layer.id}>
                    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() => toggleRawLayer(layer.id)}
                          className="h-4 w-4 accent-orange-500"
                        />
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                          z{layer.zIndex}
                        </span>
                        <span className="truncate text-xs font-semibold text-slate-800">
                          {layer.label}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          enabled
                            ? 'bg-teal-50 text-teal-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {enabled ? 'แสดง' : 'ซ่อน'}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </details>
        </div>
      </div>
    </ModalShell>
  );
};
