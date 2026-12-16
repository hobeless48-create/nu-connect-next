import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Sparkles,
} from 'lucide-react';
import type { AvatarCatalog, AvatarConfig, MatchGoalType, PlayerProfile, RigClipName } from '../../types';
import {
  HOBBY_TAGS,
  MATCH_GOALS,
  STUDENT_FACULTIES,
  YEAR_OPTIONS,
} from '../../data/mockCampusData';
import { soundEffects } from '../../services/soundEffects';
import { AvatarCanvas } from '../AvatarCanvas';
import { ModalShell } from './ModalShell';

import { habits, socialStyles } from '../../data/discovery';

interface OnboardingModalProps {
  onCancel?: () => void;
  initialProfile: PlayerProfile;
  catalog: AvatarCatalog | null;
  avatarConfig: AvatarConfig;
  onSelectPreset: (presetId: string) => void;
  onComplete: (profile: PlayerProfile) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  initialProfile,
  catalog,
  avatarConfig,
  onSelectPreset,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(onCancel ? 2 : 1);
  const [discovery, setDiscovery] = useState(initialProfile.discovery);
  const [previewClip, setPreviewClip] = useState<RigClipName>('idle');
  const [nickname, setNickname] = useState(initialProfile.nickname);
  const [faculty, setFaculty] = useState(initialProfile.faculty);
  const [year, setYear] = useState(initialProfile.year);
  const [hobbies, setHobbies] = useState<string[]>(initialProfile.hobbies);
  const [todayGoal, setTodayGoal] = useState<MatchGoalType>(initialProfile.todayGoal);

  const toggleHobby = (tag: string) => {
    setHobbies((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleFinish = () => {
    const cleanName = nickname.trim() || 'ต้นข้าว';
    const emailSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 12) || 'nisit';
    onComplete({
      nickname: cleanName,
      faculty,
      year,
      hobbies,
      discovery,
      todayGoal,
      verifiedDemoEmail: onCancel ? initialProfile.verifiedDemoEmail : `${emailSlug}68@nu.ac.th`,
    });
  };

  return (
    <ModalShell
      title={onCancel ? 'ตั้งค่าการค้นหาเพื่อน' : 'สร้างตัวตนนิสิต มน. (NU CONNECT)'}
      subtitle={onCancel ? "แก้ไขความสนใจและการมองเห็น" : `ขั้นตอนที่ ${step} จาก 3 · ตั้งค่าโปรไฟล์และชุดอวาตาร์ก่อนเข้าลาน NU Plaza`}
      maxWidthClass="max-w-2xl"
      hideCloseButton={!onCancel}
      onClose={onCancel ?? handleFinish}
    >
      {/* Stepper Indicator */}
      {!onCancel && <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { num: 1, label: '1. ตัวตนนิสิต มน.' },
          { num: 2, label: '2. ความสนใจ & เป้าหมาย' },
          { num: 3, label: '3. เลือกชุดเริ่มต้น' },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num as 1 | 2 | 3)}
            className={`min-h-[40px] rounded-xl border px-2 text-xs font-bold transition ${
              step === item.num
                ? 'border-orange-500 bg-orange-500 text-white'
                : step > item.num
                  ? 'border-teal-300 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-slate-50 text-slate-500'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>}

      {/* Step 1: Student Identity */}
      {step === 1 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-teal-900">
              <BadgeCheck className="h-4 w-4 text-teal-600" />
              ยืนยันตัวตนนิสิต @nu.ac.th (จำลอง)
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-teal-800">
              Prototype / โหมดจำลอง — ไม่ต้องล็อกอินจริง
            </span>
          </div>

          <div>
            <label
              htmlFor="ob-nickname"
              className="mb-1.5 block text-xs font-bold text-slate-900 sm:text-sm"
            >
              ชื่อเล่นที่แสดงบนหัวตัวละคร
            </label>
            <input
              id="ob-nickname"
              type="text"
              value={nickname}
              maxLength={20}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="เช่น ต้นข้าว"
              className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-[16px] font-semibold text-slate-900 focus:border-orange-500 focus:outline-none sm:text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ob-faculty"
                className="mb-1.5 block text-xs font-bold text-slate-900 sm:text-sm"
              >
                คณะ ม.นเรศวร
              </label>
              <select
                id="ob-faculty"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-[16px] font-semibold text-slate-800 sm:text-sm"
              >
                {STUDENT_FACULTIES.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold text-slate-900 sm:text-sm">
                ชั้นปี
              </span>
              <div className="flex flex-wrap gap-1.5">
                {YEAR_OPTIONS.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYear(yr)}
                    aria-pressed={year === yr}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition ${
                      year === yr
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setStep(2);
              }}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-bold text-white shadow hover:bg-orange-600 sm:w-auto"
            >
              <span>ถัดไป: เลือกความสนใจ</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Interests & Today's Goal */}
      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-900 sm:text-sm">
              ความสนใจของคุณ (เลือกได้หลายข้อ เพื่อคำนวณ % เข้ากันได้กับเพื่อน)
            </h3>
            <div className="flex flex-wrap gap-2">
              {HOBBY_TAGS.map((tag) => {
                const selected = hobbies.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleHobby(tag)}
                    aria-pressed={selected}
                    className={`min-h-[42px] rounded-full border px-3.5 text-xs font-bold transition ${
                      selected
                        ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-900 sm:text-sm">
              เป้าหมายหลักวันนี้
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {MATCH_GOALS.map((g) => {
                const active = todayGoal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setTodayGoal(g.id)}
                    aria-pressed={active}
                    className={`min-h-[66px] rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-500'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 sm:text-sm">{g.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-600">{g.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">กิจวัตรของคุณ (เลือกได้หลายข้อ)</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(habits) as (keyof typeof habits)[]).map(id => {
                const selected = discovery.habits.includes(id);
                return (
                  <button key={id} type="button" aria-pressed={selected}
                    className="min-h-11 rounded-full border border-slate-200 px-3 text-xs font-bold aria-pressed:bg-teal-700 aria-pressed:text-white"
                    onClick={() => setDiscovery({ ...discovery, habits: selected
                      ? discovery.habits.filter(h => h !== id) : [...discovery.habits, id] })}>
                    {habits[id]}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <label className="block text-sm font-bold">
            ชอบพบเพื่อนแบบไหน
            <select className="mt-2 block min-h-11 w-full rounded-xl border border-slate-200 px-3 text-base"
              value={discovery.socialStyle}
              onChange={e => setDiscovery({ ...discovery, socialStyle: e.target.value as keyof typeof socialStyles })}>
              {Object.entries(socialStyles).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="flex min-h-11 items-center gap-3 rounded-xl bg-teal-50 p-3 text-sm">
            <input type="checkbox" className="size-5 shrink-0 accent-teal-700"
              checked={discovery.discoverable}
              onChange={e => setDiscovery({ ...discovery, discoverable: e.target.checked })} />
            <span><strong>ให้เพื่อนค้นพบโปรไฟล์เมื่อออนไลน์</strong>
              <small className="block">บันทึกในเครื่องเท่านั้น ต้องยืนยันอีกครั้งในเมนูเพื่อนออนไลน์ก่อนเผยแพร่ ไม่ใช้ตำแหน่ง</small>
            </span>
          </label>
          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel ?? (() => setStep(1))}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{onCancel ? 'ยกเลิก' : 'ย้อนกลับ'}</span>
            </button>
            <button
              type="button"
              onClick={onCancel ? handleFinish : () => setStep(3)}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-orange-500 px-5 text-sm font-bold text-white shadow hover:bg-orange-600"
            >
              <span>{onCancel ? 'บันทึก' : 'ถัดไป: เลือกชุดอวาตาร์'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Live Avatar Preset Picker */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="grid items-center gap-4 md:grid-cols-[220px_minmax(0,1fr)]">
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-gradient-to-b from-sky-50 to-amber-50 p-3">
              <AvatarCanvas
                config={avatarConfig}
                size={185}
                animationClip={previewClip}
                animate
                interactiveLook
              />
              <div className="rounded-full bg-orange-500 px-3 py-0.5 text-xs font-bold text-white">
                {nickname.trim() || 'ต้นข้าว'} · {faculty.replace('คณะ', '')}
              </div>
              <div className="grid w-full grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewClip((prev) => (prev === 'wave' ? 'idle' : 'wave'))
                  }
                  aria-pressed={previewClip === 'wave'}
                  className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold transition ${
                    previewClip === 'wave'
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  โบกมือทักทาย 👋
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewClip((prev) => (prev === 'walk' ? 'idle' : 'walk'))
                  }
                  aria-pressed={previewClip === 'walk'}
                  className={`min-h-[40px] rounded-xl border px-2 text-[11px] font-bold transition ${
                    previewClip === 'walk'
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  ลองเดิน 🚶
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 sm:text-sm">
                เลือกชุดเริ่มต้น ({catalog?.presets.length ?? 2} ชุด) — แต่งเพิ่มทีหลังได้
              </h3>
              <div className="grid gap-2">
                {catalog?.presets.map((preset) => {
                  const active = avatarConfig.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`flex min-h-[58px] items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                        active
                          ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-400'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={`./assets/avatar/${preset.preview}`}
                        alt={preset.label}
                        className="h-12 w-12 shrink-0 rounded-xl border border-slate-100 bg-white object-contain"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                          {preset.label.split(' (')[0]}
                        </div>
                        <div className="truncate text-[11px] text-slate-500">{preset.id}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setStep(2);
              }}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>ย้อนกลับ</span>
            </button>
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-extrabold text-white shadow-md hover:bg-teal-700 active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              <span>เข้าสู่ลาน NU Plaza!</span>
            </button>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
