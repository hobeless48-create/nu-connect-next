export type AvatarLayerCategory =
  | 'shadow'
  | 'hair_back'
  | 'body'
  | 'outfit'
  | 'face'
  | 'hair_front'
  | 'accessory';

export interface AvatarLayerSpec {
  id: string;
  label: string;
  category: AvatarLayerCategory;
  zIndex: number;
  file: string;
}

export interface AvatarPresetSpec {
  id: string;
  label: string;
  preview: string;
  layers: string[];
}

export interface AvatarCatalog {
  name: string;
  version: string;
  style: string;
  canvas: {
    width: number;
    height: number;
    format: string;
    cropped: boolean;
  };
  anchor: {
    x: number;
    y: number;
    normalizedX: number;
    normalizedY: number;
    description: string;
  };
  layers: AvatarLayerSpec[];
  presets: AvatarPresetSpec[];
}

export type RigBoneName =
  | 'root'
  | 'pelvis'
  | 'leg_l'
  | 'leg_r'
  | 'torso'
  | 'arm_l'
  | 'arm_r'
  | 'head'
  | 'hair_back'
  | 'hair_front';

export interface RigBoneSpec {
  parent: string | null;
  x: number;
  y: number;
}

export interface RigManifest {
  version: string;
  canvas: { width: number; height: number };
  anchor: { x: number; y: number };
  bones: Record<RigBoneName, RigBoneSpec>;
  baseParts: Record<'head' | 'torso' | 'arm_l' | 'arm_r' | 'leg_l' | 'leg_r', string>;
  blinkFaces: Record<string, string>;
  outfitParts: Record<string, Record<'torso' | 'arm_l' | 'arm_r' | 'leg_l' | 'leg_r', string>>;
  accessoryBones: Record<string, 'head' | 'arm_l' | 'arm_r' | 'torso'>;
}

export type RigClipName = 'idle' | 'walk' | 'wave' | 'jump';

export interface RigStatus {
  rigLoaded: boolean;
  activeClip: RigClipName;
  boneCount: number;
  showBones: boolean;
  outfitRigCount: number;
  blinkFaceCount: number;
}

export interface AvatarConfig {
  presetId: string;
  enabledLayerIds: string[];
  flipped: boolean;
  walkBounce: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

export type MapPropInteractionType = 'uno' | 'quick_match' | 'cafe_coupon';

export interface MapPropInteraction {
  type: MapPropInteractionType;
  label: string;
  radius: number;
}

export interface MapPropSpec {
  id: string;
  file: string;
  width: number;
  height: number;
  x: number;
  y: number;
  anchor: {
    x: number;
    y: number;
  };
  collision: {
    rx: number;
    ry: number;
  };
  interaction: MapPropInteraction | null;
}

export interface MapZonesConfig {
  world: {
    width: number;
    height: number;
  };
  background: string;
  spawn: Point2D;
  walkBounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
  };
  props: MapPropSpec[];
}

export type MatchGoalType = 'study' | 'uno' | 'cafe' | 'chess';

export interface PlayerProfile {
  discovery: import('../data/discovery').DiscoveryPreferences;
  nickname: string;
  faculty: string;
  year: string;
  hobbies: string[];
  todayGoal: MatchGoalType;
  verifiedDemoEmail: string;
}

export type RoomId = 'nu_plaza' | 'library_study' | 'boardgame_club';

export interface CampusRoom {
  id: RoomId;
  name: string;
  shortName: string;
  subtitle: string;
  isPrivate: boolean;
  password?: string;
  passwordHint?: string;
  occupancy: number;
  maxCapacity: number;
  bannerText: string;
  ambientOverlay: string;
  featuredNpcs?: string[];
}

export interface NpcStudent {
  id: string;
  name: string;
  nickname: string;
  faculty: string;
  year: string;
  hobbies: string[];
  goal: MatchGoalType;
  position: Point2D;
  avatar: AvatarConfig;
  preferredLayers?: string[];
  speechLines: string[];
  roomSpeechLines?: Partial<Record<RoomId, string[]>>;
  meetingSpot: string;
  isMock: true;
}

export interface MatchGoal {
  id: MatchGoalType;
  title: string;
  subtitle: string;
  targetZoneId: string;
  targetPoint: Point2D;
  actionType: MapPropInteractionType | 'chess';
  actionLabel: string;
}

export type UnoColor = 'red' | 'yellow' | 'green' | 'blue';
export type UnoCardColor = UnoColor | 'wild';
export type UnoCardValue =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'wild'
  | 'wild4';

export interface UnoCard {
  id: string;
  color: UnoCardColor;
  value: UnoCardValue;
}

export interface UnoPlayer {
  id: string;
  name: string;
  faculty: string;
  isHuman: boolean;
  hand: UnoCard[];
  saidUno: boolean;
}

export interface UnoGameState {
  status: 'idle' | 'playing' | 'choosing_color' | 'finished';
  players: UnoPlayer[];
  currentPlayerIndex: number;
  direction: 1 | -1;
  drawPile: UnoCard[];
  discardPile: UnoCard[];
  activeColor: UnoColor;
  pendingUnoPenaltyPlayerId: string | null;
  winnerId: string | null;
  lastActionText: string;
  turnCount: number;
}

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export interface ChessSquare {
  row: number;
  col: number;
}

export interface ChessMove {
  from: ChessSquare;
  to: ChessSquare;
  promotion?: Exclude<ChessPieceType, 'K' | 'P'>;
  isCapture?: boolean;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
}

export interface ChessCastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessGameState {
  board: Array<Array<ChessPiece | null>>;
  turn: ChessColor;
  castling: ChessCastlingRights;
  enPassantTarget: ChessSquare | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  status: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  winner: ChessColor | null;
  capturedByWhite: ChessPiece[];
  capturedByBlack: ChessPiece[];
  lastMove: ChessMove | null;
  lastActionText: string;
  moveNotations: string[];
}

export interface CafeCoupon {
  id: string;
  cafeName: string;
  zoneLabel: string;
  discountBadge: string;
  description: string;
  code: string;
  expiresAt: string;
  terms: string;
  isMock: true;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
  isMock?: boolean;
  roomId?: RoomId;
}

export type ModalName =
  | 'games'
  | 'activities'
  | 'live'
  | 'discovery_profile'
  | 'wardrobe'
  | 'quick_match'
  | 'uno'
  | 'cafe_coupon'
  | 'safety'
  | 'npc_profile'
  | 'rooms'
  | 'chess'
  | null;

export interface SafetyRecord {
  blockedNpcIds: string[];
  mutedNpcIds: string[];
  reports: Array<{
    id: string;
    targetId: string;
    targetName: string;
    reason: string;
    detail: string;
    createdAt: number;
  }>;
}

export interface AudioState {
  muted: boolean;
  unlocked: boolean;
  playCount: number;
  lastSound: string | null;
}

export interface FloatingReaction {
  id: string;
  actorId: string;
  emoji: string;
  startedAt: number;
  expiresAt: number;
}

export interface NuConnectQaHook {
  getState: () => {
    playerPosition: Point2D;
    targetPosition: Point2D | null;
    isMoving: boolean;
    avatarConfig: AvatarConfig;
    activeModal: ModalName;
    onboardingOpen: boolean;
    currentRoomId: RoomId;
    playerProfile: PlayerProfile;
    nearbyPropId: string | null;
    nearbyInteractionType: MapPropInteractionType | null;
    avatarCatalogLoaded: boolean;
    mapAssetsLoaded: boolean;
    mapAssetStats: {
      configLoaded: boolean;
      backgroundLoaded: boolean;
      propsLoaded: number;
      propsTotal: number;
      usingFallback: boolean;
    };
    claimedCouponIds: string[];
    blockedNpcIds: string[];
    mutedNpcIds: string[];
    chatCount: number;
  };
  teleportTo: (x: number, y: number) => Point2D;
  openModal: (name: Exclude<ModalName, null>) => void;
  closeModal: () => void;
  setAvatarPreset: (id: string) => boolean;
  getUnoState: () => UnoGameState;
  isMapAssetsLoaded: () => boolean;
  getPlayerProfile: () => PlayerProfile;
  completeOnboarding: (profile?: Partial<PlayerProfile>) => PlayerProfile;
  resetOnboarding: () => void;
  getRoomsState: () => {
    currentRoomId: RoomId;
    unlockedRoomIds: RoomId[];
    rooms: CampusRoom[];
  };
  switchRoom: (roomId: RoomId, password?: string) => { ok: boolean; error?: string };
  openNpcProfile: (npcId: string) => boolean;
  getChessState: () => ChessGameState;
  getRigStatus: () => RigStatus;
  playEmote: (clip: RigClipName) => void;
  setShowBones: (enabled: boolean) => void;
  getAudioState: () => AudioState;
  setMuted: (muted: boolean) => void;
  triggerReaction: (emoji: string, actorId?: string) => void;
  getActiveReactions: () => Array<{ actorId: string; emoji: string }>;
}

declare global {
  interface Window {
    __NU_CONNECT__?: NuConnectQaHook;
  }
}
