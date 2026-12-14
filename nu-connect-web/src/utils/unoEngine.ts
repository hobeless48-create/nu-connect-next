import type {
  UnoCard,
  UnoCardColor,
  UnoCardValue,
  UnoColor,
  UnoGameState,
  UnoPlayer,
} from '../types';

export const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

export const UNO_COLOR_LABELS: Record<UnoColor, string> = {
  red: 'แดง',
  yellow: 'เหลือง',
  green: 'เขียว',
  blue: 'น้ำเงิน',
};

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 1;
  const pushCard = (color: UnoCardColor, value: UnoCardValue, count = 1) => {
    for (let i = 0; i < count; i += 1) {
      deck.push({ id: `c_${seq++}_${color}_${value}`, color, value });
    }
  };

  for (const color of UNO_COLORS) {
    pushCard(color, '0', 1);
    const doubles: UnoCardValue[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];
    for (const val of doubles) {
      pushCard(color, val, 2);
    }
  }
  pushCard('wild', 'wild', 4);
  pushCard('wild', 'wild4', 4);

  return shuffle(deck);
}

export function getCardLabel(card: UnoCard): string {
  switch (card.value) {
    case 'skip':
      return 'ข้าม';
    case 'reverse':
      return 'ย้อน';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'Wild';
    case 'wild4':
      return '+4';
    default:
      return card.value;
  }
}

export function canPlayCard(
  card: UnoCard,
  topCard: UnoCard,
  activeColor: UnoColor
): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === topCard.value) return true;
  return false;
}

function nextIndex(current: number, direction: 1 | -1, total: number, steps = 1): number {
  return (((current + direction * steps) % total) + total) % total;
}

function drawFromPile(
  drawPile: UnoCard[],
  discardPile: UnoCard[],
  count: number
): { drawn: UnoCard[]; drawPile: UnoCard[]; discardPile: UnoCard[] } {
  let currentDraw = [...drawPile];
  let currentDiscard = [...discardPile];
  const drawn: UnoCard[] = [];

  for (let i = 0; i < count; i += 1) {
    if (currentDraw.length === 0) {
      if (currentDiscard.length <= 1) break;
      const top = currentDiscard[currentDiscard.length - 1];
      const recycled = shuffle(currentDiscard.slice(0, -1));
      currentDraw = recycled;
      currentDiscard = [top];
    }
    const nextCard = currentDraw.pop();
    if (nextCard) drawn.push(nextCard);
  }

  return { drawn, drawPile: currentDraw, discardPile: currentDiscard };
}

export function createInitialUnoState(playerName = 'คุณ (นิสิต มน.)'): UnoGameState {
  let deck = createUnoDeck();
  const players: UnoPlayer[] = [
    { id: 'human', name: playerName, faculty: 'ผู้เล่น', isHuman: true, hand: [], saidUno: false },
    { id: 'bot_ton', name: 'ต้นกล้า', faculty: 'วิศวะ ปี 3', isHuman: false, hand: [], saidUno: false },
    { id: 'bot_fern', name: 'เฟิร์น', faculty: 'วิทยาฯ ปี 2', isHuman: false, hand: [], saidUno: false },
    { id: 'bot_khao', name: 'ข้าวปั้น', faculty: 'บริหารฯ ปี 1', isHuman: false, hand: [], saidUno: false },
  ];

  for (let i = 0; i < 7; i += 1) {
    for (const p of players) {
      const card = deck.pop();
      if (card) p.hand.push(card);
    }
  }

  const starterIdx = deck.findIndex(
    (c) => c.color !== 'wild' && !['skip', 'reverse', 'draw2'].includes(c.value)
  );
  const starterCard = starterIdx >= 0 ? deck.splice(starterIdx, 1)[0] : (deck.pop() as UnoCard);
  const activeColor: UnoColor = starterCard.color === 'wild' ? 'red' : starterCard.color;

  return {
    status: 'playing',
    players,
    currentPlayerIndex: 0,
    direction: 1,
    drawPile: deck,
    discardPile: [starterCard],
    activeColor,
    pendingUnoPenaltyPlayerId: null,
    winnerId: null,
    lastActionText: 'เริ่มเกม UNO Party! ตาของคุณ — เลือกการ์ดสีหรือเลขที่ตรงกัน',
    turnCount: 1,
  };
}

export function applyPlayCard(
  state: UnoGameState,
  playerId: string,
  cardId: string,
  chosenWildColor?: UnoColor
): UnoGameState {
  if (state.status !== 'playing' && state.status !== 'choosing_color') return state;

  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx !== state.currentPlayerIndex) return state;

  const player = state.players[playerIdx];
  const card = player.hand.find((c) => c.id === cardId);
  const topCard = state.discardPile[state.discardPile.length - 1];
  if (!card || !topCard || !canPlayCard(card, topCard, state.activeColor)) {
    return state;
  }

  if (card.color === 'wild' && !chosenWildColor) {
    return {
      ...state,
      status: 'choosing_color',
      lastActionText: `${player.name} ลงการ์ด ${getCardLabel(card)} — กำลังเลือกสี`,
    };
  }

  const nextPlayers = state.players.map((p, idx) =>
    idx === playerIdx
      ? {
          ...p,
          hand: p.hand.filter((c) => c.id !== cardId),
          saidUno: p.hand.length - 1 === 1 ? p.saidUno : false,
        }
      : { ...p }
  );

  let nextDrawPile = [...state.drawPile];
  let nextDiscardPile = [...state.discardPile, card];
  const nextActiveColor: UnoColor =
    card.color === 'wild' ? (chosenWildColor || 'red') : card.color;

  const updatedPlayer = nextPlayers[playerIdx];
  if (updatedPlayer.hand.length === 0) {
    return {
      ...state,
      status: 'finished',
      players: nextPlayers,
      drawPile: nextDrawPile,
      discardPile: nextDiscardPile,
      activeColor: nextActiveColor,
      pendingUnoPenaltyPlayerId: null,
      winnerId: updatedPlayer.id,
      lastActionText: `🎉 ${updatedPlayer.name} ลงการ์ดหมดมือก่อนและชนะเกม UNO Party!`,
      turnCount: state.turnCount + 1,
    };
  }

  let nextDir = state.direction;
  let stepAdvance = 1;
  let actionDesc = `${player.name} ลง ${UNO_COLOR_LABELS[nextActiveColor]} ${getCardLabel(card)}`;

  if (card.value === 'reverse') {
    nextDir = (state.direction * -1) as 1 | -1;
    actionDesc = `${player.name} ลง Reverse เปลี่ยนทิศทางวง!`;
  } else if (card.value === 'skip') {
    const skipped = nextPlayers[nextIndex(playerIdx, nextDir, nextPlayers.length, 1)];
    stepAdvance = 2;
    actionDesc = `${player.name} ลง Skip ข้ามตาของ ${skipped.name}`;
  } else if (card.value === 'draw2') {
    const victimIdx = nextIndex(playerIdx, nextDir, nextPlayers.length, 1);
    const drawRes = drawFromPile(nextDrawPile, nextDiscardPile, 2);
    nextDrawPile = drawRes.drawPile;
    nextDiscardPile = drawRes.discardPile;
    nextPlayers[victimIdx] = {
      ...nextPlayers[victimIdx],
      hand: [...nextPlayers[victimIdx].hand, ...drawRes.drawn],
      saidUno: false,
    };
    stepAdvance = 2;
    actionDesc = `${player.name} ลง +2! ${nextPlayers[victimIdx].name} จั่ว 2 ใบและถูกข้ามตา`;
  } else if (card.value === 'wild4') {
    const victimIdx = nextIndex(playerIdx, nextDir, nextPlayers.length, 1);
    const drawRes = drawFromPile(nextDrawPile, nextDiscardPile, 4);
    nextDrawPile = drawRes.drawPile;
    nextDiscardPile = drawRes.discardPile;
    nextPlayers[victimIdx] = {
      ...nextPlayers[victimIdx],
      hand: [...nextPlayers[victimIdx].hand, ...drawRes.drawn],
      saidUno: false,
    };
    stepAdvance = 2;
    actionDesc = `${player.name} ลง +4 เปลี่ยนสีเป็น${UNO_COLOR_LABELS[nextActiveColor]}! ${nextPlayers[victimIdx].name} จั่ว 4 ใบ`;
  } else if (card.value === 'wild') {
    actionDesc = `${player.name} ลง Wild เปลี่ยนสีเป็น${UNO_COLOR_LABELS[nextActiveColor]}`;
  }

  let pendingUno: string | null = null;
  if (updatedPlayer.hand.length === 1) {
    if (!updatedPlayer.isHuman) {
      // Bots usually shout UNO, with a small 25% chance to forget so human can see it too, or say UNO directly
      const botRemembers = Math.random() < 0.85;
      updatedPlayer.saidUno = botRemembers;
      if (botRemembers) {
        actionDesc += ' และตะโกน UNO!';
      }
    } else if (!updatedPlayer.saidUno) {
      pendingUno = updatedPlayer.id;
      actionDesc += ' (เหลือ 1 ใบ! รีบกด UNO!)';
    } else {
      actionDesc += ' พร้อมตะโกน UNO!';
    }
  }

  const nextPlayerIdx = nextIndex(playerIdx, nextDir, nextPlayers.length, stepAdvance);

  return {
    ...state,
    status: 'playing',
    players: nextPlayers,
    currentPlayerIndex: nextPlayerIdx,
    direction: nextDir,
    drawPile: nextDrawPile,
    discardPile: nextDiscardPile,
    activeColor: nextActiveColor,
    pendingUnoPenaltyPlayerId: pendingUno,
    lastActionText: actionDesc,
    turnCount: state.turnCount + 1,
  };
}

export function applyDrawCard(state: UnoGameState, playerId: string): UnoGameState {
  if (state.status !== 'playing') return state;
  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx !== state.currentPlayerIndex) return state;

  const drawRes = drawFromPile(state.drawPile, state.discardPile, 1);
  if (drawRes.drawn.length === 0) {
    const nextIdx = nextIndex(playerIdx, state.direction, state.players.length, 1);
    return {
      ...state,
      currentPlayerIndex: nextIdx,
      lastActionText: `${state.players[playerIdx].name} ผ่านตา (กองจั่วหมด)`,
      turnCount: state.turnCount + 1,
    };
  }

  const drawnCard = drawRes.drawn[0];
  const nextPlayers = state.players.map((p, idx) =>
    idx === playerIdx
      ? { ...p, hand: [...p.hand, drawnCard], saidUno: false }
      : { ...p }
  );

  const nextIdx = nextIndex(playerIdx, state.direction, nextPlayers.length, 1);

  return {
    ...state,
    players: nextPlayers,
    currentPlayerIndex: nextIdx,
    drawPile: drawRes.drawPile,
    discardPile: drawRes.discardPile,
    pendingUnoPenaltyPlayerId:
      state.pendingUnoPenaltyPlayerId === playerId ? null : state.pendingUnoPenaltyPlayerId,
    lastActionText: `${state.players[playerIdx].name} จั่วการ์ด 1 ใบ`,
    turnCount: state.turnCount + 1,
  };
}

export function applyShoutUno(state: UnoGameState, playerId: string): UnoGameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.hand.length > 2) return state;

  const nextPlayers = state.players.map((p) =>
    p.id === playerId ? { ...p, saidUno: true } : p
  );

  return {
    ...state,
    players: nextPlayers,
    pendingUnoPenaltyPlayerId:
      state.pendingUnoPenaltyPlayerId === playerId ? null : state.pendingUnoPenaltyPlayerId,
    lastActionText: `📣 ${player.name} ตะโกน "UNO!" ทันเวลา!`,
  };
}

export function applyUnoPenalty(state: UnoGameState, playerId: string): UnoGameState {
  const playerIdx = state.players.findIndex((p) => p.id === playerId);
  if (playerIdx < 0) return state;
  const player = state.players[playerIdx];
  if (player.saidUno || player.hand.length !== 1) return state;

  const drawRes = drawFromPile(state.drawPile, state.discardPile, 2);
  const nextPlayers = state.players.map((p, idx) =>
    idx === playerIdx
      ? { ...p, hand: [...p.hand, ...drawRes.drawn], saidUno: false }
      : p
  );

  return {
    ...state,
    players: nextPlayers,
    drawPile: drawRes.drawPile,
    discardPile: drawRes.discardPile,
    pendingUnoPenaltyPlayerId: null,
    lastActionText: `⚠️ ${player.name} ลืมตะโกน UNO! โดนปรับจั่วเพิ่ม +2 ใบ`,
  };
}

export function chooseBotMove(state: UnoGameState): {
  card: UnoCard | null;
  wildColor: UnoColor;
} {
  const bot = state.players[state.currentPlayerIndex];
  const topCard = state.discardPile[state.discardPile.length - 1];
  const playable = bot.hand.filter((c) => canPlayCard(c, topCard, state.activeColor));

  // Prefer colored action/number cards over wilds
  const nonWild = playable.filter((c) => c.color !== 'wild');
  const picked = nonWild[0] || playable[0] || null;

  const counts: Record<UnoColor, number> = { red: 0, yellow: 0, green: 0, blue: 0 };
  for (const c of bot.hand) {
    if (c.color !== 'wild') counts[c.color] += 1;
  }
  const bestColor = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    'red') as UnoColor;

  return { card: picked, wildColor: bestColor };
}
