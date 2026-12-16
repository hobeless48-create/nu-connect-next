import { usePlayer } from './hooks/usePlayer';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ChessGameState,
  FloatingReaction,
  MapPropInteractionType,
  MapPropSpec,
  ModalName,
  NpcStudent,
  Point2D,
  RigClipName,
  SafetyRecord,
  UnoGameState,
} from './types';
import {
  CAMPUS_ROOMS,
  MOCK_NPCS,
  QUICK_EMOJIS,
} from './data/mockCampusData';
import {
  DEFAULT_RIG_BONES,
  loadAvatarRigBundle,
  type LoadedRigBundle,
} from './services/avatarRig';
import {
  FALLBACK_MAP_ZONES,
  loadMapBundle,
  type LoadedMapBundle,
} from './services/mapLoader';
import { useRoomChat } from './hooks/useRoomChat';
import type { RealtimeAdapter } from './services/realtimeAdapter';
import { soundEffects } from './services/soundEffects';
import {
  findNearestInteractableProp,
  resolveWorldCollisions,
} from './utils/collision';
import { createInitialUnoState } from './utils/unoEngine';
import { createInitialChessState } from './utils/chessEngine';
import {
  CampusPlazaCanvas,
  type ActiveRigEmote,
  type ActiveSpeechBubble,
} from './components/CampusPlazaCanvas';
import { PlazaHud } from './components/PlazaHud';
import { OnboardingModal } from './components/modals/OnboardingModal';
import { NpcProfileModal } from './components/modals/NpcProfileModal';
import { RoomSwitcherModal } from './components/modals/RoomSwitcherModal';
import { ChessModal } from './components/modals/ChessModal';
import { WardrobeModal } from './components/modals/WardrobeModal';
import { QuickMatchModal } from './components/modals/QuickMatchModal';
import { UnoPartyModal } from './components/modals/UnoPartyModal';
import { CafeCouponModal } from './components/modals/CafeCouponModal';
import { SafetyModal } from './components/modals/SafetyModal';

const GameHub = lazy(() => import('./games/GameHub').then(m => ({ default: m.GameHub })));
const ActivityHub = lazy(() => import('./activities/ActivityHub').then(m => ({ default: m.ActivityHub })));
const Online = lazy(() => import('./Online'));

const INITIAL_MAP_BUNDLE: LoadedMapBundle = {
  config: FALLBACK_MAP_ZONES,
  backgroundImage: null,
  propImages: new Map(),
  stats: {
    configLoaded: false,
    backgroundLoaded: false,
    propsLoaded: 0,
    propsTotal: FALLBACK_MAP_ZONES.props.length,
    usingFallback: true,
  },
};

export function App() {
  const [rigBundle, setRigBundle] = useState<LoadedRigBundle | null>(null);
  const [mapBundle, setMapBundle] = useState<LoadedMapBundle>(INITIAL_MAP_BUNDLE);
  const [showBones, setShowBones] = useState<boolean>(false);

  const [playerPosition, setPlayerPosition] = useState<Point2D>(
    FALLBACK_MAP_ZONES.spawn
  );
  const [targetPosition, setTargetPosition] = useState<Point2D | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [nearbyProp, setNearbyProp] = useState<MapPropSpec | null>(null);

  const [activeModal, setActiveModal] = useState<ModalName>(null);
  const [selectedNpc, setSelectedNpc] = useState<NpcStudent>(MOCK_NPCS[0]);
  const [safetyTargetNpc, setSafetyTargetNpc] = useState<NpcStudent | null>(null);
  const [playerBubble, setPlayerBubble] = useState<ActiveSpeechBubble | null>(null);
  const [npcBubbleOverrides, setNpcBubbleOverrides] = useState<
    Record<string, ActiveSpeechBubble>
  >({});
  const [playerEmote, setPlayerEmote] = useState<ActiveRigEmote | null>(null);
  const [npcEmotes, setNpcEmotes] = useState<Record<string, ActiveRigEmote>>({});
  const [activeReactions, setActiveReactions] = useState<FloatingReaction[]>([]);
  const [audioMuted, setAudioMuted] = useState<boolean>(() => soundEffects.isMuted());
  const [claimedCouponIds, setClaimedCouponIds] = useState<string[]>([]);
  const [safetyRecord, setSafetyRecord] = useState<SafetyRecord>({
    blockedNpcIds: [],
    mutedNpcIds: [],
    reports: [],
  });
  const [unoState, setUnoState] = useState<UnoGameState>(() => createInitialUnoState());
  const [chessState, setChessState] = useState<ChessGameState>(() =>
    createInitialChessState()
  );
  const [chessHistory, setChessHistory] = useState<ChessGameState[]>([]);

  const dpadVectorRef = useRef<Point2D>({ x: 0, y: 0 });
  const realtimeRef = useRef<RealtimeAdapter | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const emoteTimerRef = useRef<number | null>(null);
  const reactionTimersRef = useRef<number[]>([]);
  const activeRigClipRef = useRef<RigClipName>('idle');

  const spawnReaction = useCallback(
    (emoji: string, actorId = 'player', broadcast = true, playSfx = true) => {
      const cleanEmoji = emoji.trim();
      if (!cleanEmoji) return;
      const now = Date.now();
      const id = `rxn_${now}_${Math.random().toString(36).slice(2, 6)}`;
      const reaction: FloatingReaction = {
        id,
        actorId,
        emoji: cleanEmoji,
        startedAt: now,
        expiresAt: now + 2200,
      };
      setActiveReactions((prev) => [
        ...prev.filter((item) => item.expiresAt > now).slice(-14),
        reaction,
      ]);
      if (playSfx) {
        soundEffects.playReaction();
      }
      if (broadcast && actorId === 'player') {
        realtimeRef.current?.broadcastReaction(actorId, cleanEmoji);
      }
      const timerId = window.setTimeout(() => {
        setActiveReactions((prev) => prev.filter((item) => item.id !== id));
        reactionTimersRef.current = reactionTimersRef.current.filter((t) => t !== timerId);
      }, 2280);
      reactionTimersRef.current.push(timerId);
    },
    []
  );

  // Load map and rig once per mount.
  useEffect(() => {
    let active = true;
    loadMapBundle().then((bundle) => {
      if (!active) return;
      setMapBundle(bundle);
      setPlayerPosition((prev) => resolveWorldCollisions(prev, bundle.config));
    });

    loadAvatarRigBundle().then((loadedRig) => {
      if (active) setRigBundle(loadedRig);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const stopUnlock = soundEffects.initUnlockListeners();
    const unsubAudio = soundEffects.subscribe(() => {
      setAudioMuted(soundEffects.isMuted());
    });
    return () => {
      stopUnlock();
      unsubAudio();
      if (bubbleTimerRef.current !== null) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      if (emoteTimerRef.current !== null) {
        window.clearTimeout(emoteTimerRef.current);
      }
      reactionTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      reactionTimersRef.current = [];
    };
  }, []);

  const showPlayerSpeech = useCallback((text: string) => {
    setPlayerBubble({ text, expiresAt: Date.now() + 4500 });
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => {
      setPlayerBubble(null);
    }, 4500);
  }, []);

  const {
    playerConfig, setPlayerConfig, avatarBundle, playerProfile, onboardingOpen,
    handleSelectAvatarPreset, handleCompleteOnboarding, resetOnboarding,
  } = usePlayer(showPlayerSpeech);

  const handleResetOnboarding = useCallback(() => {
    setActiveModal(null);
    resetOnboarding();
  }, [resetOnboarding]);

  const { currentRoom, currentRoomId, unlockedRoomIds, chatMessages, appendMessage, handleSwitchRoom } =
    useRoomChat(playerProfile.nickname, realtimeRef, spawnReaction, showPlayerSpeech);

  const handleSendChat = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      realtimeRef.current?.sendChatMessage(
        'player',
        `${playerProfile.nickname} (${playerProfile.faculty.replace('คณะ', '')})`,
        text,
        currentRoomId
      );
      showPlayerSpeech(text);
      if (QUICK_EMOJIS.includes(text)) {
        spawnReaction(text, 'player', true, true);
      } else {
        soundEffects.playChat();
      }
    },
    [currentRoomId, playerProfile.faculty, playerProfile.nickname, showPlayerSpeech, spawnReaction]
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = !soundEffects.isMuted();
    soundEffects.setMuted(nextMuted);
    if (!nextMuted) {
      soundEffects.playClick();
    }
  }, []);

  const handleSetMuted = useCallback((muted: boolean) => {
    soundEffects.setMuted(muted);
  }, []);

  const handleTriggerReaction = useCallback(
    (emoji: string) => {
      spawnReaction(emoji, 'player', true, true);
    },
    [spawnReaction]
  );

  const handleCancelEmote = useCallback(() => {
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = null;
    }
    setPlayerEmote((prev) => (prev ? null : prev));
    if (activeRigClipRef.current === 'wave' || activeRigClipRef.current === 'jump') {
      activeRigClipRef.current = 'idle';
    }
  }, []);

  const handlePositionCommit = useCallback(
    (pos: Point2D, moving: boolean, target: Point2D | null) => {
      if (moving) {
        handleCancelEmote();
        activeRigClipRef.current = 'walk';
      }
      setPlayerPosition(pos);
      setIsMoving(moving);
      setTargetPosition(target);
      realtimeRef.current?.broadcastPosition('player', pos);
    },
    [handleCancelEmote]
  );

  const handleInteractProp = useCallback((type: MapPropInteractionType) => {
    setActiveModal(type);
  }, []);

  const handleSelectNpc = useCallback((npc: NpcStudent) => {
    setSelectedNpc(npc);
    setActiveModal('npc_profile');
  }, []);

  const handleTeleport = useCallback(
    (x: number, y: number): Point2D => {
      const resolved = resolveWorldCollisions({ x, y }, mapBundle.config);
      setTargetPosition(null);
      setIsMoving(false);
      setPlayerPosition(resolved);
      setNearbyProp(findNearestInteractableProp(resolved, mapBundle.config.props));
      return resolved;
    },
    [mapBundle.config]
  );

  const handlePlayEmote = useCallback((clip: RigClipName) => {
    if (emoteTimerRef.current !== null) {
      window.clearTimeout(emoteTimerRef.current);
      emoteTimerRef.current = null;
    }

    if (clip === 'idle') {
      setPlayerEmote(null);
      activeRigClipRef.current = 'idle';
      soundEffects.playClick();
      return;
    }

    if (clip === 'wave') {
      soundEffects.playWave();
    } else if (clip === 'jump') {
      soundEffects.playJump();
    } else {
      soundEffects.playClick();
    }

    const durationMs = clip === 'wave' ? 1800 : clip === 'jump' ? 950 : 1400;
    const now = Date.now();
    activeRigClipRef.current = clip;
    setPlayerEmote({ clip, startedAt: now, expiresAt: now + durationMs });

    emoteTimerRef.current = window.setTimeout(() => {
      setPlayerEmote(null);
      activeRigClipRef.current = 'idle';
    }, durationMs);
  }, []);

  const handlePlayerClipChange = useCallback((clip: RigClipName) => {
    activeRigClipRef.current = clip;
  }, []);

  const handleNpcQuickInteract = useCallback(
    (npc: NpcStudent, promptText: string, replyText: string) => {
      const now = Date.now();
      setNpcBubbleOverrides((prev) => ({
        ...prev,
        [npc.id]: { text: replyText, expiresAt: now + 6500 },
      }));
      setNpcEmotes((prev) => ({
        ...prev,
        [npc.id]: { clip: 'wave', startedAt: now, expiresAt: now + 1800 },
      }));
      spawnReaction('❤️', npc.id, false, false);
      realtimeRef.current?.sendChatMessage(
        'player',
        playerProfile.nickname,
        `@${npc.nickname} ${promptText}`,
        currentRoomId
      );
      appendMessage({
        id: `msg_npc_reply_${Date.now()}`,
        senderId: npc.id,
        senderName: `${npc.nickname} (${npc.faculty.replace('คณะ', '')})`,
        text: replyText,
        timestamp: Date.now(),
        isMock: true,
        roomId: currentRoomId,
      });
    },
    [appendMessage, currentRoomId, playerProfile.nickname, spawnReaction]
  );

  const handleClaimCoupon = useCallback((couponId: string) => {
    setClaimedCouponIds((prev) => (prev.includes(couponId) ? prev : [...prev, couponId]));
  }, []);

  const handleToggleBlockNpc = useCallback((npcId: string) => {
    setSafetyRecord((prev) => ({
      ...prev,
      blockedNpcIds: prev.blockedNpcIds.includes(npcId)
        ? prev.blockedNpcIds.filter((id) => id !== npcId)
        : [...prev.blockedNpcIds, npcId],
    }));
  }, []);

  const handleToggleMuteNpc = useCallback((npcId: string) => {
    setSafetyRecord((prev) => ({
      ...prev,
      mutedNpcIds: prev.mutedNpcIds.includes(npcId)
        ? prev.mutedNpcIds.filter((id) => id !== npcId)
        : [...prev.mutedNpcIds, npcId],
    }));
  }, []);

  const handleSubmitReport = useCallback(
    (targetId: string, targetName: string, reason: string, detail: string) => {
      setSafetyRecord((prev) => ({
        ...prev,
        reports: [
          ...prev.reports,
          {
            id: `rep_${Date.now()}`,
            targetId,
            targetName,
            reason,
            detail,
            createdAt: Date.now(),
          },
        ],
      }));
    },
    []
  );

  const handleOpenModal = useCallback((modal: Exclude<ModalName, null>) => {
    if (modal === 'safety') setSafetyTargetNpc(null);
    soundEffects.playClick();
    setActiveModal(modal);
  }, []);

  const handleCloseModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const mapAssetsLoaded = useMemo(() => {
    const s = mapBundle.stats;
    return s.configLoaded && s.backgroundLoaded && s.propsLoaded === s.propsTotal;
  }, [mapBundle.stats]);

  // Stable ref-backed QA Hook: window.__NU_CONNECT__ (never goes stale across renders)
  const qaState = {
    playerPosition,
    targetPosition,
    isMoving,
    playerConfig,
    playerProfile,
    activeModal,
    onboardingOpen,
    currentRoomId,
    unlockedRoomIds,
    nearbyProp,
    avatarBundle,
    rigBundle,
    showBones,
    mapAssetsLoaded,
    mapBundle,
    claimedCouponIds,
    safetyRecord,
    chatMessages,
    activeReactions,
    unoState,
    chessState,
    handleTeleport,
    handleSelectAvatarPreset,
    handleCompleteOnboarding,
    handleResetOnboarding,
    handleSwitchRoom,
    handlePlayEmote,
    handleSetMuted,
    spawnReaction,
  };

  const qaStateRef = useRef(qaState);
  qaStateRef.current = qaState;

  useEffect(() => {
    window.__NU_CONNECT__ = {
      getState: () => {
        const s = qaStateRef.current;
        return {
          playerPosition: { ...s.playerPosition },
          targetPosition: s.targetPosition ? { ...s.targetPosition } : null,
          isMoving: s.isMoving,
          avatarConfig: {
            ...s.playerConfig,
            enabledLayerIds: [...s.playerConfig.enabledLayerIds],
          },
          activeModal: s.activeModal,
          onboardingOpen: s.onboardingOpen,
          currentRoomId: s.currentRoomId,
          playerProfile: structuredClone(s.playerProfile),
          nearbyPropId: s.nearbyProp?.id ?? null,
          nearbyInteractionType: s.nearbyProp?.interaction?.type ?? null,
          avatarCatalogLoaded: s.avatarBundle !== null,
          mapAssetsLoaded: s.mapAssetsLoaded,
          mapAssetStats: { ...s.mapBundle.stats },
          claimedCouponIds: [...s.claimedCouponIds],
          blockedNpcIds: [...s.safetyRecord.blockedNpcIds],
          mutedNpcIds: [...s.safetyRecord.mutedNpcIds],
          chatCount: s.chatMessages.length,
        };
      },
      teleportTo: (x, y) => qaStateRef.current.handleTeleport(x, y),
      openModal: (name) => setActiveModal(name),
      closeModal: () => setActiveModal(null),
      setAvatarPreset: (id) => qaStateRef.current.handleSelectAvatarPreset(id),
      getUnoState: () => qaStateRef.current.unoState,
      isMapAssetsLoaded: () => qaStateRef.current.mapAssetsLoaded,
      getPlayerProfile: () => structuredClone(qaStateRef.current.playerProfile),
      completeOnboarding: (profile) => qaStateRef.current.handleCompleteOnboarding(profile),
      resetOnboarding: () => qaStateRef.current.handleResetOnboarding(),
      getRoomsState: () => ({
        currentRoomId: qaStateRef.current.currentRoomId,
        unlockedRoomIds: [...qaStateRef.current.unlockedRoomIds],
        rooms: CAMPUS_ROOMS,
      }),
      switchRoom: (roomId, password) => qaStateRef.current.handleSwitchRoom(roomId, password),
      openNpcProfile: (npcId) => {
        const npc = MOCK_NPCS.find((n) => n.id === npcId);
        if (!npc) return false;
        setSelectedNpc(npc);
        setActiveModal('npc_profile');
        return true;
      },
      getChessState: () => qaStateRef.current.chessState,
      getRigStatus: () => {
        const s = qaStateRef.current;
        const manifest = s.rigBundle?.manifest;
        return {
          rigLoaded: Boolean(s.rigBundle?.loaded),
          activeClip: activeRigClipRef.current,
          boneCount: manifest
            ? Object.keys(manifest.bones).length
            : Object.keys(DEFAULT_RIG_BONES).length,
          showBones: s.showBones,
          outfitRigCount: manifest ? Object.keys(manifest.outfitParts ?? {}).length : 0,
          blinkFaceCount: manifest ? Object.keys(manifest.blinkFaces ?? {}).length : 0,
        };
      },
      playEmote: (clip) => qaStateRef.current.handlePlayEmote(clip),
      setShowBones: (enabled) => setShowBones(Boolean(enabled)),
      getAudioState: () => soundEffects.getState(),
      setMuted: (muted) => qaStateRef.current.handleSetMuted(Boolean(muted)),
      triggerReaction: (emoji, actorId = 'player') =>
        qaStateRef.current.spawnReaction(emoji, actorId, actorId === 'player', true),
      getActiveReactions: () => {
        const now = Date.now();
        return qaStateRef.current.activeReactions
          .filter((item) => item.expiresAt > now)
          .map((item) => ({ actorId: item.actorId, emoji: item.emoji }));
      },
    };
    return () => {
      delete window.__NU_CONNECT__;
    };
  }, []);

  const isAnyOverlayOpen = activeModal !== null || onboardingOpen;

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-sky-100">
      <CampusPlazaCanvas
        mapBundle={mapBundle}
        avatarBundle={avatarBundle}
        rigBundle={rigBundle}
        playerConfig={playerConfig}
        playerProfile={playerProfile}
        currentRoom={currentRoom}
        playerPosition={playerPosition}
        targetPosition={targetPosition}
        npcs={MOCK_NPCS}
        blockedNpcIds={safetyRecord.blockedNpcIds}
        mutedNpcIds={safetyRecord.mutedNpcIds}
        playerBubble={playerBubble}
        npcBubbleOverrides={npcBubbleOverrides}
        playerEmote={playerEmote}
        npcEmotes={npcEmotes}
        activeReactions={activeReactions}
        showBones={showBones}
        dpadVectorRef={dpadVectorRef}
        modalOpen={isAnyOverlayOpen}
        onPositionCommit={handlePositionCommit}
        onNearbyPropChange={setNearbyProp}
        onSetTargetPosition={setTargetPosition}
        onInteractProp={handleInteractProp}
        onSelectNpc={handleSelectNpc}
        onPlayerClipChange={handlePlayerClipChange}
        onCancelEmote={handleCancelEmote}
      />

      <PlazaHud
        playerProfile={playerProfile}
        currentRoom={currentRoom}
        chatMessages={chatMessages}
        nearbyProp={nearbyProp}
        dpadVectorRef={dpadVectorRef}
        claimedCouponsCount={claimedCouponIds.length}
        audioMuted={audioMuted}
        onOpenModal={handleOpenModal}
        onInteractProp={handleInteractProp}
        onSendChat={handleSendChat}
        onPlayEmote={handlePlayEmote}
        onTriggerReaction={handleTriggerReaction}
        onToggleMute={handleToggleMute}
        onResetOnboarding={handleResetOnboarding}
      />

      {(onboardingOpen || activeModal === 'discovery_profile') && (
        <OnboardingModal
          initialProfile={playerProfile}
          catalog={avatarBundle?.catalog ?? null}
          avatarConfig={playerConfig}
          onSelectPreset={handleSelectAvatarPreset}
          onCancel={onboardingOpen ? undefined : () => setActiveModal(null)}
          onComplete={profile => {
            handleCompleteOnboarding(profile);
            setActiveModal(null);
          }}
        />
      )}

      {activeModal === 'npc_profile' && (
        <NpcProfileModal
          npc={selectedNpc}
          catalog={avatarBundle?.catalog ?? null}
          playerProfile={playerProfile}
          onQuickInteract={handleNpcQuickInteract}
          onWalkToSpot={(pos, announce) => {
            handleTeleport(pos.x, pos.y);
            setActiveModal(null);
            showPlayerSpeech(announce);
          }}
          onOpenUno={() => setActiveModal('uno')}
          onOpenChess={() => setActiveModal('chess')}
          onOpenSafety={(npc) => {
            setSafetyTargetNpc(npc);
            setActiveModal('safety');
          }}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'rooms' && (
        <RoomSwitcherModal
          rooms={CAMPUS_ROOMS}
          currentRoomId={currentRoomId}
          unlockedRoomIds={unlockedRoomIds}
          onSwitchRoom={handleSwitchRoom}
          onOpenChess={() => setActiveModal('chess')}
          onOpenUno={() => setActiveModal('uno')}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'wardrobe' && (
        <WardrobeModal
          catalog={avatarBundle?.catalog ?? null}
          config={playerConfig}
          rigLoaded={Boolean(rigBundle?.loaded)}
          showBones={showBones}
          onToggleShowBones={setShowBones}
          onChange={setPlayerConfig}
          onSelectPreset={handleSelectAvatarPreset}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'quick_match' && (
        <QuickMatchModal
          blockedIds={safetyRecord.blockedNpcIds}
          playerProfile={playerProfile}
          catalog={avatarBundle?.catalog ?? null}
          onTeleportAndClose={(point, announce) => {
            handleTeleport(point.x, point.y);
            setActiveModal(null);
            showPlayerSpeech(announce);
          }}
          onOpenUno={() => setActiveModal('uno')}
          onOpenChess={() => setActiveModal('chess')}
          onClose={handleCloseModal}
        />
      )}

      <Suspense fallback={<p role="status" className="fixed inset-x-0 top-20 z-40 bg-white p-4 text-center">กำลังโหลด…</p>}>
        {activeModal === 'games' && <GameHub onClose={handleCloseModal} onHost={() => setActiveModal('live')} />}
        {activeModal === 'activities' && <ActivityHub profile={playerProfile}
          blockedIds={safetyRecord.blockedNpcIds} onClose={handleCloseModal} />}
        {activeModal === 'live' && <Online profile={playerProfile} blockedIds={safetyRecord.blockedNpcIds} onClose={handleCloseModal} />}
      </Suspense>

      {activeModal === 'uno' && (
        <UnoPartyModal
          unoState={unoState}
          setUnoState={setUnoState}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'chess' && (
        <ChessModal
          chessState={chessState}
          setChessState={setChessState}
          chessHistory={chessHistory}
          setChessHistory={setChessHistory}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'cafe_coupon' && (
        <CafeCouponModal
          claimedCouponIds={claimedCouponIds}
          onClaimCoupon={handleClaimCoupon}
          onClose={handleCloseModal}
        />
      )}

      {activeModal === 'safety' && (
        <SafetyModal
          initialTargetNpc={safetyTargetNpc}
          safetyRecord={safetyRecord}
          onToggleBlockNpc={handleToggleBlockNpc}
          onToggleMuteNpc={handleToggleMuteNpc}
          onSubmitReport={handleSubmitReport}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default App;
