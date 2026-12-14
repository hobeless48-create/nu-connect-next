import type {
  ChessCastlingRights,
  ChessColor,
  ChessGameState,
  ChessMove,
  ChessPiece,
  ChessPieceType,
  ChessSquare,
} from '../types';

const PIECE_VALUES: Record<ChessPieceType, number> = {
  P: 100,
  N: 320,
  B: 330,
  R: 500,
  Q: 900,
  K: 20000,
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

function cloneBoard(board: Array<Array<ChessPiece | null>>): Array<Array<ChessPiece | null>> {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function createInitialChessState(): ChessGameState {
  const backRank: ChessPieceType[] = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const board: Array<Array<ChessPiece | null>> = Array.from({ length: 8 }, () =>
    Array<ChessPiece | null>(8).fill(null)
  );

  for (let c = 0; c < 8; c += 1) {
    board[0][c] = { color: 'b', type: backRank[c] };
    board[1][c] = { color: 'b', type: 'P' };
    board[6][c] = { color: 'w', type: 'P' };
    board[7][c] = { color: 'w', type: backRank[c] };
  }

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    status: 'playing',
    winner: null,
    capturedByWhite: [],
    capturedByBlack: [],
    lastMove: null,
    lastActionText: 'เริ่มกระดานหมากรุกสากล — ตาของคุณ (ฝ่ายขาว)',
    moveNotations: [],
  };
}

function findKing(board: Array<Array<ChessPiece | null>>, color: ChessColor): ChessSquare | null {
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'K') {
        return { row: r, col: c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: Array<Array<ChessPiece | null>>,
  row: number,
  col: number,
  byColor: ChessColor
): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // Pawns of byColor attack from row + pawnDir
  for (const dc of [-1, 1]) {
    const pr = row + pawnDir;
    const pc = col + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === 'P') return true;
    }
  }

  // Knight attacks
  const knightSteps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightSteps) {
    const nr = row + dr;
    const nc = col + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === 'N') return true;
    }
  }

  // King adjacency
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const kr = row + dr;
      const kc = col + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === 'K') return true;
      }
    }
  }

  // Orthogonal rays (R / Q)
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of orthoDirs) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Diagonal rays (B / Q)
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diagDirs) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

function isInCheck(board: Array<Array<ChessPiece | null>>, color: ChessColor): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  const enemy: ChessColor = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king.row, king.col, enemy);
}

function applyRawMove(
  board: Array<Array<ChessPiece | null>>,
  move: ChessMove
): Array<Array<ChessPiece | null>> {
  const next = cloneBoard(board);
  const piece = next[move.from.row][move.from.col];
  if (!piece) return next;

  next[move.from.row][move.from.col] = null;

  if (move.isEnPassant) {
    next[move.from.row][move.to.col] = null;
  }

  if (move.isCastle) {
    const row = move.from.row;
    if (move.isCastle === 'K') {
      next[row][5] = next[row][7];
      next[row][7] = null;
    } else {
      next[row][3] = next[row][0];
      next[row][0] = null;
    }
  }

  next[move.to.row][move.to.col] = move.promotion
    ? { color: piece.color, type: move.promotion }
    : piece;

  return next;
}

function generatePseudoMovesForSquare(
  state: ChessGameState,
  row: number,
  col: number
): ChessMove[] {
  const piece = state.board[row][col];
  if (!piece || piece.color !== state.turn) return [];

  const moves: ChessMove[] = [];
  const enemy: ChessColor = piece.color === 'w' ? 'b' : 'w';
  const from: ChessSquare = { row, col };

  if (piece.type === 'P') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    // 1 square forward
    const r1 = row + dir;
    if (inBounds(r1, col) && !state.board[r1][col]) {
      if (r1 === promoRow) {
        for (const promo of ['Q', 'R', 'B', 'N'] as const) {
          moves.push({ from, to: { row: r1, col }, promotion: promo });
        }
      } else {
        moves.push({ from, to: { row: r1, col } });
        // 2 squares forward
        const r2 = row + dir * 2;
        if (row === startRow && inBounds(r2, col) && !state.board[r2][col]) {
          moves.push({ from, to: { row: r2, col } });
        }
      }
    }

    // Captures + En Passant
    for (const dc of [-1, 1]) {
      const nc = col + dc;
      if (!inBounds(r1, nc)) continue;
      const target = state.board[r1][nc];
      if (target && target.color === enemy) {
        if (r1 === promoRow) {
          for (const promo of ['Q', 'R', 'B', 'N'] as const) {
            moves.push({ from, to: { row: r1, col: nc }, promotion: promo, isCapture: true });
          }
        } else {
          moves.push({ from, to: { row: r1, col: nc }, isCapture: true });
        }
      } else if (
        state.enPassantTarget &&
        state.enPassantTarget.row === r1 &&
        state.enPassantTarget.col === nc
      ) {
        moves.push({ from, to: { row: r1, col: nc }, isCapture: true, isEnPassant: true });
      }
    }
    return moves;
  }

  if (piece.type === 'N') {
    const steps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of steps) {
      const nr = row + dr;
      const nc = col + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (!target || target.color === enemy) {
        moves.push({ from, to: { row: nr, col: nc }, isCapture: Boolean(target) });
      }
    }
    return moves;
  }

  if (piece.type === 'K') {
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = row + dr;
        const nc = col + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target.color === enemy) {
          moves.push({ from, to: { row: nr, col: nc }, isCapture: Boolean(target) });
        }
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (row === homeRow && col === 4 && !isSquareAttacked(state.board, homeRow, 4, enemy)) {
      const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;
      const rookK = state.board[homeRow][7];
      const rookQ = state.board[homeRow][0];

      if (
        canK &&
        rookK &&
        rookK.color === piece.color &&
        rookK.type === 'R' &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        !isSquareAttacked(state.board, homeRow, 5, enemy) &&
        !isSquareAttacked(state.board, homeRow, 6, enemy)
      ) {
        moves.push({ from, to: { row: homeRow, col: 6 }, isCastle: 'K' });
      }

      if (
        canQ &&
        rookQ &&
        rookQ.color === piece.color &&
        rookQ.type === 'R' &&
        !state.board[homeRow][1] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][3] &&
        !isSquareAttacked(state.board, homeRow, 3, enemy) &&
        !isSquareAttacked(state.board, homeRow, 2, enemy)
      ) {
        moves.push({ from, to: { row: homeRow, col: 2 }, isCastle: 'Q' });
      }
    }
    return moves;
  }

  // Sliding pieces (R, B, Q)
  const dirs: number[][] = [];
  if (piece.type === 'R' || piece.type === 'Q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece.type === 'B' || piece.type === 'Q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = row + dr;
    let nc = col + dc;
    while (inBounds(nr, nc)) {
      const target = state.board[nr][nc];
      if (!target) {
        moves.push({ from, to: { row: nr, col: nc } });
      } else {
        if (target.color === enemy) {
          moves.push({ from, to: { row: nr, col: nc }, isCapture: true });
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return moves;
}

export function getLegalMovesForSquare(
  state: ChessGameState,
  row: number,
  col: number
): ChessMove[] {
  if (state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw') {
    return [];
  }
  const pseudo = generatePseudoMovesForSquare(state, row, col);
  return pseudo.filter((move) => {
    const nextBoard = applyRawMove(state.board, move);
    return !isInCheck(nextBoard, state.turn);
  });
}

export function getAllLegalMoves(state: ChessGameState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

function squareToNotation(sq: ChessSquare): string {
  return `${FILES[sq.col]}${8 - sq.row}`;
}

export function formatMoveNotation(
  piece: ChessPiece,
  move: ChessMove,
  nextStatus: ChessGameState['status']
): string {
  if (move.isCastle === 'K') return 'O-O';
  if (move.isCastle === 'Q') return 'O-O-O';
  const prefix = piece.type === 'P' ? (move.isCapture ? FILES[move.from.col] : '') : piece.type;
  const capture = move.isCapture ? 'x' : '';
  const promo = move.promotion ? `=${move.promotion}` : '';
  const suffix = nextStatus === 'checkmate' ? '#' : nextStatus === 'check' ? '+' : '';
  return `${prefix}${capture}${squareToNotation(move.to)}${promo}${suffix}`;
}

export function applyChessMove(state: ChessGameState, move: ChessMove): ChessGameState {
  const movingPiece = state.board[move.from.row][move.from.col];
  if (!movingPiece || movingPiece.color !== state.turn) return state;

  const capturedPiece = move.isEnPassant
    ? state.board[move.from.row][move.to.col]
    : state.board[move.to.row][move.to.col];

  const nextBoard = applyRawMove(state.board, move);

  // Update castling rights
  const castling: ChessCastlingRights = { ...state.castling };
  if (movingPiece.type === 'K') {
    if (movingPiece.color === 'w') {
      castling.wK = false;
      castling.wQ = false;
    } else {
      castling.bK = false;
      castling.bQ = false;
    }
  }
  if (movingPiece.type === 'R') {
    if (move.from.row === 7 && move.from.col === 7) castling.wK = false;
    if (move.from.row === 7 && move.from.col === 0) castling.wQ = false;
    if (move.from.row === 0 && move.from.col === 7) castling.bK = false;
    if (move.from.row === 0 && move.from.col === 0) castling.bQ = false;
  }
  if (capturedPiece?.type === 'R') {
    if (move.to.row === 7 && move.to.col === 7) castling.wK = false;
    if (move.to.row === 7 && move.to.col === 0) castling.wQ = false;
    if (move.to.row === 0 && move.to.col === 7) castling.bK = false;
    if (move.to.row === 0 && move.to.col === 0) castling.bQ = false;
  }

  // En passant target
  let enPassantTarget: ChessSquare | null = null;
  if (movingPiece.type === 'P' && Math.abs(move.to.row - move.from.row) === 2) {
    enPassantTarget = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  }

  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';
  const nextHalfClock =
    movingPiece.type === 'P' || Boolean(capturedPiece) ? 0 : state.halfMoveClock + 1;
  const nextFullMove = state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;

  const capturedByWhite = capturedPiece && state.turn === 'w'
    ? [...state.capturedByWhite, capturedPiece]
    : state.capturedByWhite;
  const capturedByBlack = capturedPiece && state.turn === 'b'
    ? [...state.capturedByBlack, capturedPiece]
    : state.capturedByBlack;

  const probeState: ChessGameState = {
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassantTarget,
    halfMoveClock: nextHalfClock,
    fullMoveNumber: nextFullMove,
    status: 'playing',
    winner: null,
    capturedByWhite,
    capturedByBlack,
    lastMove: move,
    lastActionText: '',
    moveNotations: state.moveNotations,
  };

  const inCheck = isInCheck(nextBoard, nextTurn);
  const legalResponses = getAllLegalMoves(probeState);

  let status: ChessGameState['status'] = 'playing';
  let winner: ChessColor | null = null;
  if (legalResponses.length === 0) {
    if (inCheck) {
      status = 'checkmate';
      winner = state.turn;
    } else {
      status = 'stalemate';
    }
  } else if (nextHalfClock >= 100) {
    status = 'draw';
  } else if (inCheck) {
    status = 'check';
  }

  const notation = formatMoveNotation(movingPiece, move, status);
  const actorLabel = state.turn === 'w' ? 'คุณ (ขาว)' : 'บอตนิสิต มน. (ดำ)';
  let actionText = `${actorLabel} เดิน ${notation}`;
  if (status === 'checkmate') {
    actionText = `รุกฆาต (Checkmate)! ${winner === 'w' ? 'คุณชนะ!' : 'บอตฝ่ายดำชนะ'}`;
  } else if (status === 'stalemate') {
    actionText = 'เสมอแบบอับ (Stalemate)!';
  } else if (status === 'draw') {
    actionText = 'เสมอกัน (กฎ 50 ตาเดิน)';
  } else if (status === 'check') {
    actionText += ' — รุก (Check)!';
  }

  return {
    ...probeState,
    status,
    winner,
    lastActionText: actionText,
    moveNotations: [...state.moveNotations, notation],
  };
}

function evaluateBoardForBlack(board: Array<Array<ChessPiece | null>>): number {
  let score = 0;
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 5;
      const val = PIECE_VALUES[p.type] + (p.type === 'K' ? 0 : centerBonus);
      score += p.color === 'b' ? val : -val;
    }
  }
  return score;
}

export function chooseChessBotMove(state: ChessGameState): ChessMove | null {
  const legalMoves = getAllLegalMoves(state);
  if (legalMoves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMoves: ChessMove[] = [];

  for (const move of legalMoves) {
    const candidateMove: ChessMove = move.promotion ? { ...move, promotion: 'Q' } : move;
    const after = applyChessMove(state, candidateMove);

    let score = evaluateBoardForBlack(after.board);
    if (after.status === 'checkmate') score += 100000;
    else if (after.status === 'check') score += 45;
    if (candidateMove.isCapture) score += 25;

    // Slight lookahead against immediate hanging piece
    if (after.status === 'playing' || after.status === 'check') {
      const whiteReplies = getAllLegalMoves(after);
      let worstReplyPenalty = 0;
      for (const reply of whiteReplies) {
        if (!reply.isCapture) continue;
        const victim = after.board[reply.to.row][reply.to.col];
        if (victim && PIECE_VALUES[victim.type] > worstReplyPenalty) {
          worstReplyPenalty = PIECE_VALUES[victim.type];
        }
      }
      score -= worstReplyPenalty * 0.65;
    }

    if (score > bestScore + 0.5) {
      bestScore = score;
      bestMoves = [candidateMove];
    } else if (Math.abs(score - bestScore) <= 0.5) {
      bestMoves.push(candidateMove);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] ?? legalMoves[0];
}
