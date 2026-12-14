import type { ChatMessage, Point2D, RoomId } from '../types';

export interface RealtimeStateHandlers {
  onChatMessage: (msg: ChatMessage) => void;
  onPlayerPosition: (playerId: string, pos: Point2D) => void;
  onRemoteRoomChange?: (senderName: string, roomId: RoomId) => void;
  onRemoteReaction?: (actorId: string, emoji: string) => void;
}

type BroadcastPacket =
  | { type: 'chat'; payload: ChatMessage }
  | { type: 'presence'; payload: { playerId: string; pos: Point2D } }
  | { type: 'room_switch'; payload: { senderName: string; roomId: RoomId } }
  | { type: 'reaction'; payload: { actorId: string; emoji: string } };

/**
 * Abstraction layer for real-time Plaza Presence, Chat Broadcast, and Room events.
 * Uses local BroadcastChannel('nu-connect-demo') for multi-tab testing without a backend,
 * and can be swapped with a Supabase Realtime channel (`supabase.channel(...)`) without UI changes.
 */
export interface RealtimeAdapter {
  readonly mode: 'mock' | 'supabase';
  connect: (handlers: RealtimeStateHandlers) => void;
  disconnect: () => void;
  sendChatMessage: (senderId: string, senderName: string, text: string, roomId?: RoomId) => void;
  broadcastPosition: (playerId: string, pos: Point2D) => void;
  broadcastRoomSwitch: (senderName: string, roomId: RoomId) => void;
  broadcastReaction: (actorId: string, emoji: string) => void;
}

const CHANNEL_NAME = 'nu-connect-demo';

export class MockRealtimeAdapter implements RealtimeAdapter {
  public readonly mode = 'mock' as const;
  private handlers: RealtimeStateHandlers | null = null;
  private lastKnownPosition: Point2D | null = null;
  private channel: BroadcastChannel | null = null;
  private readonly instanceId = Math.random().toString(36).slice(2, 8);

  connect(handlers: RealtimeStateHandlers): void {
    this.handlers = handlers;

    if (typeof BroadcastChannel !== 'undefined') {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (event: MessageEvent<BroadcastPacket & { origin?: string }>) => {
          const data = event.data;
          if (!data || data.origin === this.instanceId || !this.handlers) return;

          if (data.type === 'chat') {
            this.handlers.onChatMessage(data.payload);
          } else if (data.type === 'presence') {
            this.handlers.onPlayerPosition(data.payload.playerId, data.payload.pos);
          } else if (data.type === 'room_switch') {
            this.handlers.onRemoteRoomChange?.(data.payload.senderName, data.payload.roomId);
          } else if (data.type === 'reaction') {
            this.handlers.onRemoteReaction?.(data.payload.actorId, data.payload.emoji);
          }
        };
      } catch {
        this.channel = null;
      }
    }
  }

  disconnect(): void {
    this.handlers = null;
    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // Ignore close failures
      }
      this.channel = null;
    }
  }

  private postPacket(packet: BroadcastPacket): void {
    if (!this.channel) return;
    try {
      this.channel.postMessage({ ...packet, origin: this.instanceId });
    } catch {
      // Ignore postMessage failures
    }
  }

  sendChatMessage(senderId: string, senderName: string, text: string, roomId?: RoomId): void {
    const trimmed = text.trim();
    if (!trimmed || !this.handlers) return;

    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId,
      senderName,
      text: trimmed,
      timestamp: Date.now(),
      isMock: true,
      roomId,
    };
    this.handlers.onChatMessage(message);
    this.postPacket({ type: 'chat', payload: message });
  }

  broadcastPosition(playerId: string, pos: Point2D): void {
    this.lastKnownPosition = { ...pos };
    if (this.handlers) {
      this.handlers.onPlayerPosition(playerId, this.lastKnownPosition);
    }
    this.postPacket({
      type: 'presence',
      payload: { playerId, pos: this.lastKnownPosition },
    });
  }

  broadcastRoomSwitch(senderName: string, roomId: RoomId): void {
    this.postPacket({
      type: 'room_switch',
      payload: { senderName, roomId },
    });
  }

  broadcastReaction(actorId: string, emoji: string): void {
    this.postPacket({
      type: 'reaction',
      payload: { actorId, emoji },
    });
  }
}
