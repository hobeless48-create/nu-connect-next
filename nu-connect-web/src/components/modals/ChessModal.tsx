import React, { useEffect, useMemo, useState } from 'react';
import { Crown, RotateCcw, Trophy, Undo2 } from 'lucide-react';
import type {
  ChessGameState,
  ChessMove,
  ChessPiece,
  ChessPieceType,
  ChessSquare,
} from '../../types';
import {
  applyChessMove,
  chooseChessBotMove,
  createInitialChessState,
  getLegalMovesForSquare,
} from '../../utils/chessEngine';
import { soundEffects } from '../../services/soundEffects';
import { ModalShell } from './ModalShell';

interface ChessModalProps {
  chessState: ChessGameState;
  setChessState: React.Dispatch<React.SetStateAction<ChessGameState>>;
  chessHistory: ChessGameState[];
  setChessHistory: React.Dispatch<React.SetStateAction<ChessGameState[]>>;
  onClose: () => void;
}

const PIECE_UNICODE: Record<'w' | 'b', Record<ChessPieceType, string>> = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' },
};

const PROMOTION_CHOICES: Array<{ type: Exclude<ChessPieceType, 'K' | 'P'>; label: string }> = [
  { type: 'Q', label: 'ควีน (Q)' },
  { type: 'R', label: 'เรือ (R)' },
  { type: 'B', label: 'บิชอป (B)' },
  { type: 'N', label: 'ม้า (N)' },
];

export const ChessModal: React.FC<ChessModalProps> = ({
  chessState,
  setChessState,
  chessHistory,
  setChessHistory,
  onClose,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<ChessSquare | null>(null);
  const [pendingPromotionMove, setPendingPromotionMove] = useState<ChessMove | null>(null);

  const isHumanTurn =
    chessState.turn === 'w' &&
    (chessState.status === 'playing' || chessState.status === 'check');

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare || !isHumanTurn) return [];
    return getLegalMovesForSquare(chessState, selectedSquare.row, selectedSquare.col);
  }, [chessState, isHumanTurn, selectedSquare]);

  // Bot turn automation (Black)
  useEffect(() => {
    if (chessState.turn !== 'b') return;
    if (chessState.status !== 'playing' && chessState.status !== 'check') return;

    const timer = window.setTimeout(() => {
      const botMove = chooseChessBotMove(chessState);
      if (!botMove) return;
      setChessHistory((prev) => [...prev, chessState]);
      setChessState(applyChessMove(chessState, botMove));
      setSelectedSquare(null);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [chessState, setChessHistory, setChessState]);

  const executeHumanMove = (move: ChessMove) => {
    const nextState = applyChessMove(chessState, move);
    soundEffects.playChessMove(Boolean(move.isCapture));
    if (nextState.status === 'checkmate' && nextState.winner === 'w') {
      soundEffects.playSuccess();
    }
    setChessHistory((prev) => [...prev, chessState]);
    setChessState(nextState);
    setSelectedSquare(null);
    setPendingPromotionMove(null);
  };

  const handleSquareClick = (row: number, col: number) => {
    if (!isHumanTurn || pendingPromotionMove) return;

    const matchingMoves = legalMovesForSelected.filter(
      (m) => m.to.row === row && m.to.col === col
    );

    if (matchingMoves.length > 0) {
      if (matchingMoves.some((m) => m.promotion)) {
        setPendingPromotionMove(matchingMoves[0]);
        return;
      }
      executeHumanMove(matchingMoves[0]);
      return;
    }

    const clickedPiece = chessState.board[row][col];
    if (clickedPiece && clickedPiece.color === 'w') {
      if (selectedSquare?.row === row && selectedSquare?.col === col) {
        setSelectedSquare(null);
      } else {
        setSelectedSquare({ row, col });
      }
    } else {
      setSelectedSquare(null);
    }
  };

  const handlePickPromotion = (promoType: Exclude<ChessPieceType, 'K' | 'P'>) => {
    if (!pendingPromotionMove) return;
    executeHumanMove({ ...pendingPromotionMove, promotion: promoType });
  };

  const handleUndo = () => {
    if (chessHistory.length === 0) return;
    // Revert back to the most recent state where it was white's turn
    const nextHist = [...chessHistory];
    let restored = nextHist.pop();
    while (restored && restored.turn !== 'w' && nextHist.length > 0) {
      restored = nextHist.pop();
    }
    if (restored) {
      setChessHistory(nextHist);
      setChessState(restored);
      setSelectedSquare(null);
      setPendingPromotionMove(null);
    }
  };

  const handleReset = () => {
    setChessHistory([]);
    setChessState(createInitialChessState());
    setSelectedSquare(null);
    setPendingPromotionMove(null);
  };

  const renderCaptured = (pieces: ChessPiece[]) => {
    if (pieces.length === 0) return <span className="text-slate-400">ยังไม่มี</span>;
    return pieces.map((p, idx) => (
      <span key={`${p.type}-${idx}`} className="text-base leading-none">
        {PIECE_UNICODE[p.color][p.type]}
      </span>
    ));
  };

  const isGameOver =
    chessState.status === 'checkmate' ||
    chessState.status === 'stalemate' ||
    chessState.status === 'draw';

  return (
    <ModalShell
      title="หมากรุกสากล 8×8 (NU Chess Club)"
      subtitle="ผู้เล่น (ฝ่ายขาว) vs บอตนิสิต มน. (ฝ่ายดำ) · รองรับเข้าป้อม กินผ่าน โปรโมตเบี้ย และย้อนตา"
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* 8x8 Board */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[360px] overflow-hidden rounded-2xl border-2 border-slate-800 shadow-md">
            <div className="grid grid-cols-8">
              {chessState.board.map((rowArr, r) =>
                rowArr.map((piece, c) => {
                  const isLight = (r + c) % 2 === 0;
                  const isSelected =
                    selectedSquare?.row === r && selectedSquare?.col === c;
                  const isTarget = legalMovesForSelected.some(
                    (m) => m.to.row === r && m.to.col === c
                  );
                  const isLastMove =
                    (chessState.lastMove?.from.row === r &&
                      chessState.lastMove?.from.col === c) ||
                    (chessState.lastMove?.to.row === r &&
                      chessState.lastMove?.to.col === c);
                  const isCheckedKing =
                    (chessState.status === 'check' || chessState.status === 'checkmate') &&
                    piece?.type === 'K' &&
                    piece.color === chessState.turn;

                  let bgClass = isLight ? 'bg-amber-100' : 'bg-amber-700/80';
                  if (isLastMove) bgClass = isLight ? 'bg-yellow-200' : 'bg-amber-500';
                  if (isSelected) bgClass = 'bg-teal-400';
                  if (isCheckedKing) bgClass = 'bg-rose-500';

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleSquareClick(r, c)}
                      aria-label={`ช่อง ${String.fromCharCode(97 + c)}${8 - r}`}
                      className={`relative flex aspect-square items-center justify-center text-2xl leading-none select-none transition sm:text-3xl ${bgClass}`}
                    >
                      {piece && (
                        <span
                          className={
                            piece.color === 'w'
                              ? 'text-white drop-shadow-[0_1.5px_1.5px_rgba(15,23,42,0.95)]'
                              : 'text-slate-950 drop-shadow-[0_1px_0.5px_rgba(255,255,255,0.45)]'
                          }
                        >
                          {PIECE_UNICODE[piece.color][piece.type]}
                        </span>
                      )}

                      {isTarget && !piece && (
                        <span className="h-3 w-3 rounded-full bg-teal-600/75" />
                      )}
                      {isTarget && piece && (
                        <span className="pointer-events-none absolute inset-0.5 rounded-full border-2 border-rose-600" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Pawn Promotion Picker */}
          {pendingPromotionMove && (
            <div className="mt-3 w-full max-w-[360px] rounded-2xl border border-orange-300 bg-orange-50 p-3 text-center">
              <p className="mb-2 text-xs font-bold text-slate-900">
                โปรโมตเบี้ย! เลือกหมากที่ต้องการเปลี่ยน:
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {PROMOTION_CHOICES.map((ch) => (
                  <button
                    key={ch.type}
                    type="button"
                    onClick={() => handlePickPromotion(ch.type)}
                    className="min-h-[44px] rounded-xl border border-orange-200 bg-white text-xs font-bold text-slate-900 hover:bg-orange-500 hover:text-white"
                  >
                    {PIECE_UNICODE.w[ch.type]} {ch.type}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Status & Controls */}
        <div className="flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div
              className={`rounded-2xl border p-3.5 ${
                isGameOver
                  ? 'border-amber-300 bg-amber-50'
                  : chessState.status === 'check'
                    ? 'border-rose-300 bg-rose-50'
                    : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 sm:text-sm">
                  {isGameOver ? (
                    <Trophy className="h-4 w-4 text-amber-500" />
                  ) : (
                    <Crown className="h-4 w-4 text-indigo-600" />
                  )}
                  <span>
                    {chessState.turn === 'w' ? 'ตาของคุณ (ฝ่ายขาว)' : 'บอตนิสิต มน. (ฝ่ายดำ) กำลังคิด…'}
                  </span>
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                  ตาที่ {chessState.fullMoveNumber}
                </span>
              </div>
              <p className="mt-1.5 text-xs font-semibold text-slate-700">
                {chessState.lastActionText}
              </p>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-700">หมากที่ฝ่ายขาวกินได้:</span>
                <span className="flex flex-wrap gap-1">{renderCaptured(chessState.capturedByWhite)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-700">หมากที่ฝ่ายดำกินได้:</span>
                <span className="flex flex-wrap gap-1">{renderCaptured(chessState.capturedByBlack)}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3">
              <div className="mb-1.5 text-xs font-bold text-slate-800">
                บันทึกตาเดิน ({chessState.moveNotations.length} ตา)
              </div>
              <div className="max-h-28 overflow-y-auto font-mono text-xs text-slate-600">
                {chessState.moveNotations.length === 0
                  ? 'แตะหมากฝ่ายขาวเพื่อดูช่องที่เดินได้'
                  : chessState.moveNotations.join('  ')}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={chessHistory.length === 0 || chessState.turn === 'b'}
              onClick={handleUndo}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-45"
            >
              <Undo2 className="h-4 w-4" />
              <span>ย้อนตา (Undo)</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-3 text-xs font-bold text-white shadow hover:bg-orange-600"
            >
              <RotateCcw className="h-4 w-4" />
              <span>เริ่มกระดานใหม่</span>
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
};
