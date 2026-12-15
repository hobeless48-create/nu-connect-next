import React, { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Flag,
  MapPin,
  ShieldAlert,
  VolumeX,
} from 'lucide-react';
import type { NpcStudent, SafetyRecord } from '../../types';
import { MOCK_NPCS, SAFETY_PUBLIC_SPOTS } from '../../data/mockCampusData';
import { soundEffects } from '../../services/soundEffects';
import { AvatarCanvas } from '../AvatarCanvas';
import { ModalShell } from './ModalShell';

interface SafetyModalProps {
  initialTargetNpc: NpcStudent | null;
  safetyRecord: SafetyRecord;
  onToggleBlockNpc: (npcId: string) => void;
  onToggleMuteNpc: (npcId: string) => void;
  onSubmitReport: (targetId: string, targetName: string, reason: string, detail: string) => void;
  onClose: () => void;
}

const REPORT_REASONS = [
  'ใช้ถ้อยคำไม่สุภาพ / ก่อกวนในแชต',
  'ชักชวนออกนอกพื้นที่สาธารณะอย่างน่าสงสัย',
  'สแปมข้อความหรือโฆษณา',
  'อื่นๆ (ต้องการให้แอดมินตรวจสอบ)',
] as const;

export const SafetyModal: React.FC<SafetyModalProps> = ({
  initialTargetNpc,
  safetyRecord,
  onToggleBlockNpc,
  onToggleMuteNpc,
  onSubmitReport,
  onClose,
}) => {
  const [selectedNpcId, setSelectedNpcId] = useState<string>(
    initialTargetNpc?.id ?? MOCK_NPCS[0].id
  );
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [detail, setDetail] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const selectedNpc = MOCK_NPCS.find((n) => n.id === selectedNpcId) ?? MOCK_NPCS[0];
  const isBlocked = safetyRecord.blockedNpcIds.includes(selectedNpc.id);
  const isMuted = safetyRecord.mutedNpcIds.includes(selectedNpc.id);

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundEffects.playSuccess();
    onSubmitReport(selectedNpc.id, selectedNpc.name, reason, detail.trim());
    setDetail('');
    setSubmittedNotice(`บันทึกรายงานจำลองต่อ "${selectedNpc.name}" แล้ว (ข้อมูลจำลองในเครื่อง)`);
  };

  return (
    <ModalShell
      title="ศูนย์ความปลอดภัย & การจัดการผู้ใช้ (Safety & Moderation)"
      subtitle="จำลองการ Report / Block / Mute และแนวทางนัดพบอย่างปลอดภัยใน ม.นเรศวร"
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <div className="grid gap-5 md:grid-cols-2">
        {/* Left: Target NPC controls */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="safety-npc-select"
              className="mb-1.5 block text-xs font-bold text-slate-900 sm:text-sm"
            >
              เลือกผู้เล่น / NPC ตัวอย่างที่ต้องการจัดการ
            </label>
            <select
              id="safety-npc-select"
              value={selectedNpc.id}
              onChange={(e) => {
                setSelectedNpcId(e.target.value);
                setSubmittedNotice(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 text-[16px] font-semibold text-slate-800 sm:text-sm"
            >
              {MOCK_NPCS.map((npc) => (
                <option key={npc.id} value={npc.id}>
                  {npc.name} — {npc.faculty}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <AvatarCanvas config={selectedNpc.avatar} size={68} className="shrink-0 rounded-xl bg-white" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900">{selectedNpc.name}</div>
              <div className="text-xs text-slate-600">
                {selectedNpc.faculty} · {selectedNpc.year}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onToggleMuteNpc(selectedNpc.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                    isMuted
                      ? 'border-amber-400 bg-amber-100 text-amber-900'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <VolumeX className="h-4 w-4" />
                  <span>{isMuted ? 'เลิกปิดเสียง (Muted)' : 'ปิดเสียง (Mute)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBlockNpc(selectedNpc.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                    isBlocked
                      ? 'border-red-400 bg-red-600 text-white'
                      : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  <Ban className="h-4 w-4" />
                  <span>{isBlocked ? 'ปลดบล็อก (Blocked)' : 'บล็อก (Block)'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Report Form */}
          <form onSubmit={handleReportSubmit} className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 sm:text-sm">
              <Flag className="h-4 w-4 text-rose-500" />
              <span>รายงานพฤติกรรมไม่เหมาะสม (จำลอง)</span>
            </div>

            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-[16px] font-medium text-slate-800 sm:text-xs"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <textarea
              rows={2}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-[16px] text-slate-800 focus:border-orange-500 focus:outline-none sm:text-xs"
            />

            <button
              type="submit"
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Flag className="h-4 w-4" />
              <span>ส่งรายงานจำลอง</span>
            </button>

            {submittedNotice && (
              <p className="flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                <span>{submittedNotice}</span>
              </p>
            )}
          </form>
        </div>

        {/* Right: NU Public Meeting Guidelines */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-teal-200 bg-teal-50/75 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-teal-950">
              <ShieldAlert className="h-5 w-5 text-teal-700" />
              <span>แนวทางนัดเจออย่างปลอดภัยใน ม.นเรศวร</span>
            </div>
            <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
              {SAFETY_PUBLIC_SPOTS.map((spot) => (
                <li key={spot} className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                  <span>{spot}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-xl bg-white/85 p-2.5 text-[11.5px] font-medium text-slate-600">
              หลีกเลี่ยงการนัดพบในพื้นที่เปลี่ยวหรือหอพักส่วนตัวในการพบกันครั้งแรก
              และแจ้งเพื่อนสนิทไว้ล่วงหน้าเสมอ
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <h4 className="font-bold text-slate-900">ประวัติการจัดการในเซสชันนี้</h4>
            <div className="mt-2 space-y-1 text-slate-600">
              <p>ปิดเสียง (Mute): {safetyRecord.mutedNpcIds.length} คน</p>
              <p>บล็อก (Block): {safetyRecord.blockedNpcIds.length} คน</p>
              <p>รายงานที่ส่ง (Report): {safetyRecord.reports.length} รายการ</p>
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
