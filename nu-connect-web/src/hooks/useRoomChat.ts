import { useCallback, useEffect, useReducer, useState, type RefObject } from 'react';
import { CAMPUS_ROOMS, INITIAL_CHAT_MESSAGES, roomById } from '../data/mockCampusData';
import { MockRealtimeAdapter, type RealtimeAdapter } from '../services/realtimeAdapter';
import { soundEffects } from '../services/soundEffects';
import type { ChatMessage, RoomId } from '../types';

type History = Partial<Record<RoomId, ChatMessage[]>>;
const HISTORY_LIMIT = 36;
const EMPTY_MESSAGES: ChatMessage[] = [];

function append(history: History, message: ChatMessage): History {
  const room = message.roomId;
  if (!room || !roomById.has(room)) return history;
  const previous = history[room] ?? EMPTY_MESSAGES;
  return { ...history, [room]: [...previous.slice(1 - HISTORY_LIMIT), message] };
}

export function useRoomChat(
  nickname: string,
  realtimeRef: RefObject<RealtimeAdapter | null>,
  spawnReaction: (emoji: string, actor: string, broadcast: boolean, sound: boolean) => void,
  showPlayerSpeech: (text: string) => void
) {
  const [currentRoomId, setCurrentRoomId] = useState<RoomId>('nu_plaza');
  const [unlockedRoomIds, setUnlockedRoomIds] = useState<RoomId[]>(() =>
    CAMPUS_ROOMS.filter(room => !room.isPrivate).map(room => room.id)
  );

  const currentRoom = roomById.get(currentRoomId) ?? CAMPUS_ROOMS[0];
  const [history, appendMessage] = useReducer(append, INITIAL_CHAT_MESSAGES,
    messages => messages.reduce<History>(append, {}));
  const chatMessages = history[currentRoomId] ?? EMPTY_MESSAGES;

  // Connect MockRealtimeAdapter (with local BroadcastChannel multi-tab sync)
  useEffect(() => {
    const adapter = new MockRealtimeAdapter();
    realtimeRef.current = adapter;
    adapter.connect({
      onChatMessage: (message) => {
        if (message.roomId && unlockedRoomIds.includes(message.roomId)) appendMessage(message);
      },
      onPlayerPosition: () => {
        // Hook for syncing presence across clients
      },
      onRemoteRoomChange: (senderName, roomId) => {
        const room = roomById.get(roomId);
        if (!room || !unlockedRoomIds.includes(roomId)) return;
        appendMessage({
          id: `msg_tab_${Date.now()}`,
          senderId: 'system',
          senderName: 'ซิงก์ข้ามแท็บ',
          text: `${senderName} ย้ายไปที่ห้อง "${room.name}"`,
          timestamp: Date.now(),
          isSystem: true,
          isMock: true,
          roomId,
        });
      },
      onRemoteReaction: (actorId, emoji) => {
        spawnReaction(emoji, actorId, false, false);
      },
    });
    return () => {
      adapter.disconnect();
      realtimeRef.current = null;
    };
  }, [realtimeRef, spawnReaction, unlockedRoomIds]);

  const handleSwitchRoom = useCallback(
    (roomId: RoomId, password?: string): { ok: boolean; error?: string } => {
      const room = roomById.get(roomId);
      if (!room) return { ok: false, error: 'ไม่พบห้องที่เลือก' };

      if (room.isPrivate && !unlockedRoomIds.includes(room.id)) {
        const cleanPass = (password ?? '').trim();
        if (cleanPass.toUpperCase() !== (room.password ?? '').toUpperCase()) {
          soundEffects.playClick();
          return {
            ok: false,
            error: `รหัสห้องไม่ถูกต้อง (${room.passwordHint ?? 'ลองใหม่อีกครั้ง'})`,
          };
        }
        setUnlockedRoomIds((prev) => (prev.includes(room.id) ? prev : [...prev, room.id]));
      }

      setCurrentRoomId(room.id);
      appendMessage({
        id: `msg_room_${Date.now()}`,
        senderId: 'system',
        senderName: 'ระบบห้อง',
        text: `ย้ายเข้าสู่ "${room.name}" เรียบร้อย (${room.occupancy}/${room.maxCapacity} คน)`,
        timestamp: Date.now(),
        isSystem: true,
        isMock: true,
        roomId: room.id,
      });
      realtimeRef.current?.broadcastRoomSwitch(nickname, room.id);
      showPlayerSpeech(`เข้าห้อง ${room.shortName} แล้ว!`);
      soundEffects.playSuccess();
      return { ok: true };
    },
    [realtimeRef, nickname, showPlayerSpeech, unlockedRoomIds]
  );

  return { currentRoom, currentRoomId, unlockedRoomIds, chatMessages, appendMessage, handleSwitchRoom };
}
