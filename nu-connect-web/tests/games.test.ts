import { expect, it } from 'vitest';
import { applyPlayCard, createInitialUnoState, applyDrawCard, applyUnoPenalty, applyShoutUno, chooseBotMove } from '../src/utils/unoEngine';
import { getAllLegalMoves, createInitialChessState, applyChessMove, chooseChessBotMove } from '../src/utils/chessEngine';

it.each([['draw2', 2], ['wild4', 4]] as const)('applies a final %s before declaring victory', (value, count) => {
  const state = createInitialUnoState();
  const human = state.players[0]!;
  human.hand = [{ id: 'last', color: count === 2 ? state.activeColor : 'wild', value }];
  const result = applyPlayCard(state, human.id, 'last', 'blue');
  expect(result.winnerId).toBe(human.id);
  expect(result.players[1]?.hand).toHaveLength(7 + count);
  expect(result.drawPile).toHaveLength(state.drawPile.length - count);
  expect(state.players[1]?.hand).toHaveLength(7);
});

it('deals 108 unique cards and recycles discards without drawing the top card', () => {
  const state = createInitialUnoState();
  const cards = [...state.drawPile, ...state.discardPile, ...state.players.flatMap(p => p.hand)];
  expect(new Set(cards.map(c => c.id)).size).toBe(108);
  const recycled = applyDrawCard({ ...state, drawPile: [], discardPile: [...state.drawPile, ...state.discardPile] }, 'human');
  expect(recycled.discardPile).toEqual(state.discardPile);
  expect(recycled.players[0]?.hand).toHaveLength(8);
  expect(chooseBotMove(recycled).wildColor).toBeTruthy();
});

it('allows the player to avoid a two-card penalty by calling UNO', () => {
  const state = createInitialUnoState();
  state.players[0]!.hand = [{ id: 'one', color: 'wild', value: 'wild' }, { id: 'two', color: 'blue', value: '2' }];
  const pending = applyPlayCard(state, 'human', 'one', 'red');
  expect(pending.pendingUnoPenaltyPlayerId).toBe('human');
  expect(applyUnoPenalty(pending, 'human').players[0]?.hand).toHaveLength(3);
  const called = applyShoutUno(pending, 'human');
  expect(applyUnoPenalty(called, 'human')).toBe(called);
});

function play(sequence: string) {
  let state = createInitialChessState();
  for (const notation of sequence.split(' ')) {
    const move = getAllLegalMoves(state).find(({from, to}) =>
      [from, to].map(s => String.fromCharCode(97 + s.col) + (8 - s.row)).join('') === notation);
    if (!move) throw Error('Illegal move ' + notation);
    state = applyChessMove(state, move);
  }
  return state;
}

it('detects checkmate and stops play', () => {
  expect(getAllLegalMoves(createInitialChessState())).toHaveLength(20);
  const state = play('f2f3 e7e5 g2g4 d8h4');
  expect(state.status).toBe('checkmate');
  expect(chooseChessBotMove(state)).toBeNull();
});

it('handles en passant and castling', () => {
  const capture = play('e2e4 a7a6 e4e5 d7d5 e5d6');
  expect(capture.capturedByWhite).toEqual([{type: 'P', color: 'b'}]);
  expect(capture.board[3]?.[3]).toBeNull();
  const castle = play('e2e4 e7e5 g1f3 b8c6 f1e2 g8f6 e1g1');
  expect(castle.board[7]?.[5]?.type).toBe('R');
  expect(castle.castling.wK).toBe(false);
  expect(getAllLegalMoves(castle)).toContainEqual(chooseChessBotMove(castle));
});

it.each(['skip', 'reverse', 'draw2', 'wild4'] as const)('resolves %s during play in reverse order', value => {
  const state = createInitialUnoState();
  state.direction = -1;
  state.players[0]!.hand = [
    { id: 'action', color: value === 'wild4' ? 'wild' : state.activeColor, value },
    ...state.players[0]!.hand,
  ];
  const result = applyPlayCard(state, 'human', 'action', 'green');
  expect(result.currentPlayerIndex).toBe(value === 'reverse' ? 1 : 2);
  const penalty = value === 'draw2' ? 2 : value === 'wild4' ? 4 : 0;
  expect(result.players[3]?.hand).toHaveLength(7 + penalty);
  if (penalty) expect(result.lastActionText).toContain('+' + penalty);
});

it('waits for a wild color and rejects out-of-turn actions', () => {
  const state = createInitialUnoState();
  state.players[0]!.hand = [{ id: 'wild', color: 'wild', value: 'wild' }];
  expect(applyDrawCard(state, 'bot_ton')).toBe(state);
  expect(applyPlayCard(state, 'bot_ton', 'wild')).toBe(state);
  const pending = applyPlayCard(state, 'human', 'wild');
  expect(pending.status).toBe('choosing_color');
  expect(applyPlayCard(pending, 'human', 'wild', 'blue').activeColor).toBe('blue');
});

it('promotes a pawn and records the captured knight', () => {
  const state = play('a2a4 b7b5 a4b5 a7a6 b5a6 h7h6 a6a7 h6h5 a7b8');
  expect(state.board[0]?.[1]?.type).toBe('Q');
  expect(state.capturedByWhite.at(-1)?.type).toBe('N');
});

