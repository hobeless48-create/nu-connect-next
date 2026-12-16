import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crown,
  Gamepad2,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AvatarCatalog, MatchGoalType, PlayerProfile, Point2D } from '../../types';
import {
  FACULTY_OPTIONS,
  HOBBY_TAGS,
  MATCH_GOALS,
  MOCK_NPCS,
  SAFETY_PUBLIC_SPOTS,
} from '../../data/mockCampusData';
import { resolveAvailableLayers } from '../../services/avatarLoader';
import { habits, type DiscoveryPreferences } from '../../data/discovery';
import { searchPeople } from '../../utils/compatibility';
import { soundEffects } from '../../services/soundEffects';
import { AvatarCanvas } from '../AvatarCanvas';
import { ModalShell } from './ModalShell';

const demoStyles: Record<string, Pick<DiscoveryPreferences, 'habits' | 'socialStyle'>> = {
  npc_ton: { habits: ['late'], socialStyle: 'group' },
  npc_fern: { habits: ['early'], socialStyle: 'pair' },
  npc_pim: { habits: ['cafe'], socialStyle: 'small' },
  npc_khao: { habits: ['exercise', 'early'], socialStyle: 'group' },
  npc_mek: { habits: ['late', 'exercise'], socialStyle: 'pair' },
};

const candidates = MOCK_NPCS.map(npc => ({
  ...npc, online: true, blockedIds: [],
  preferences: { discoverable: true, ...(demoStyles[npc.id] ?? { habits: [], socialStyle: 'any' as const }) },
}));

interface QuickMatchModalProps {
  blockedIds: string[];
  playerProfile: PlayerProfile;
  catalog: AvatarCatalog | null;
  onTeleportAndClose: (point: Point2D, announceText: string) => void;
  onOpenUno: () => void;
  onOpenChess: () => void;
  onClose: () => void;
}

export const QuickMatchModal: React.FC<QuickMatchModalProps> = ({
  blockedIds,
  playerProfile,
  catalog,
  onTeleportAndClose,
  onOpenUno,
  onOpenChess,
  onClose,
}) => {
  const [selectedGoal, setSelectedGoal] = useState<MatchGoalType>(playerProfile.todayGoal);
  const [faculty, setFaculty] = useState<string>(FACULTY_OPTIONS[0]);
  const [selectedHobbies, setSelectedHobbies] = useState<string[]>(playerProfile.hobbies);
  const [consentChecked, setConsentChecked] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  const [hasMatched, setHasMatched] = useState(false);

  const toggleHobby = (tag: string) => {
    setSelectedHobbies((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const activeGoal = MATCH_GOALS.find((g) => g.id === selectedGoal) ?? MATCH_GOALS[0];

  const matchedEntries = useMemo(() => {
    const queryProfile: PlayerProfile = {
      ...playerProfile,
      hobbies: selectedHobbies,
      todayGoal: selectedGoal,
    };

    return searchPeople(queryProfile, candidates, 'player', blockedIds,
      faculty === FACULTY_OPTIONS[0] ? undefined : faculty);
  }, [blockedIds, faculty, playerProfile, selectedGoal, selectedHobbies]);

  const handleStartMatch = () => {
    if (!consentChecked) {
      soundEffects.playClick();
      setConsentError(
        'กรุณาติ๊กยืนยันความยินยอม (Consent Gate) และรับทราบแนวทางนัดพบในพื้นที่สาธารณะของ มน. ก่อนจับคู่เพื่อน'
      );
      return;
    }
    soundEffects.playSuccess();
    setConsentError(null);
    setHasMatched(true);
  };

  return (
    <ModalShell
      title="Quick Match — จับคู่เพื่อน มน."
      subtitle={`ค้นหาจากเป้าหมาย ความสนใจ และกิจวัตรของ ${playerProfile.nickname}`}
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      {!hasMatched ? (
        <div className="space-y-5">
          {/* 1. Goal */}
          <div>
            <h3 className="mb-2 text-sm font-bold text-slate-900">1. วันนี้อยากทำอะไรดี?</h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {MATCH_GOALS.map((goal) => {
                const active = goal.id === selectedGoal;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    onClick={() => setSelectedGoal(goal.id)}
                    aria-pressed={active}
                    className={`flex min-h-[72px] flex-col justify-between rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-500'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 sm:text-sm">
                      {goal.title}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-slate-600">
                      {goal.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Faculty & Hobbies */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="qm-faculty"
                className="mb-1.5 block text-sm font-bold text-slate-900"
              >
                2. คณะที่อยากเจอ
              </label>
              <select
                id="qm-faculty"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-[16px] font-medium text-slate-800 focus:border-teal-600 focus:outline-none sm:text-sm"
              >
                {FACULTY_OPTIONS.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-bold text-slate-900">
                3. ความสนใจ (ตรงอย่างน้อยหนึ่งข้อ)
              </span>
              <button type="button" className="mb-1 min-h-11 text-xs font-bold text-teal-800"
                onClick={() => setSelectedHobbies([])}>ล้างความสนใจเพื่อดูทุกคนในเป้าหมายนี้</button>
              <div className="flex flex-wrap gap-1.5">
                {HOBBY_TAGS.map((tag) => {
                  const selected = selectedHobbies.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleHobby(tag)}
                      aria-pressed={selected}
                      className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold transition ${
                        selected
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Mandatory Consent Gate */}
          <div className="rounded-2xl border border-teal-200 bg-teal-50/75 p-4">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div className="space-y-2 text-xs text-slate-700">
                <p className="font-bold text-teal-950">
                  ด่านยินยอมเพื่อความปลอดภัย (Consent Gate — บังคับยืนยัน)
                </p>
                <p>
                  แนะนำให้นัดเจอเฉพาะใน<strong>พื้นที่สาธารณะของ ม.นเรศวร</strong> ที่มีคนพลุกพล่าน:
                </p>
                <ul className="list-disc space-y-0.5 pl-4 text-[11.5px] text-slate-600">
                  {SAFETY_PUBLIC_SPOTS.slice(0, 3).map((spot) => (
                    <li key={spot}>{spot}</li>
                  ))}
                </ul>

                <label className="mt-2 flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-xl border border-teal-200 bg-white p-2.5">
                  <input
                    id="consent-checkbox"
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => {
                      setConsentChecked(e.target.checked);
                      if (e.target.checked) setConsentError(null);
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    ฉันยินยอมแสดงสถานะการจับคู่จำลอง และจะนัดพบในพื้นที่สาธารณะของ มน. เท่านั้น
                    (ไม่เปิดเผยเบอร์โทรหรือที่อยู่ส่วนตัว)
                  </span>
                </label>
              </div>
            </div>
          </div>

          {consentError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{consentError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleStartMatch}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-teal-700 active:scale-95 sm:w-auto"
            >
              <Sparkles className="h-4 w-4" />
              <span>เริ่มจับคู่เพื่อน (Quick Match)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-bold text-teal-900 sm:text-sm">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
              <span>{activeGoal.title} · พบ {matchedEntries.length} คน (ข้อมูลจำลอง)</span>
            </div>
            <button
              type="button"
              onClick={() => setHasMatched(false)}
              className="min-h-[40px] rounded-lg px-2.5 text-xs font-bold text-teal-700 hover:bg-teal-100"
            >
              ปรับตัวกรองใหม่
            </button>
          </div>

          {!matchedEntries.length && (
            <p role="status" className="py-6 text-center text-sm text-slate-700">
              ยังไม่พบเพื่อนที่ตรงกัน ลองเลือกทุกคณะหรือล้างความสนใจ
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {matchedEntries.map(({ npc, compat, shared, style }) => (
              <article
                key={npc.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3 shadow-xs"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                      ออนไลน์ · จำลอง
                    </span>
                    {compat.sameFaculty && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-800">
                        คณะเดียวกัน
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <AvatarCanvas
                      config={{
                        ...npc.avatar,
                        enabledLayerIds: resolveAvailableLayers(
                          npc.preferredLayers,
                          npc.avatar.enabledLayerIds,
                          catalog
                        ),
                      }}
                      size={74}
                      className="shrink-0 rounded-xl bg-amber-50"
                    />
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-slate-900">{npc.name}</h4>
                      <p className="text-[11px] font-medium text-orange-600">
                        {npc.faculty} · {npc.year}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{npc.meetingSpot}</span>
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-teal-800">
                    {['เป้าหมายเดียวกัน', ...shared.map(h => habits[h]), ...(style ? ['ชอบกลุ่มขนาดเดียวกัน'] : [])].join(' · ')}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {npc.hobbies.map((hobby) => {
                      const matched = compat.matchedHobbies.includes(hobby);
                      return (
                        <span
                          key={hobby}
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            matched
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {matched ? `✓ ${hobby}` : hobby}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onTeleportAndClose(
                      npc.position,
                      `วาร์ปมาทักทาย ${npc.nickname} ที่ ${npc.meetingSpot}`
                    )
                  }
                  className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3 text-xs font-bold text-white hover:bg-orange-600"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>ไปหา {npc.nickname} ในฉาก</span>
                </button>
              </article>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                if (selectedGoal === 'chess') {
                  onOpenChess();
                } else {
                  onTeleportAndClose(
                    activeGoal.targetPoint,
                    `เดินมาที่โซน ${activeGoal.title} แล้ว!`
                  );
                }
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <MapPin className="h-4 w-4 text-orange-500" />
              <span>{activeGoal.actionLabel}</span>
            </button>

            {selectedGoal === 'uno' && (
              <button
                type="button"
                onClick={onOpenUno}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-4 text-xs font-bold text-white hover:bg-amber-600"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>เปิดโต๊ะ UNO Party ทันที</span>
              </button>
            )}

            {selectedGoal === 'chess' && (
              <button
                type="button"
                onClick={onOpenChess}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Crown className="h-4 w-4" />
                <span>เปิดกระดานหมากรุก 8×8</span>
              </button>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
};
