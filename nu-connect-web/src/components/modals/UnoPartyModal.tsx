import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Megaphone,
  RotateCcw,
  RotateCw,
  Trophy,
} from 'lucide-react';
import type { UnoCard, UnoColor, UnoGameState } from '../../types';
import {
  UNO_COLOR_LABELS,
  UNO_COLORS,
  applyDrawCard,
  applyPlayCard,
  applyShoutUno,
  applyUnoPenalty,
  canPlayCard,
  chooseBotMove,
  createInitialUnoState,
  getCardLabel,
} from '../../utils/unoEngine';
import { ModalShell } from './ModalShell';
import { soundEffects } from '../../services/soundEffects';

interface UnoPartyModalProps {
  unoState: UnoGameState;
  setUnoState: React.Dispatch<React.SetStateAction<UnoGameState>>;
  onClose: () => void;
}

const COLOR_STYLES: Record<UnoColor | 'wild', string> = {
  red: 'bg-rose-500 text-white border-rose-700',
  yellow: 'bg-amber-400 text-slate-950 border-amber-600',
  green: 'bg-emerald-500 text-white border-emerald-700',
  blue: 'bg-sky-500 text-white border-sky-700',
  wild: 'bg-slate-900 text-white border-slate-700',
};

const COLOR_DOT: Record<UnoColor, string> = {
  red: 'bg-rose-500',
  yellow: 'bg-amber-400',
  green: 'bg-emerald-500',
  blue: 'bg-sky-500',
};

export const UnoPartyModal: React.FC<UnoPartyModalProps> = ({
  unoState,
  setUnoState,
  onClose,
}) => {
  const [pendingWildCardId, setPendingWildCardId] = useState<string | null>(null);

  const humanPlayer = unoState.players[0];
  const bots = unoState.players.slice(1);
  const currentPlayer = unoState.players[unoState.currentPlayerIndex];
  const topCard = unoState.discardPile[unoState.discardPile.length - 1];
  const isHumanTurn =
    unoState.status === 'playing' &&
    currentPlayer?.isHuman &&
    unoState.pendingUnoPenaltyPlayerId !== 'human';

  // Bot turn automation
  useEffect(() => {
    if (unoState.status !== 'playing') return;
    if (unoState.pendingUnoPenaltyPlayerId === 'human') return;
    const activePlayer = unoState.players[unoState.currentPlayerIndex];
    if (!activePlayer || activePlayer.isHuman) return;

    const timer = window.setTimeout(() => {
      setUnoState((prev) => {
        if (prev.status !== 'playing') return prev;
        if (prev.pendingUnoPenaltyPlayerId === 'human') return prev;
        const curr = prev.players[prev.currentPlayerIndex];
        if (!curr || curr.isHuman) return prev;
        const move = chooseBotMove(prev);
        if (move.card) {
          return applyPlayCard(prev, curr.id, move.card.id, move.wildColor);
        }
        return applyDrawCard(prev, curr.id);
      });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [
    unoState.currentPlayerIndex,
    unoState.pendingUnoPenaltyPlayerId,
    unoState.players,
    unoState.status,
    unoState.turnCount,
    setUnoState,
  ]);

  // UNO! shout penalty timer if human drops to 1 card without calling UNO
  useEffect(() => {
    if (unoState.status !== 'playing') return;
    if (unoState.pendingUnoPenaltyPlayerId !== 'human') return;

    const timer = window.setTimeout(() => {
      setUnoState((prev) => {
        if (prev.pendingUnoPenaltyPlayerId !== 'human') return prev;
        return applyUnoPenalty(prev, 'human');
      });
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [unoState.pendingUnoPenaltyPlayerId, unoState.status, setUnoState]);

  const handleCardClick = (card: UnoCard) => {
    if (!isHumanTurn || !topCard) return;
    if (!canPlayCard(card, topCard, unoState.activeColor)) return;

    if (card.color === 'wild') {
      soundEffects.playClick();
      setPendingWildCardId(card.id);
      return;
    }
    soundEffects.playCard();
    setUnoState((prev) => {
      const next = applyPlayCard(prev, 'human', card.id);
      if (next.status === 'finished' && next.winnerId === 'human') {
        soundEffects.playSuccess();
      }
      return next;
    });
  };

  const handlePickWildColor = (color: UnoColor) => {
    if (!pendingWildCardId) return;
    const cardId = pendingWildCardId;
    setPendingWildCardId(null);
    soundEffects.playCard();
    setUnoState((prev) => {
      const next = applyPlayCard(prev, 'human', cardId, color);
      if (next.status === 'finished' && next.winnerId === 'human') {
        soundEffects.playSuccess();
      }
      return next;
    });
  };

  const handleRestart = () => {
    soundEffects.playClick();
    setPendingWildCardId(null);
    setUnoState(createInitialUnoState());
  };

  const canShoutUno =
    unoState.status === 'playing' &&
    humanPlayer.hand.length <= 2 &&
    !humanPlayer.saidUno;

  const winner = unoState.winnerId
    ? unoState.players.find((p) => p.id === unoState.winnerId)
    : null;

  return (
    <ModalShell
      title="UNO Party Mini-Game (1 vs 3 บอต มน.)"
      subtitle="จับคู่สีหรือเลข ใช้ Skip / Reverse / +2 / Wild / +4 และอย่าลืมกดตะโกน UNO! ตอนเหลือ 1 ใบ"
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Opponent Bots Row */}
        <div className="grid grid-cols-3 gap-2">
          {bots.map((bot) => {
            const isTurn = currentPlayer?.id === bot.id && unoState.status === 'playing';
            return (
              <div
                key={bot.id}
                className={`rounded-2xl border p-2.5 transition ${
                  isTurn
                    ? 'border-orange-500 bg-orange-50 ring-1 ring-orange-400'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-bold text-slate-900">{bot.name}</span>
                  {bot.hand.length === 1 && (
                    <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      UNO!
                    </span>
                  )}
                </div>
                <p className="truncate text-[10.5px] text-slate-500">{bot.faculty}</p>
                <div className="mt-1.5 flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-800">
                    {bot.hand.length} ใบ
                  </span>
                  {isTurn && (
                    <span className="text-[10.5px] font-bold text-orange-600">กำลังคิด…</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Center Table */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">สีปัจจุบัน:</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-bold text-slate-800">
                <span className={`h-3 w-3 rounded-full ${COLOR_DOT[unoState.activeColor]}`} />
                {UNO_COLOR_LABELS[unoState.activeColor]}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700">
              {unoState.direction === 1 ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 text-teal-600" />
                  <span>ตามเข็ม</span>
                </>
              ) : (
                <>
                  <RotateCw className="h-3.5 w-3.5 -scale-x-100 text-orange-600" />
                  <span>ทวนเข็ม</span>
                </>
              )}
              <span className="text-slate-400">·</span>
              <span>กองจั่ว {unoState.drawPile.length}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 py-2">
            {/* Draw Pile Button */}
            <button
              type="button"
              disabled={!isHumanTurn}
              onClick={() => {
                soundEffects.playCard();
                setUnoState((prev) => applyDrawCard(prev, 'human'));
              }}
              className={`flex h-28 w-20 flex-col items-center justify-center rounded-2xl border-2 border-slate-700 bg-slate-900 text-white shadow-md transition ${
                isHumanTurn
                  ? 'cursor-pointer hover:-translate-y-0.5 hover:bg-slate-800 active:scale-95'
                  : 'cursor-not-allowed opacity-60'
              }`}
            >
              <span className="text-sm font-extrabold tracking-wide text-orange-400">UNO</span>
              <span className="mt-1 text-[11px] font-semibold text-slate-200">จั่ว 1 ใบ</span>
            </button>

            {/* Top Discard Card */}
            {topCard && (
              <div
                className={`flex h-28 w-20 flex-col items-center justify-center rounded-2xl border-2 shadow-lg ${
                  topCard.color === 'wild'
                    ? COLOR_STYLES[unoState.activeColor]
                    : COLOR_STYLES[topCard.color]
                }`}
              >
                <span className="text-[10px] font-bold uppercase opacity-85">
                  {topCard.color === 'wild'
                    ? `Wild · ${UNO_COLOR_LABELS[unoState.activeColor]}`
                    : UNO_COLOR_LABELS[topCard.color]}
                </span>
                <span className="mt-1 text-2xl font-extrabold">{getCardLabel(topCard)}</span>
              </div>
            )}

            {/* Shout UNO Button */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                disabled={!canShoutUno}
                onClick={() => {
                  soundEffects.playWave();
                  setUnoState((prev) => applyShoutUno(prev, 'human'));
                }}
                className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-2xl px-4 text-sm font-extrabold shadow-md transition ${
                  unoState.pendingUnoPenaltyPlayerId === 'human'
                    ? 'animate-bounce bg-rose-600 text-white ring-4 ring-rose-300'
                    : canShoutUno
                      ? 'bg-amber-500 text-white hover:bg-amber-600'
                      : humanPlayer.saidUno
                        ? 'bg-teal-600 text-white'
                        : 'cursor-not-allowed bg-slate-200 text-slate-500'
                }`}
              >
                <Megaphone className="h-4 w-4" />
                <span>{humanPlayer.saidUno ? 'UNO แล้ว!' : 'ตะโกน UNO!'}</span>
              </button>
              <span className="text-[10.5px] font-medium text-slate-600">
                {unoState.pendingUnoPenaltyPlayerId === 'human'
                  ? 'กดภายใน 3.5 วิ ไม่งั้นโดน +2!'
                  : 'กดได้เมื่อเหลือ ≤ 2 ใบ'}
              </span>
            </div>
          </div>

          <p
            aria-live="polite"
            className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-white/85 px-3 py-2 text-center text-xs font-semibold text-slate-800"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-orange-500" />
            <span>{unoState.lastActionText}</span>
          </p>
        </div>

        {/* Wild Color Picker */}
        {pendingWildCardId && (
          <div className="rounded-2xl border border-orange-300 bg-orange-50 p-3 text-center">
            <p className="mb-2 text-xs font-bold text-slate-900">เลือกสีสำหรับการ์ด Wild / +4</p>
            <div className="grid grid-cols-4 gap-2">
              {UNO_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handlePickWildColor(color)}
                  className={`min-h-[42px] rounded-xl border-2 text-xs font-extrabold shadow-xs ${COLOR_STYLES[color]}`}
                >
                  {UNO_COLOR_LABELS[color]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Win/Loss Banner */}
        {unoState.status === 'finished' && winner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-7 w-7 text-amber-500" />
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {winner.isHuman ? 'ยินดีด้วย! คุณชนะ UNO Party!' : `${winner.name} ชนะรอบนี้`}
                </h3>
                <p className="text-xs text-slate-600">เล่นจบใน {unoState.turnCount} ตา</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-orange-500 px-4 text-xs font-bold text-white shadow hover:bg-orange-600"
            >
              <RotateCcw className="h-4 w-4" />
              <span>เล่นรอบใหม่</span>
            </button>
          </div>
        )}

        {/* Human Hand */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 sm:text-sm">
              การ์ดในมือของคุณ ({humanPlayer.hand.length} ใบ) ·{' '}
              {isHumanTurn ? (
                <span className="text-teal-700">ตาของคุณ!</span>
              ) : (
                <span className="text-slate-500">รอตา {currentPlayer?.name}</span>
              )}
            </h3>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>เริ่มใหม่</span>
            </button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 pt-1">
            {humanPlayer.hand.map((card) => {
              const playable =
                isHumanTurn && topCard && canPlayCard(card, topCard, unoState.activeColor);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!playable}
                  onClick={() => handleCardClick(card)}
                  className={`flex h-24 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-2 font-extrabold shadow-sm transition ${
                    COLOR_STYLES[card.color]
                  } ${
                    playable
                      ? 'cursor-pointer ring-2 ring-orange-300 ring-offset-1 hover:-translate-y-1.5'
                      : 'cursor-not-allowed opacity-45'
                  }`}
                >
                  <span className="text-[10px] font-semibold opacity-90">
                    {card.color === 'wild' ? 'WILD' : UNO_COLOR_LABELS[card.color]}
                  </span>
                  <span className="mt-1 text-lg">{getCardLabel(card)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
