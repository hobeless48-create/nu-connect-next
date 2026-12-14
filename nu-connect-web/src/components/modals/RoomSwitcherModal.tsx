import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  DoorOpen,
  Gamepad2,
  KeyRound,
  Lock,
  Users,
} from 'lucide-react';
import type { CampusRoom, RoomId } from '../../types';
import { soundEffects } from '../../services/soundEffects';
import { ModalShell } from './ModalShell';

interface RoomSwitcherModalProps {
  rooms: CampusRoom[];
  currentRoomId: RoomId;
  unlockedRoomIds: RoomId[];
  onSwitchRoom: (roomId: RoomId, password?: string) => { ok: boolean; error?: string };
  onOpenChess: () => void;
  onOpenUno: () => void;
  onClose: () => void;
}

export const RoomSwitcherModal: React.FC<RoomSwitcherModalProps> = ({
  rooms,
  currentRoomId,
  unlockedRoomIds,
  onSwitchRoom,
  onOpenChess,
  onOpenUno,
  onClose,
}) => {
  const [passwordPromptRoomId, setPasswordPromptRoomId] = useState<RoomId | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRoomClick = (room: CampusRoom) => {
    setErrorMsg(null);
    if (room.isPrivate && !unlockedRoomIds.includes(room.id)) {
      setPasswordPromptRoomId(room.id);
      setPasswordInput('');
      return;
    }
    const res = onSwitchRoom(room.id);
    if (res.ok) {
      setPasswordPromptRoomId(null);
      if (room.id !== 'boardgame_club') onClose();
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordPromptRoomId) return;
    const res = onSwitchRoom(passwordPromptRoomId, passwordInput);
    if (res.ok) {
      soundEffects.playSuccess();
      setErrorMsg(null);
      setPasswordPromptRoomId(null);
    } else {
      soundEffects.playClick();
      setErrorMsg(res.error || 'รหัสห้องไม่ถูกต้อง');
    }
  };

  const lockedRoom = rooms.find((r) => r.id === passwordPromptRoomId);

  return (
    <ModalShell
      title="สลับห้อง & ห้องชมรม (Rooms)"
      subtitle="เลือกโซนจำลอง (20–30 คน/ห้อง) หรือเข้าห้องชมรมบอร์ดเกมด้วยรหัสผ่าน"
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="space-y-2.5">
          {rooms.map((room) => {
            const isCurrent = room.id === currentRoomId;
            const isUnlocked = !room.isPrivate || unlockedRoomIds.includes(room.id);
            return (
              <div
                key={room.id}
                className={`rounded-2xl border p-3.5 transition ${
                  isCurrent
                    ? 'border-teal-600 bg-teal-50/75 ring-1 ring-teal-500'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{room.name}</h3>
                      {room.isPrivate && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                          <Lock className="h-3 w-3" />
                          {isUnlocked ? 'ปลดล็อกแล้ว' : 'ต้องใส่รหัส'}
                        </span>
                      )}
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[11px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" />
                          กำลังอยู่ในห้องนี้
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{room.subtitle}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 tabular-nums">
                      <Users className="h-3.5 w-3.5 text-teal-600" />
                      {room.occupancy}/{room.maxCapacity}
                    </span>

                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => handleRoomClick(room)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition ${
                        isCurrent
                          ? 'cursor-default bg-slate-200 text-slate-500'
                          : 'bg-orange-500 text-white shadow hover:bg-orange-600 active:scale-95'
                      }`}
                    >
                      <DoorOpen className="h-4 w-4" />
                      <span>{isUnlocked ? 'เข้าห้องนี้' : 'ใส่รหัสเข้าห้อง'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Password Gate for Private Club Room */}
        {lockedRoom && (
          <form
            onSubmit={handlePasswordSubmit}
            className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-950 sm:text-sm">
                <KeyRound className="h-4 w-4 text-indigo-600" />
                <span>กรอกรหัสเข้า {lockedRoom.name}</span>
              </div>
              {lockedRoom.passwordHint && (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  {lockedRoom.passwordHint}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="ใส่รหัสห้องชมรม (เช่น NU2026)"
                className="min-h-[44px] flex-1 rounded-xl border border-indigo-200 bg-white px-3 text-[16px] font-bold text-slate-900 focus:border-indigo-500 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-indigo-600 px-5 text-xs font-bold text-white shadow hover:bg-indigo-700"
              >
                ยืนยันรหัสห้อง
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        )}

        {/* Quick Club Game Shortcuts */}
        {currentRoomId === 'boardgame_club' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 p-3.5">
            <span className="text-xs font-bold text-indigo-950">
              กิจกรรมในห้องชมรมบอร์ดเกม:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenUno}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white hover:bg-amber-600"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>เล่น UNO Party</span>
              </button>
              <button
                type="button"
                onClick={onOpenChess}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Crown className="h-4 w-4" />
                <span>เปิดกระดานหมากรุก 8×8</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
};
