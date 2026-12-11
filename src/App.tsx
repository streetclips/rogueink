import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import {
  AtmosphereLayer,
  DescentBanner,
  DescentBannerData,
} from './components/AtmosphereLayer';
import {
  CombatFxState,
  EnemyHitStyle,
  FloatingTextItem,
  INITIAL_COMBAT_FX,
} from './components/CombatVfx';
import { DungeonMap } from './components/DungeonMap';
import { EncounterStage } from './components/EncounterStage';
import { HeroPortrait, InkIcon } from './components/InkArt';
import { DiceTray3D } from './dice/DiceTray3D';
import { FLOORS, HEROES, POTIONS, XP_RANK_THRESHOLDS, floorForArea } from './game/data';
import {
  advanceToNextArea,
  applyDiceResults,
  chooseBonfireOption,
  chooseBossTrophy,
  chooseCrowOption,
  chooseHermitOption,
  confirmPlayerAttack,
  createInitialGame,
  enterChamber,
  finishCurrentChamber,
  getDicePoolForRoll,
  getTotalCombatDamage,
  hasPlayerCombatDecision,
  hunterTrade,
  merchantTrade,
  nextCombatTurn,
  prepareShrineRoll,
  resolveTombShift,
  startCritExplode,
  startFeatReroll,
  useCrowCompanion,
  useHeroSkill,
  usePotion,
} from './game/engine';
import { DiceRollRequest, DiceRollResult, DieKind, GameState, HeroId, PotionId } from './game/types';

const SAVE_KEY = 'rogueink_save_v1';
const AUTO_RESOLVE_KEY = 'rogueink_auto_resolve_v1';

function loadAutoResolvePref(): boolean {
  try {
    return localStorage.getItem(AUTO_RESOLVE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadSavedRun(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (parsed && parsed.screen === 'playing' && parsed.grid?.length === 3) {
      // Backwards-compatible migration if a run was saved in legacy enemy_resolve phase
      if (
        parsed.encounter?.kind === 'combat' &&
        parsed.encounter.subPhase === 'enemy_resolve'
      ) {
        parsed.encounter = {
          ...parsed.encounter,
          subPhase: 'awaiting_player_roll',
          playerDice: [],
          turnNumber: parsed.encounter.turnNumber + 1,
        };
      }
      return parsed;
    }
  } catch {
    // ignore corrupt save
  }
  return null;
}

export const App: React.FC = () => {
  const [state, setState] = useState<GameState | null>(null);
  const [savedRun, setSavedRun] = useState<GameState | null>(() => loadSavedRun());
  const [selectedHero, setSelectedHero] = useState<HeroId>('crusader');
  const [muted, setMuted] = useState(false);
  const [autoResolve, setAutoResolve] = useState<boolean>(() => loadAutoResolvePref());
  const [showDepthModal, setShowDepthModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [showMageSpells, setShowMageSpells] = useState(false);
  const [rollRequest, setRollRequest] = useState<DiceRollRequest | null>(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isResolvingBeat, setIsResolvingBeat] = useState(false);
  const [impactFlash, setImpactFlash] = useState<'crit' | 'miss' | null>(null);
  const [combatFx, setCombatFx] = useState<CombatFxState>(INITIAL_COMBAT_FX);
  const [shakeClass, setShakeClass] = useState<'' | 'shake-light' | 'shake-heavy'>('');
  const [hpChipFlash, setHpChipFlash] = useState<'' | 'flash-dmg' | 'flash-heal'>('');
  const [descentBanner, setDescentBanner] = useState<DescentBannerData | null>(null);
  const rollIdCounter = useRef(1);
  const fxIdCounter = useRef(1);
  const stateRef = useRef<GameState | null>(state);
  stateRef.current = state;
  const timersRef = useRef<number[]>([]);

  const scheduleFx = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllFxTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearAllFxTimers, [clearAllFxTimers]);

  const resetCombatFx = useCallback(() => {
    setCombatFx(INITIAL_COMBAT_FX);
    setIsResolvingBeat(false);
    setShakeClass('');
    setHpChipFlash('');
  }, []);

  const triggerShake = useCallback(
    (heavy: boolean) => {
      setShakeClass('');
      window.requestAnimationFrame(() => {
        setShakeClass(heavy ? 'shake-heavy' : 'shake-light');
      });
      scheduleFx(() => setShakeClass(''), heavy ? 380 : 280);
    },
    [scheduleFx]
  );

  const triggerVignette = useCallback(
    (kind: 'damage' | 'pierce' | 'poison' | 'heal' | 'block') => {
      const key = fxIdCounter.current++;
      setCombatFx((prev) => ({ ...prev, screenVignette: { key, kind } }));
      scheduleFx(() => {
        setCombatFx((prev) =>
          prev.screenVignette?.key === key ? { ...prev, screenVignette: null } : prev
        );
      }, 650);
    },
    [scheduleFx]
  );

  const pushEnemyPopup = useCallback(
    (
      text: string,
      tone: FloatingTextItem['tone'],
      offsetX = 48,
      offsetY = 26,
      delayMs = 0
    ) => {
      const spawn = () => {
        const id = fxIdCounter.current++;
        setCombatFx((prev) => ({
          ...prev,
          enemyPopups: [...prev.enemyPopups, { id, text, tone, offsetX, offsetY }],
        }));
        scheduleFx(() => {
          setCombatFx((prev) => ({
            ...prev,
            enemyPopups: prev.enemyPopups.filter((p) => p.id !== id),
          }));
        }, 950);
      };
      if (delayMs > 0) scheduleFx(spawn, delayMs);
      else spawn();
    },
    [scheduleFx]
  );

  const pushHeroPopup = useCallback(
    (text: string, tone: FloatingTextItem['tone'], delayMs = 0) => {
      const spawn = () => {
        const id = fxIdCounter.current++;
        setCombatFx((prev) => ({
          ...prev,
          heroPopups: [...prev.heroPopups, { id, text, tone }],
        }));
        if (tone === 'enemy_dmg' || tone === 'poison') {
          setHpChipFlash('flash-dmg');
          scheduleFx(() => setHpChipFlash(''), 420);
        } else if (tone === 'heal') {
          setHpChipFlash('flash-heal');
          scheduleFx(() => setHpChipFlash(''), 460);
        }
        scheduleFx(() => {
          setCombatFx((prev) => ({
            ...prev,
            heroPopups: prev.heroPopups.filter((p) => p.id !== id),
          }));
        }, 980);
      };
      if (delayMs > 0) scheduleFx(spawn, delayMs);
      else spawn();
    },
    [scheduleFx]
  );

  const triggerEnemyHit = useCallback(
    (style: EnemyHitStyle) => {
      const key = fxIdCounter.current++;
      setCombatFx((prev) => ({
        ...prev,
        enemyHitKey: key,
        enemyHitStyle: style,
      }));
      if (style === 'crit' || style === 'fire' || style === 'stun') {
        triggerShake(style === 'crit');
      }
    },
    [triggerShake]
  );

  const triggerEnemyLunge = useCallback(
    (result: 'hit' | 'pierce' | 'miss' | 'block') => {
      const key = fxIdCounter.current++;
      setCombatFx((prev) => ({
        ...prev,
        enemyLungeKey: key,
        enemyLungeResult: result,
      }));
    },
    []
  );

  // Auto-save active run
  useEffect(() => {
    if (!state) return;
    if (state.screen === 'playing') {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
        setSavedRun(state);
      } catch {
        // ignore storage quota
      }
    } else if (state.screen === 'gameover' || state.screen === 'victory') {
      try {
        localStorage.removeItem(SAVE_KEY);
        setSavedRun(null);
      } catch {
        // ignore
      }
    }
  }, [state]);

  // Clear toast banner automatically
  useEffect(() => {
    if (!state?.banner) return;
    const t = setTimeout(() => {
      setState((prev) => (prev ? { ...prev, banner: null } : prev));
    }, 2400);
    return () => clearTimeout(t);
  }, [state?.banner]);

  // Trigger physical dice roll helper
  const fireRoll = useCallback(
    (dice: Array<{ id: string; kind: DieKind }>, impulse?: { x: number; y: number }) => {
      if (dice.length === 0 || isRolling) return;
      soundEngine.unlock();
      const nextId = rollIdCounter.current++;
      setIsRolling(true);
      setImpactFlash(null);
      setRollRequest({ id: nextId, dice, impulse });
    },
    [isRolling]
  );

  // Determine whether player can swipe/roll right now
  const canRollNow = useMemo(() => {
    if (!state || state.screen !== 'playing' || isRolling || isResolvingBeat) return false;
    const enc = state.encounter;
    if (!enc) return false;
    if (enc.kind === 'combat') {
      return (
        enc.subPhase === 'awaiting_player_roll' ||
        enc.subPhase === 'awaiting_enemy_roll'
      );
    }
    if (enc.kind === 'skill_room') {
      return enc.step === 'ready';
    }
    return false;
  }, [state, isRolling, isResolvingBeat]);

  const handleTriggerRoll = useCallback(
    (impulse?: { x: number; y: number }) => {
      if (!state || !canRollNow) return;
      const pool = getDicePoolForRoll(state);
      if (pool.length === 0) return;

      setState((prev) => {
        if (!prev || !prev.encounter) return prev;
        const enc = prev.encounter;
        if (enc.kind === 'combat') {
          return {
            ...prev,
            encounter: {
              ...enc,
              subPhase:
                enc.subPhase === 'awaiting_player_roll'
                  ? 'rolling_player'
                  : 'rolling_enemy',
            },
          };
        }
        if (enc.kind === 'skill_room') {
          return { ...prev, encounter: { ...enc, step: 'rolling' } };
        }
        return prev;
      });
      fireRoll(pool, impulse);
    },
    [state, canRollNow, fireRoll]
  );

  // Shake-to-roll support on mobile accelerometers
  useEffect(() => {
    if (!canRollNow) return;
    let lastShake = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const mag = Math.hypot(acc.x ?? 0, acc.y ?? 0, acc.z ?? 0);
      const now = performance.now();
      if (mag > 23 && now - lastShake > 1200) {
        lastShake = now;
        handleTriggerRoll({ x: (acc.x ?? 0) * 0.5, y: -1.4 });
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [canRollNow, handleTriggerRoll]);

  // Handle settled physics dice results
  const handleRollSettled = useCallback(
    (result: DiceRollResult) => {
      setIsRolling(false);
      const hasCrit = result.results.some((r) => r.kind === 'character' && r.face === 6);
      const allMiss =
        result.results.some((r) => r.kind === 'character') &&
        result.results
          .filter((r) => r.kind === 'character')
          .every((r) => r.face === 1);
      if (hasCrit) {
        setImpactFlash('crit');
        scheduleFx(() => setImpactFlash(null), 650);
      } else if (allMiss) {
        setImpactFlash('miss');
        scheduleFx(() => setImpactFlash(null), 550);
      }

      const prev = stateRef.current;
      if (!prev) return;
      let next = applyDiceResults(prev, result.results);

      // Avoid misleading "click 6 to explode" prompt when auto-applying (lethal or Auto mode)
      if (
        next.encounter?.kind === 'combat' &&
        next.encounter.subPhase === 'player_resolve' &&
        (autoResolve || !hasPlayerCombatDecision(next)) &&
        next.encounter.playerDice.some((d) => d.pendingCrit)
      ) {
        const dmg =
          getTotalCombatDamage(next.encounter.playerDice) +
          (next.encounter.enemy.poisonedTurns ? 4 : 0);
        const isKill = dmg >= next.encounter.enemy.hp;
        next = {
          ...next,
          banner: isKill
            ? { text: `¡Golpe letal (${dmg})!`, tone: 'crit' }
            : { text: `Auto · ${dmg} de daño`, tone: 'crit' },
        };
      }

      setState(next);

      const hpLost = prev.hp - next.hp;
      const prevEnc = prev.encounter;
      const nextEnc = next.encounter;

      // Reset stale hit/lunge keys if a room (e.g. Tomb ghost ambush) transitions into combat
      if (prevEnc?.kind !== 'combat' && nextEnc?.kind === 'combat') {
        setCombatFx((c) => ({
          ...c,
          enemyHitKey: 0,
          enemyHitStyle: null,
          enemyLungeKey: 0,
          enemyLungeResult: null,
          enemyDefeated: false,
        }));
      }

      // Enemy counterattack visual & audio juice
      if (
        prevEnc?.kind === 'combat' &&
        (prevEnc.subPhase === 'rolling_enemy' || prevEnc.subPhase === 'awaiting_enemy_roll')
      ) {
        const face = result.results.find((r) => r.kind === 'dungeon')?.face ?? 3;
        if (face === 1) {
          soundEngine.playShieldBlock();
          triggerEnemyLunge('miss');
          pushEnemyPopup('¡FALLA!', 'miss', 42, 54);
        } else if (face === 6) {
          soundEngine.playDamage();
          triggerEnemyLunge('pierce');
          triggerShake(true);
          triggerVignette('pierce');
          pushHeroPopup(`¡PERFORANTE! −${hpLost} HP`, 'enemy_dmg');
        } else if (hpLost <= 0) {
          soundEngine.playShieldBlock();
          triggerEnemyLunge('block');
          triggerVignette('block');
          pushHeroPopup('¡BLOQUEADO!', 'block');
        } else {
          soundEngine.playDamage();
          triggerEnemyLunge('hit');
          triggerShake(false);
          triggerVignette('damage');
          pushHeroPopup(`−${hpLost} HP`, 'enemy_dmg');
        }
        return;
      }

      // Poison die drip during player combat roll
      if (
        prevEnc?.kind === 'combat' &&
        nextEnc?.kind === 'combat' &&
        nextEnc.poisonDie?.triggered &&
        hpLost > 0
      ) {
        soundEngine.playDamage();
        triggerVignette('poison');
        pushHeroPopup(`−${hpLost} HP Veneno`, 'poison');
        return;
      }

      // Non-combat HP loss (trap / tomb / shrine)
      if (hpLost > 0) {
        soundEngine.playDamage();
        triggerShake(false);
        triggerVignette('damage');
        pushHeroPopup(`−${hpLost} HP`, 'enemy_dmg');
      } else if (next.hp > prev.hp) {
        triggerVignette('heal');
        pushHeroPopup(`+${next.hp - prev.hp} HP`, 'heal');
      }
    },
    [
      autoResolve,
      pushEnemyPopup,
      pushHeroPopup,
      scheduleFx,
      triggerEnemyLunge,
      triggerShake,
      triggerVignette,
    ]
  );

  // Execute a combat attack / offensive skill / offensive potion with hit & lethal-defeat juice
  const runEnemyStrikeWithJuice = useCallback(
    (opts: {
      style: EnemyHitStyle;
      primaryPopup: { text: string; tone: FloatingTextItem['tone'] };
      secondaryPopup?: { text: string; tone: FloatingTextItem['tone'] };
      incomingDamage: number;
      sound: 'slash' | 'miss' | 'fire' | 'frost' | 'poison';
      commit: (prev: GameState) => GameState;
    }) => {
      const current = stateRef.current;
      if (!current || current.encounter?.kind !== 'combat' || isResolvingBeat) return;
      const enemy = current.encounter.enemy;
      const isLethal = opts.incomingDamage > 0 && enemy.hp - opts.incomingDamage <= 0;
      const needsBeatBeforeTransition =
        isLethal && (!enemy.isBoss || enemy.bossId === 'ogs_remains');

      // Audio
      if (isLethal) {
        soundEngine.playDefeat();
      } else if (opts.sound === 'miss') {
        soundEngine.playMiss();
      } else if (opts.sound === 'slash') {
        soundEngine.playSlash();
      } else {
        soundEngine.playElemental(opts.sound);
      }

      // Visual strike + floating numbers
      triggerEnemyHit(opts.style);
      if (opts.primaryPopup.text) {
        pushEnemyPopup(opts.primaryPopup.text, opts.primaryPopup.tone, 42, 56);
      }
      if (opts.secondaryPopup) {
        pushEnemyPopup(opts.secondaryPopup.text, opts.secondaryPopup.tone, 66, 62, 150);
      }

      if (needsBeatBeforeTransition) {
        setIsResolvingBeat(true);
        setCombatFx((prev) => ({ ...prev, enemyDefeated: true }));
        scheduleFx(() => {
          setState((prev) => (prev ? opts.commit(prev) : prev));
          setCombatFx((prev) => ({ ...prev, enemyDefeated: false }));
          setIsResolvingBeat(false);
        }, 560);
      } else {
        // Non-lethal OR floor boss (which stays on screen in victory_choice)
        if (!isLethal && enemy.frozenThisTurn && opts.sound === 'slash') {
          pushEnemyPopup('¡Congelado!', 'frost', 64, 48, 220);
        }
        setState((prev) => (prev ? opts.commit(prev) : prev));
      }
    },
    [isResolvingBeat, pushEnemyPopup, scheduleFx, triggerEnemyHit]
  );

  const handleConfirmAttack = useCallback(() => {
    const current = stateRef.current;
    if (!current || current.encounter?.kind !== 'combat' || isResolvingBeat) return;
    const enc = current.encounter;
    const rawDmg = getTotalCombatDamage(enc.playerDice);
    const poisonBonus = enc.enemy.poisonedTurns ? 4 : 0;
    const totalDmg = rawDmg + poisonBonus;
    const isCritStrike =
      rawDmg >= 7 || enc.playerDice.some((d) => d.critBank > 0 || d.backstabbed);

    if (totalDmg === 0) {
      runEnemyStrikeWithJuice({
        style: 'miss',
        primaryPopup: { text: 'FALLO', tone: 'miss' },
        incomingDamage: 0,
        sound: 'miss',
        commit: confirmPlayerAttack,
      });
      return;
    }

    runEnemyStrikeWithJuice({
      style: isCritStrike ? 'crit' : 'slash',
      primaryPopup:
        rawDmg > 0
          ? {
              text: isCritStrike ? `−${rawDmg}!` : `−${rawDmg}`,
              tone: isCritStrike ? 'crit' : 'dmg',
            }
          : { text: '', tone: 'dmg' },
      secondaryPopup:
        poisonBonus > 0
          ? { text: `−${poisonBonus} Veneno`, tone: 'poison' }
          : undefined,
      incomingDamage: totalDmg,
      sound: 'slash',
      commit: confirmPlayerAttack,
    });
  }, [isResolvingBeat, runEnemyStrikeWithJuice]);

  // Smart auto-apply in combat: runs automatically when there are no meaningful
  // tactical decisions left (or whenever Auto mode is enabled to skip decisions).
  const shouldAutoApplyAttack = useMemo(() => {
    if (!state || state.screen !== 'playing' || isRolling || isResolvingBeat) return false;
    const enc = state.encounter;
    if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'player_resolve') return false;
    if (enc.rerollingDieId) return false;
    if (autoResolve) return true;
    return !hasPlayerCombatDecision(state);
  }, [state, isRolling, isResolvingBeat, autoResolve]);

  useEffect(() => {
    if (!shouldAutoApplyAttack) return;
    const timer = window.setTimeout(() => {
      handleConfirmAttack();
    }, 520);
    return () => window.clearTimeout(timer);
  }, [shouldAutoApplyAttack, handleConfirmAttack]);

  const toggleAutoResolve = () => {
    soundEngine.unlock();
    soundEngine.playStep();
    setAutoResolve((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_RESOLVE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Crit explode & Feat single-die physical reroll
  const handleCritExplode = (dieId: string) => {
    if (!state || isRolling) return;
    setState((prev) => (prev ? startCritExplode(prev, dieId) : prev));
    fireRoll([{ id: dieId, kind: 'character' }], {
      x: (Math.random() - 0.5) * 8,
      y: -1.5,
    });
  };

  const handleFeatReroll = (dieId: string, payment: 'weapon' | 'xp' | 'hp') => {
    if (!state || isRolling) return;
    setState((prev) => (prev ? startFeatReroll(prev, dieId, payment) : prev));
    fireRoll([{ id: dieId, kind: 'character' }], {
      x: (Math.random() - 0.5) * 8,
      y: -1.3,
    });
  };

  const handleShrineOffer = (payGold: boolean) => {
    if (!state || isRolling) return;
    setState((prev) => (prev ? prepareShrineRoll(prev, payGold) : prev));
    fireRoll([{ id: 'dungeon', kind: 'dungeon' }], { x: 0, y: -1.2 });
  };

  const toggleMute = () => {
    const next = !muted;
    soundEngine.muted = next;
    setMuted(next);
  };

  const showDescentPlate = useCallback(
    (floor: 1 | 2 | 3 | 4, area: number, isNewFloor: boolean) => {
      const meta = floorForArea(area);
      const key = fxIdCounter.current++;
      setDescentBanner({
        key,
        floor,
        area,
        title: meta.name,
        subtitle: meta.subtitle,
        isNewFloor,
      });
      scheduleFx(() => {
        setDescentBanner((curr) => (curr?.key === key ? null : curr));
      }, isNewFloor ? 1750 : 1350);
    },
    [scheduleFx]
  );

  const startNewRun = (heroId: HeroId) => {
    soundEngine.unlock();
    soundEngine.playStep();
    clearAllFxTimers();
    resetCombatFx();
    setRollRequest(null);
    setIsRolling(false);
    setShowMageSpells(false);
    const fresh = createInitialGame(heroId);
    setState(fresh);
    showDescentPlate(fresh.floor, fresh.area, true);
  };

  const resumeSavedRun = () => {
    if (!savedRun) return;
    soundEngine.unlock();
    soundEngine.playStep();
    clearAllFxTimers();
    resetCombatFx();
    setRollRequest(null);
    setIsRolling(false);
    setState(savedRun);
  };

  // Preview dice shown resting in the 3D tray
  const previewDice = useMemo((): Array<{ id: string; kind: DieKind }> => {
    if (!state) return [];
    const activePool = getDicePoolForRoll(state);
    if (activePool.length > 0) return activePool;
    const idle: Array<{ id: string; kind: DieKind }> = [];
    for (let i = 0; i < state.rank; i++) {
      idle.push({ id: `idle_${i}`, kind: 'character' });
    }
    idle.push({ id: 'idle_dungeon', kind: 'dungeon' });
    if (state.afflictions.includes('poison')) idle.push({ id: 'idle_p', kind: 'poison' });
    if (state.afflictions.includes('curse')) idle.push({ id: 'idle_c', kind: 'curse' });
    return idle;
  }, [state]);

  // ========================
  // 1. TITLE / HERO SELECTION
  // ========================
  if (!state) {
    const hero = HEROES[selectedHero];
    return (
      <div className="app-frame">
        <div className="title-screen">
          <header className="title-masthead">
            <div className="title-crest">
              <InkIcon name="ruby" size={28} />
            </div>
            <h1 className="title-logo">ROGUEINK</h1>
            <p className="title-tagline">
              Crónica de Dados · Adaptación de Mini Rogue
            </p>
          </header>

          {savedRun && (
            <button
              type="button"
              className="resume-banner"
              onClick={resumeSavedRun}
            >
              <div>
                <strong>Continuar expedición</strong>
                <span>
                  {HEROES[savedRun.heroId].name} · Piso {savedRun.floor} · Área{' '}
                  {savedRun.area}/10 · {savedRun.hp} HP
                </span>
              </div>
              <span className="resume-arrow">→</span>
            </button>
          )}

          <section className="hero-selector">
            <h2 className="section-heading">Elige tu Aventurero</h2>
            <div className="hero-tabs">
              {(['crusader', 'rogue', 'mage', 'priestess'] as HeroId[]).map((hid) => (
                <button
                  key={hid}
                  type="button"
                  className={`hero-tab ${selectedHero === hid ? 'is-active' : ''}`}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playStep();
                    setSelectedHero(hid);
                  }}
                >
                  <HeroPortrait heroId={hid} size={52} />
                  <span>{HEROES[hid].name}</span>
                </button>
              ))}
            </div>

            <div className="hero-dossier">
              <div className="dossier-top">
                <HeroPortrait heroId={hero.id} size={74} />
                <div>
                  <h3>
                    {hero.name}{' '}
                    <small className="dossier-title">· {hero.title}</small>
                  </h3>
                  <p className="dossier-desc">{hero.description}</p>
                </div>
              </div>

              <div className="dossier-stats">
                <span>
                  <InkIcon name="hp" size={15} /> {hero.startHp} HP
                </span>
                <span>
                  <InkIcon name="armor" size={15} /> {hero.startArmor} Armadura
                </span>
                <span>
                  <InkIcon name="food" size={15} /> {hero.startFood} Comida
                </span>
                <span>
                  <InkIcon name="gold" size={15} /> {hero.startGold} Oro
                </span>
                {hero.startPotion && (
                  <span>
                    <InkIcon name="potion" size={15} />{' '}
                    {POTIONS[hero.startPotion].name.replace('Poción ', '')}
                  </span>
                )}
              </div>

              <div className="dossier-skills">
                <div className="skill-note">
                  <strong>Combate · {hero.combatSkill.name}:</strong>{' '}
                  {hero.combatSkill.description}
                </div>
                <div className="skill-note">
                  <strong>Exploración · {hero.explorationSkill.name}:</strong>{' '}
                  {hero.explorationSkill.description}
                </div>
              </div>
            </div>
          </section>

          <footer className="title-footer">
            <button
              type="button"
              className="ink-btn ink-btn-crimson ink-btn-lg"
              onClick={() => startNewRun(selectedHero)}
            >
              Descender a Las Cloacas
            </button>
            <p className="rules-footnote">
              4 Pisos · 10 Áreas · Dados 3D físicos · Críticos explosivos (6) y Proezas
            </p>
          </footer>
        </div>
      </div>
    );
  }

  // ========================
  // 2. VICTORY / GAME OVER
  // ========================
  if (state.screen === 'victory' || state.screen === 'gameover') {
    const isVictory = state.screen === 'victory';
    const hero = HEROES[state.heroId];
    return (
      <div className="app-frame">
        <div className="epilogue-screen">
          <div className="epilogue-emblem">
            <InkIcon name={isVictory ? 'ruby' : 'skull'} size={54} />
          </div>
          <h1 className="epilogue-title">
            {isVictory ? 'La Sangre de Og es Tuya' : 'Tu Crónica Termina Aquí'}
          </h1>
          <p className="epilogue-sub">
            {isVictory
              ? `${hero.name} ha vencido a los Restos de Og y escapa de El Bastión Hundido con la gema legendaria.`
              : state.deathCause ?? 'La mazmorra ha reclamado otro aventurero.'}
          </p>

          <div className="epilogue-stats">
            <div>
              <span>Piso alcanzado</span>
              <strong>
                {state.floor} · Área {state.area}/10
              </strong>
            </div>
            <div>
              <span>Rango final</span>
              <strong>
                Rango {state.rank} ({state.xp} XP)
              </strong>
            </div>
            <div>
              <span>Enemigos abatidos</span>
              <strong>{state.stats.monstersSlain}</strong>
            </div>
            <div>
              <span>Jefes derrotados</span>
              <strong>{state.stats.bossesSlain}</strong>
            </div>
            <div>
              <span>Críticos (6)</span>
              <strong>{state.stats.critsRolled}</strong>
            </div>
            <div>
              <span>Cámaras exploradas</span>
              <strong>{state.stats.chambersExplored}</strong>
            </div>
          </div>

          <div className="epilogue-actions">
            <button
              type="button"
              className="ink-btn ink-btn-crimson ink-btn-lg"
              onClick={() => startNewRun(state.heroId)}
            >
              Reintentar con {hero.name}
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => setState(null)}
            >
              Elegir otro héroe
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ========================
  // 3. MAIN PLAYING VIEW
  // ========================
  const hero = HEROES[state.heroId];
  const floorMeta = floorForArea(state.area);
  const nextRankXp =
    state.rank < 4 ? XP_RANK_THRESHOLDS[(state.rank + 1) as 2 | 3 | 4] : 18;
  const inCombat = state.encounter?.kind === 'combat';
  const onMap = state.encounter === null && !state.pendingAreaTransition;
  const compactTray =
    state.encounter?.kind === 'merchant' ||
    state.encounter?.kind === 'hunter' ||
    state.encounter?.kind === 'hermit' ||
    state.encounter?.kind === 'bonfire' ||
    state.encounter?.kind === 'crow';

  const canUseHeroSkill =
    state.heroSkillsReady &&
    !isRolling &&
    !isResolvingBeat &&
    !shouldAutoApplyAttack &&
    ((inCombat &&
      state.encounter?.kind === 'combat' &&
      state.encounter.subPhase !== 'victory_choice' &&
      state.heroId !== 'rogue') ||
      onMap);

  return (
    <div className={`app-frame floor-theme-${state.floor}`}>
      {/* Floor ambient particles & persistent affliction edge cues */}
      <AtmosphereLayer floor={state.floor} afflictions={state.afflictions} />

      {/* Brief non-blocking Floor / Area descent banner */}
      <DescentBanner data={descentBanner} />

      {/* Screen-level combat impact vignettes */}
      {combatFx.screenVignette && (
        <div
          key={combatFx.screenVignette.key}
          className={`screen-vignette vignette-${combatFx.screenVignette.kind}`}
          aria-hidden="true"
        />
      )}
      {inCombat && state.hp <= 4 && (
        <div className="low-hp-vignette" aria-hidden="true" />
      )}

      <div className={`game-layout ${shakeClass}`}>
        {/* TOP COMPACT HUD */}
        <header className="hud-header">
          <div className="hud-top-row">
            <button
              type="button"
              className="floor-pill"
              onClick={() => setShowDepthModal(true)}
            >
              <InkIcon name="map" size={15} />
              <span>
                P{state.floor} · {floorMeta.name} · Á{state.area}/10
              </span>
            </button>

            <div className="hud-controls">
              <button
                type="button"
                className={`auto-toggle-btn ${autoResolve ? 'is-on' : ''}`}
                aria-pressed={autoResolve}
                title={
                  autoResolve
                    ? 'Auto activo: omite Proezas, Puñalada y Críticos y aplica el daño al instante'
                    : 'Resolución inteligente: solo pausa cuando hay decisiones útiles (toca para activar Auto)'
                }
                onClick={toggleAutoResolve}
              >
                <span className="auto-dot" aria-hidden="true" />
                <span>Auto</span>
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                onClick={toggleMute}
              >
                <InkIcon name={muted ? 'sound_off' : 'sound_on'} size={17} />
              </button>
              <button
                type="button"
                className="icon-btn"
                title="Volver al menú"
                onClick={() => setState(null)}
              >
                ☰
              </button>
            </div>
          </div>

          <div className="hud-stats-row">
            <div className={`stat-chip stat-hp ${state.hp <= 4 ? 'is-low' : ''} ${hpChipFlash}`}>
              <InkIcon name="hp" size={15} />
              <span>
                {state.hp}/{state.maxHp}
              </span>
            </div>
            <div className="stat-chip">
              <InkIcon name="armor" size={15} />
              <span>
                {state.armor}
                {state.tempArmor > 0 ? `+${state.tempArmor}` : ''}
              </span>
            </div>
            <div className={`stat-chip ${state.food === 0 ? 'is-low' : ''}`}>
              <InkIcon name="food" size={15} />
              <span>{state.food}</span>
            </div>
            <div className="stat-chip stat-gold">
              <InkIcon name="gold" size={15} />
              <span>{state.gold}</span>
            </div>
            <div className="stat-chip stat-xp" title={`Rango ${state.rank}: ${state.rank} dados blancos`}>
              <InkIcon name="dice" size={15} />
              <span>
                R{state.rank} ({state.xp}/{nextRankXp})
              </span>
            </div>
          </div>

          {/* Hero floating combat feedback (damage taken / blocked / healed) */}
          {combatFx.heroPopups.length > 0 && (
            <div className="hero-popup-layer" aria-hidden="true">
              {combatFx.heroPopups.map((p) => (
                <span key={p.id} className={`vfx-float-num hero-float tone-${p.tone}`}>
                  {p.text}
                </span>
              ))}
            </div>
          )}

          {(state.afflictions.length > 0 || state.weaponCharges > 0) && (
            <div className="hud-status-strip">
              {state.afflictions.includes('poison') && (
                <span className="status-badge badge-poison">
                  <InkIcon name="poison" size={13} /> Veneno
                </span>
              )}
              {state.afflictions.includes('curse') && (
                <span className="status-badge badge-curse">
                  <InkIcon name="curse" size={13} /> Maldición
                </span>
              )}
              {state.afflictions.includes('blindness') && (
                <span className="status-badge badge-blind">
                  <InkIcon name="blindness" size={13} /> Ceguera
                </span>
              )}
              {state.weaponCharges > 0 && (
                <span className="status-badge badge-weapon">
                  <InkIcon name="sword" size={13} /> Arma ×{state.weaponCharges}
                </span>
              )}
            </div>
          )}
        </header>

        {/* FLOATING INK BANNER */}
        {state.banner && (
          <div className={`ink-toast tone-${state.banner.tone}`}>
            {state.banner.text}
          </div>
        )}

        {/* UPPER STAGE: DUNGEON CHAMBER MAP OR ACTIVE ENCOUNTER */}
        <main className="main-stage">
          {state.encounter === null ? (
            <DungeonMap
              state={state}
              onSelectChamber={(r, c) => {
                soundEngine.playStep();
                resetCombatFx();
                setState((prev) => (prev ? enterChamber(prev, r, c) : prev));
              }}
              onAdvanceArea={() => {
                soundEngine.playStep();
                resetCombatFx();
                const prev = stateRef.current;
                if (!prev) return;
                const next = advanceToNextArea(prev);
                setState(next);
                if (next.screen === 'playing' && next.area !== prev.area) {
                  showDescentPlate(next.floor, next.area, next.floor !== prev.floor);
                }
              }}
            />
          ) : (
            <EncounterStage
              state={state}
              isRolling={isRolling}
              isResolvingBeat={isResolvingBeat}
              isAutoResolving={shouldAutoApplyAttack}
              autoResolve={autoResolve}
              combatFx={combatFx}
              onTriggerRoll={() => handleTriggerRoll()}
              onCritExplode={handleCritExplode}
              onFeatReroll={handleFeatReroll}
              onBackstabDie={(dieId) => {
                soundEngine.playSlash();
                setState((prev) =>
                  prev ? useHeroSkill(prev, { backstabDieId: dieId }) : prev
                );
              }}
              onConfirmAttack={handleConfirmAttack}
              onNextCombatTurn={() => {
                soundEngine.playStep();
                setState((prev) => (prev ? nextCombatTurn(prev) : prev));
              }}
              onBossTrophy={(t) => {
                soundEngine.playHeal();
                setState((prev) => (prev ? chooseBossTrophy(prev, t) : prev));
              }}
              onTombShift={(d) => {
                soundEngine.playStep();
                setState((prev) => (prev ? resolveTombShift(prev, d) : prev));
              }}
              onShrineOffer={handleShrineOffer}
              onBonfireChoice={(c) => {
                soundEngine.playHeal();
                setState((prev) => (prev ? chooseBonfireOption(prev, c) : prev));
              }}
              onHermitChoice={(c, p) => {
                soundEngine.playHeal();
                setState((prev) => (prev ? chooseHermitOption(prev, c, p) : prev));
              }}
              onCrowChoice={(feed) => {
                soundEngine.playStep();
                setState((prev) => (prev ? chooseCrowOption(prev, feed) : prev));
              }}
              onMerchantTrade={(a) => {
                soundEngine.playStep();
                setState((prev) => (prev ? merchantTrade(prev, a) : prev));
              }}
              onHunterTrade={(a) => {
                soundEngine.playStep();
                setState((prev) => (prev ? hunterTrade(prev, a) : prev));
              }}
              onFinishChamber={() => {
                soundEngine.playStep();
                setState((prev) => (prev ? finishCurrentChamber(prev) : prev));
              }}
            />
          )}
        </main>

        {/* UTILITY STRIP: HERO SKILL + POTIONS + CROW */}
        <section className="utility-belt" aria-label="Habilidades y pociones">
          <button
            type="button"
            disabled={!canUseHeroSkill}
            className={`belt-chip belt-skill ${state.heroSkillsReady ? 'is-ready' : 'is-spent'}`}
            onClick={() => {
              if (!canUseHeroSkill) return;
              if (state.heroId === 'mage' && inCombat) {
                setShowMageSpells((v) => !v);
                return;
              }
              if (inCombat && state.heroId === 'crusader') {
                const dmg = Math.max(2, (state.armor + state.tempArmor) * 2);
                runEnemyStrikeWithJuice({
                  style: 'stun',
                  primaryPopup: { text: `−${dmg} Aturdir!`, tone: 'crit' },
                  incomingDamage: dmg,
                  sound: 'slash',
                  commit: (prev) => useHeroSkill(prev),
                });
                return;
              }
              if (state.heroId === 'priestess') {
                const healAmt = inCombat ? 4 : 2;
                soundEngine.playHeal();
                triggerVignette('heal');
                pushHeroPopup(`+${healAmt} HP`, 'heal');
                setState((prev) => (prev ? useHeroSkill(prev) : prev));
                return;
              }
              soundEngine.playHeal();
              setState((prev) => (prev ? useHeroSkill(prev) : prev));
            }}
          >
            <span className="belt-tag">{inCombat ? 'Combate' : 'Explor.'}</span>
            <strong>
              {inCombat ? hero.combatSkill.name : hero.explorationSkill.name}
            </strong>
          </button>

          {state.hasCrow && (
            <button
              type="button"
              disabled={state.crowUsedThisFloor || !onMap}
              className={`belt-chip ${!state.crowUsedThisFloor && onMap ? 'is-ready' : 'is-spent'}`}
              onClick={() => {
                soundEngine.playStep();
                setState((prev) => (prev ? useCrowCompanion(prev) : prev));
              }}
            >
              <InkIcon name="crow" size={15} />
              <strong>Cuervo</strong>
            </button>
          )}

          {[0, 1].map((slotIdx) => {
            const pid: PotionId | undefined = state.potions[slotIdx];
            if (!pid) {
              return (
                <div key={slotIdx} className="belt-chip belt-empty">
                  <InkIcon name="potion" size={14} />
                  <span>Vacío</span>
                </div>
              );
            }
            const pDef = POTIONS[pid];
            const usable =
              !isRolling &&
              !isResolvingBeat &&
              !shouldAutoApplyAttack &&
              (pDef.category === 'offensive'
                ? inCombat &&
                  state.encounter?.kind === 'combat' &&
                  state.encounter.subPhase !== 'victory_choice'
                : pid === 'perception'
                  ? (state.encounter?.kind === 'skill_room' &&
                      state.encounter.step === 'ready') ||
                    state.afflictions.includes('blindness')
                  : pid === 'holy'
                    ? state.afflictions.length > 0
                    : state.hp < state.maxHp);

            return (
              <button
                key={pid}
                type="button"
                disabled={!usable}
                className={`belt-chip belt-potion ${usable ? 'is-ready' : ''}`}
                style={{ borderColor: usable ? pDef.accent : undefined }}
                title={pDef.description}
                onClick={() => {
                  if (!usable) return;
                  if (pid === 'fire') {
                    runEnemyStrikeWithJuice({
                      style: 'fire',
                      primaryPopup: { text: '−7 Fuego!', tone: 'fire' },
                      incomingDamage: 7,
                      sound: 'fire',
                      commit: (prev) => usePotion(prev, pid),
                    });
                    return;
                  }
                  if (pid === 'frost') {
                    runEnemyStrikeWithJuice({
                      style: 'frost',
                      primaryPopup: { text: '¡Congelado!', tone: 'frost' },
                      incomingDamage: 0,
                      sound: 'frost',
                      commit: (prev) => usePotion(prev, pid),
                    });
                    return;
                  }
                  if (pid === 'poison') {
                    runEnemyStrikeWithJuice({
                      style: 'poison',
                      primaryPopup: { text: '−4 Veneno', tone: 'poison' },
                      incomingDamage: 4,
                      sound: 'poison',
                      commit: (prev) => usePotion(prev, pid),
                    });
                    return;
                  }
                  soundEngine.playHeal();
                  if (pid === 'healing') {
                    triggerVignette('heal');
                    pushHeroPopup('+6 HP', 'heal');
                  } else if (pid === 'holy') {
                    triggerVignette('heal');
                    pushHeroPopup('Purificado', 'heal');
                  }
                  setState((prev) => (prev ? usePotion(prev, pid) : prev));
                }}
              >
                <span
                  className="potion-dot"
                  style={{ backgroundColor: pDef.accent }}
                />
                <strong>{pDef.name.replace('Poción ', '')}</strong>
              </button>
            );
          })}
        </section>

        {/* MAGE CONJURATION POPOVER */}
        {showMageSpells && inCombat && state.heroId === 'mage' && state.heroSkillsReady && (
          <div className="mage-spell-bar">
            <span>Conjuración:</span>
            {(['fire', 'frost', 'poison'] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                disabled={isResolvingBeat}
                className="ink-btn ink-btn-sm"
                onClick={() => {
                  setShowMageSpells(false);
                  if (sp === 'fire') {
                    runEnemyStrikeWithJuice({
                      style: 'fire',
                      primaryPopup: { text: '−7 Fuego!', tone: 'fire' },
                      incomingDamage: 7,
                      sound: 'fire',
                      commit: (prev) => useHeroSkill(prev, { mageSpell: 'fire' }),
                    });
                  } else if (sp === 'frost') {
                    runEnemyStrikeWithJuice({
                      style: 'frost',
                      primaryPopup: { text: '¡Congelado!', tone: 'frost' },
                      incomingDamage: 0,
                      sound: 'frost',
                      commit: (prev) => useHeroSkill(prev, { mageSpell: 'frost' }),
                    });
                  } else {
                    runEnemyStrikeWithJuice({
                      style: 'poison',
                      primaryPopup: { text: '−4 Veneno', tone: 'poison' },
                      incomingDamage: 4,
                      sound: 'poison',
                      commit: (prev) => useHeroSkill(prev, { mageSpell: 'poison' }),
                    });
                  }
                }}
              >
                {sp === 'fire' ? 'Fuego (7)' : sp === 'frost' ? 'Escarcha' : 'Veneno (4/t)'}
              </button>
            ))}
          </div>
        )}

        {/* LOWER STAGE: 3D PHYSICS DICE TRAY */}
        <section
          className={`dice-stage ${compactTray ? 'is-compact' : ''}`}
          aria-label="Bandeja de dados 3D"
        >
          <DiceTray3D
            previewDice={previewDice}
            rollRequest={rollRequest}
            onRollSettled={handleRollSettled}
            canSwipeRoll={canRollNow}
            onSwipeRoll={(imp) => handleTriggerRoll(imp)}
            impactFlash={impactFlash}
            floor={state.floor}
            hintText={
              state.encounter?.kind === 'combat'
                ? state.encounter.subPhase === 'awaiting_enemy_roll'
                  ? 'Desliza o toca · Dado Negro (Contraataque)'
                  : `Desliza o toca · Atacar (${state.rank} ${state.rank === 1 ? 'dado' : 'dados'})`
                : 'Desliza o toca la bandeja para lanzar'
            }
          />
        </section>

        {/* LIVE 1-LINE INK CHRONICLE BAR */}
        <button
          type="button"
          className="chronicle-ticker"
          onClick={() => setShowLogModal(true)}
        >
          <span className="ticker-dot">✒</span>
          <span className="ticker-text">
            {state.log[0]?.text ?? 'La crónica comienza...'}
          </span>
          <span className="ticker-more">Crónica ({state.log.length})</span>
        </button>
      </div>

      {/* DEPTH MAP MODAL (4 FLOORS / 10 AREAS) */}
      {showDepthModal && (
        <div
          className="ink-modal-backdrop"
          onClick={() => setShowDepthModal(false)}
        >
          <div className="ink-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Profundidad de la Mazmorra</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowDepthModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="depth-list">
              {FLOORS.map((f) => (
                <div
                  key={f.floor}
                  className={`depth-floor ${state.floor === f.floor ? 'is-current' : ''}`}
                >
                  <div className="depth-floor-name">
                    <strong>
                      Piso {f.floor}: {f.name}
                    </strong>
                    <span>{f.subtitle}</span>
                  </div>
                  <div className="depth-areas">
                    {f.areas.map((a) => (
                      <span
                        key={a}
                        className={[
                          'depth-node',
                          a < state.area ? 'is-done' : '',
                          a === state.area ? 'is-now' : '',
                          a === f.bossArea ? 'is-boss' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {a === 10 ? '♦ 10' : a === f.bossArea ? `☠ ${a}` : a}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CHRONICLE LOG MODAL */}
      {showLogModal && (
        <div
          className="ink-modal-backdrop"
          onClick={() => setShowLogModal(false)}
        >
          <div className="ink-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>Crónica de Tinta</h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowLogModal(false)}
              >
                ✕
              </button>
            </div>
            <ul className="chronicle-list">
              {state.log.map((entry) => (
                <li key={entry.id} className={`log-item tone-${entry.tone}`}>
                  <span className="log-loc">
                    P{entry.floor}·Á{entry.area}
                  </span>
                  <span>{entry.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
