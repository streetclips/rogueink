import React, { useEffect, useState } from 'react';
import {
  ALL_POTION_IDS,
  ARMORY_SUCCESS_TABLE,
  POTIONS,
  SHRINE_TABLE,
  TOMB_TABLE,
  TRAP_SUCCESS_TABLE,
  TREASURE_SUCCESS_TABLE,
  getTrapFailDescription,
} from '../game/data';
import { getDieTotalDamage, getTotalCombatDamage } from '../game/engine';
import { GameState, PotionId, RolledDie } from '../game/types';
import { CombatFxState, EnemyStatusOverlay, EnemyStrikeOverlay } from './CombatVfx';
import { ChamberIllustration, InkIcon } from './InkArt';

interface EncounterStageProps {
  state: GameState;
  isRolling: boolean;
  isResolvingBeat: boolean;
  isAutoResolving: boolean;
  autoResolve: boolean;
  combatFx: CombatFxState;
  onTriggerRoll: () => void;
  onCritExplode: (dieId: string) => void;
  onFeatReroll: (dieId: string, payment: 'weapon' | 'xp' | 'hp') => void;
  onBackstabDie: (dieId: string) => void;
  onConfirmAttack: () => void;
  onNextCombatTurn: () => void;
  onBossTrophy: (t: 'armor' | 'heal' | 'potion') => void;
  onTombShift: (delta: -1 | 0 | 1) => void;
  onShrineOffer: (payGold: boolean) => void;
  onBonfireChoice: (c: 'sharpen' | 'forage' | 'rest') => void;
  onHermitChoice: (c: 'brew' | 'pray' | 'rest' | 'tunnel', p?: PotionId) => void;
  onCrowChoice: (feed: boolean) => void;
  onMerchantTrade: (
    action:
      | { kind: 'buy_food' }
      | { kind: 'buy_bandage' }
      | { kind: 'buy_elixir' }
      | { kind: 'buy_armor' }
      | { kind: 'buy_potion'; potionId: PotionId }
      | { kind: 'sell_potion'; potionId: PotionId }
      | { kind: 'sell_armor' }
  ) => void;
  onHunterTrade: (
    action: 'buy_ration' | 'buy_camp_meal' | 'buy_poison_potion' | 'buy_fire_potion'
  ) => void;
  onFinishChamber: () => void;
}

export const EncounterStage: React.FC<EncounterStageProps> = ({
  state,
  isRolling,
  isResolvingBeat,
  isAutoResolving,
  autoResolve,
  combatFx,
  onTriggerRoll,
  onCritExplode,
  onFeatReroll,
  onBackstabDie,
  onConfirmAttack,
  onNextCombatTurn,
  onBossTrophy,
  onTombShift,
  onShrineOffer,
  onBonfireChoice,
  onHermitChoice,
  onCrowChoice,
  onMerchantTrade,
  onHunterTrade,
  onFinishChamber,
}) => {
  const [selectedFeatDieId, setSelectedFeatDieId] = useState<string | null>(null);
  const enc = state.encounter;

  // Delayed "damage chunk" HP trail for the enemy health bar
  const enemyId = enc?.kind === 'combat' ? enc.enemy.id : null;
  const enemyMaxHp = enc?.kind === 'combat' ? enc.enemy.maxHp : 1;
  const displayedEnemyHp =
    enc?.kind === 'combat'
      ? combatFx.enemyDefeated || enc.subPhase === 'victory_choice'
        ? 0
        : enc.enemy.hp
      : 0;
  const targetHpPct = Math.max(0, Math.min(100, (displayedEnemyHp / enemyMaxHp) * 100));
  const [trailHpPct, setTrailHpPct] = useState(targetHpPct);

  // Snap trail immediately when a new enemy enters
  useEffect(() => {
    setTrailHpPct(targetHpPct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enemyId]);

  // Drain trail smoothly after a brief dramatic pause when HP drops
  useEffect(() => {
    if (targetHpPct >= trailHpPct) {
      setTrailHpPct(targetHpPct);
      return;
    }
    const timer = setTimeout(() => {
      setTrailHpPct(targetHpPct);
    }, 260);
    return () => clearTimeout(timer);
  }, [targetHpPct, trailHpPct]);

  if (!enc) return null;

  const busy = isRolling || isResolvingBeat || isAutoResolving;

  // 1. COMBAT ENCOUNTER
  if (enc.kind === 'combat') {
    const enemy = enc.enemy;
    const hpPct = targetHpPct;
    const isDefeatedVisual = combatFx.enemyDefeated || enc.subPhase === 'victory_choice';
    const hasPendingCrit = enc.playerDice.some((d) => d.pendingCrit);
    const totalDmg = getTotalCombatDamage(enc.playerDice);
    const selectedDie: RolledDie | undefined = enc.playerDice.find(
      (d) => d.id === selectedFeatDieId
    );
    const hitAnimClass =
      combatFx.enemyHitKey > 0 && combatFx.enemyHitStyle
        ? combatFx.enemyHitStyle === 'crit' || combatFx.enemyHitStyle === 'fire'
          ? 'anim-enemy-hit-heavy'
          : combatFx.enemyHitStyle === 'miss'
            ? 'anim-enemy-dodge'
            : 'anim-enemy-hit'
        : '';
    const lungeAnimClass =
      combatFx.enemyLungeKey > 0 && combatFx.enemyLungeResult
        ? combatFx.enemyLungeResult === 'miss'
          ? 'anim-enemy-whiff'
          : combatFx.enemyLungeResult === 'pierce'
            ? 'anim-enemy-lunge-heavy'
            : 'anim-enemy-lunge'
        : '';

    return (
      <div className="encounter-stage stage-enter">
        <div
          key={enemy.id}
          className={[
            'combat-header',
            'combat-header-enter',
            enemy.isBoss ? 'is-boss-header' : '',
            enemy.phase === 2 ? 'is-phase2' : '',
            enemy.poisonedTurns ? 'has-poison-aura' : '',
            enemy.frozenThisTurn ? 'has-frost-aura' : '',
            isDefeatedVisual ? 'is-defeated' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {/* Floating combat damage / status numbers */}
          {combatFx.enemyPopups.length > 0 && (
            <div className="vfx-popup-layer" aria-hidden="true">
              {combatFx.enemyPopups.map((p) => (
                <span
                  key={p.id}
                  className={`vfx-float-num tone-${p.tone}`}
                  style={{
                    left: `${p.offsetX ?? 50}%`,
                    top: `${p.offsetY ?? 26}%`,
                  }}
                >
                  {p.text}
                </span>
              ))}
            </div>
          )}

          <div
            className={[
              'combat-art-mini',
              enemy.frozenThisTurn && !isDefeatedVisual ? 'art-frozen' : '',
              enemy.poisonedTurns && !isDefeatedVisual ? 'art-poisoned' : '',
              isDefeatedVisual ? 'art-defeated' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <div key={`lunge-${combatFx.enemyLungeKey}`} className={`combat-art-motion ${lungeAnimClass}`}>
              <div key={`hit-${combatFx.enemyHitKey}`} className={`combat-art-motion ${hitAnimClass}`}>
                <ChamberIllustration
                  type={enemy.isBoss ? 'boss' : 'monster'}
                  bossId={enemy.bossId}
                  enemyName={enemy.name}
                />
              </div>
            </div>

            <EnemyStatusOverlay
              poisoned={enemy.poisonedTurns}
              frozen={enemy.frozenThisTurn}
              defeated={isDefeatedVisual}
            />
            <EnemyStrikeOverlay
              hitKey={combatFx.enemyHitKey}
              style={combatFx.enemyHitStyle}
            />
          </div>

          <div className="combat-enemy-meta">
            <div className="enemy-title-row">
              <h3>{enemy.name}</h3>
              <span className="enemy-dmg-badge" title="Daño del enemigo">
                <InkIcon name="sword" size={14} /> {enemy.damage}
              </span>
            </div>
            <p className="enemy-subtitle">{enemy.subtitle}</p>
            <div
              key={`hpbar-${combatFx.enemyHitKey}`}
              className={`ink-hp-bar ${combatFx.enemyHitKey > 0 && combatFx.enemyHitStyle !== 'miss' ? 'hp-bar-jolt' : ''}`}
            >
              <div className="ink-hp-trail" style={{ width: `${trailHpPct}%` }} />
              <div className="ink-hp-fill" style={{ width: `${hpPct}%` }} />
              <span className="ink-hp-label">
                HP {displayedEnemyHp} / {enemy.maxHp}
              </span>
            </div>
            <div className="enemy-tags">
              {enemy.poisonedTurns && (
                <span className="ink-tag tag-poison">Veneno (−4/turno)</span>
              )}
              {enemy.frozenThisTurn && (
                <span className="ink-tag tag-frost">Congelado</span>
              )}
              <span className="ink-tag">
                Botín:{' '}
                {enemy.bossId === 'ogs_remains' && enemy.phase === 2
                  ? '♦ La Sangre de Og'
                  : `+${enemy.rewardXp} XP · +${enemy.rewardGold} Oro${enemy.isBoss && enemy.bossId !== 'ogs_remains' ? ' · Trofeo' : ''}`}
              </span>
            </div>
          </div>
        </div>

        {/* Combat reference strip: Boss ability + Dungeon Die counterattack odds */}
        <div className="outcome-ledger ledger-compact">
          {enemy.abilityName && enemy.abilityDesc && (
            <div className="ledger-row row-bad">
              <span className="ledger-key">☠ {enemy.abilityName}</span>
              <span className="ledger-val">{enemy.abilityDesc}</span>
            </div>
          )}
          <div className="ledger-row">
            <span className="ledger-key">Dado Negro</span>
            <span className="ledger-val">
              <b>1</b> Falla · <b>2–5</b> −{Math.max(0, enemy.damage - (state.armor + state.tempArmor))} HP ·{' '}
              <b className="txt-crimson">6</b> Perforante (−{enemy.damage} HP)
            </span>
          </div>
        </div>

        <p className="encounter-narration">{enc.lastSummary}</p>

        {/* Rolled Dice Interactive Strip during player_resolve */}
        {enc.subPhase === 'player_resolve' && enc.playerDice.length > 0 && (
          <div className="rolled-dice-panel">
            <div className="rolled-dice-chips">
              {enc.playerDice.map((d, idx) => {
                const dmg = getDieTotalDamage(d);
                const isSelected = selectedFeatDieId === d.id;
                return (
                  <button
                    key={`${d.id}-${d.face}-${d.critBank}-${d.backstabbed ? 1 : 0}`}
                    type="button"
                    disabled={busy}
                    style={{ animationDelay: `${idx * 55}ms` }}
                    onClick={() => {
                      if (d.pendingCrit) {
                        setSelectedFeatDieId(null);
                        onCritExplode(d.id);
                      } else if (!d.featUsed || (state.heroId === 'rogue' && state.heroSkillsReady)) {
                        setSelectedFeatDieId(isSelected ? null : d.id);
                      }
                    }}
                    className={[
                      'die-chip',
                      'die-chip-pop',
                      d.pendingCrit ? 'chip-crit' : '',
                      d.critFizzled || (d.face === 1 && d.critBank === 0) ? 'chip-miss' : '',
                      d.backstabbed ? 'chip-boost' : '',
                      isSelected ? 'chip-selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="chip-face">
                      {d.critFizzled ? '✗' : d.pendingCrit ? '6!' : dmg}
                    </span>
                    <span className="chip-hint">
                      {d.pendingCrit
                        ? 'Explotar'
                        : d.backstabbed
                          ? '×2'
                          : d.featUsed
                            ? 'Usado'
                            : 'Proeza'}
                    </span>
                  </button>
                );
              })}

              {enc.poisonDie && (
                <div
                  className={`die-chip die-chip-pop chip-poison ${enc.poisonDie.triggered ? 'is-triggered' : ''}`}
                >
                  <InkIcon name="poison" size={16} />
                  <span className="chip-hint">
                    {enc.poisonDie.triggered ? '−1 HP' : 'Salvo'}
                  </span>
                </div>
              )}

              {enc.curseDie && (
                <div
                  className={`die-chip die-chip-pop chip-curse ${enc.curseDie.triggered ? 'is-triggered' : ''}`}
                >
                  <InkIcon name="curse" size={16} />
                  <span className="chip-hint">
                    {enc.curseDie.triggered ? '−1 dados' : 'Salvo'}
                  </span>
                </div>
              )}
            </div>

            {/* Feat / Backstab drawer when a die is selected */}
            {selectedDie && !selectedDie.pendingCrit && (
              <div className="feat-drawer">
                <span className="feat-label">Manipular dado ({getDieTotalDamage(selectedDie)}):</span>
                <div className="feat-actions">
                  {!selectedDie.featUsed && state.weaponCharges > 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      className="ink-btn ink-btn-sm ink-btn-gold"
                      onClick={() => {
                        setSelectedFeatDieId(null);
                        onFeatReroll(selectedDie.id, 'weapon');
                      }}
                    >
                      Arma gratis ({state.weaponCharges})
                    </button>
                  )}
                  {!selectedDie.featUsed && state.xp >= 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      className="ink-btn ink-btn-sm"
                      onClick={() => {
                        setSelectedFeatDieId(null);
                        onFeatReroll(selectedDie.id, 'xp');
                      }}
                    >
                      Relanzar (−1 XP)
                    </button>
                  )}
                  {!selectedDie.featUsed && state.hp > 2 && (
                    <button
                      type="button"
                      disabled={busy}
                      className="ink-btn ink-btn-sm ink-btn-crimson"
                      onClick={() => {
                        setSelectedFeatDieId(null);
                        onFeatReroll(selectedDie.id, 'hp');
                      }}
                    >
                      Relanzar (−2 HP)
                    </button>
                  )}
                  {state.heroId === 'rogue' &&
                    state.heroSkillsReady &&
                    !selectedDie.backstabbed &&
                    getDieTotalDamage(selectedDie) > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        className="ink-btn ink-btn-sm ink-btn-gold"
                        onClick={() => {
                          setSelectedFeatDieId(null);
                          onBackstabDie(selectedDie.id);
                        }}
                      >
                        Puñalada ×2
                      </button>
                    )}
                </div>
              </div>
            )}

            <div className="combat-action-row">
              {isAutoResolving ? (
                <div className="auto-resolve-bar" role="status" aria-live="polite">
                  <span className="auto-resolve-fill" />
                  <span className="auto-resolve-label">
                    {autoResolve ? 'Auto · ' : ''}
                    {totalDmg + (enemy.poisonedTurns ? 4 : 0) === 0
                      ? 'Sin daño · Resolviendo…'
                      : `Aplicando ${totalDmg + (enemy.poisonedTurns ? 4 : 0)} de daño…`}
                  </span>
                </div>
              ) : hasPendingCrit ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    className="ink-btn ink-btn-crimson"
                    onClick={() => {
                      const critDie = enc.playerDice.find((d) => d.pendingCrit);
                      if (critDie) onCritExplode(critDie.id);
                    }}
                  >
                    ¡Explotar Crítico (6)!
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="ink-btn ink-btn-sm"
                    onClick={() => {
                      setSelectedFeatDieId(null);
                      onConfirmAttack();
                    }}
                  >
                    Aplicar {totalDmg + (enemy.poisonedTurns ? 4 : 0)}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  className="ink-btn ink-btn-crimson"
                  onClick={() => {
                    setSelectedFeatDieId(null);
                    onConfirmAttack();
                  }}
                >
                  Aplicar {totalDmg + (enemy.poisonedTurns ? 4 : 0)} de daño
                </button>
              )}
            </div>
          </div>
        )}

        {enc.subPhase === 'awaiting_player_roll' && (
          <div className="combat-action-row">
            <button
              type="button"
              disabled={busy}
              className="ink-btn ink-btn-crimson"
              onClick={onTriggerRoll}
            >
              Lanzar {state.rank} {state.rank === 1 ? 'Dado' : 'Dados'} de Ataque
            </button>
          </div>
        )}

        {enc.subPhase === 'awaiting_enemy_roll' && (
          <div className="combat-action-row">
            <button
              type="button"
              disabled={busy}
              className="ink-btn ink-btn-dark"
              onClick={onTriggerRoll}
            >
              Tirar Dado de Mazmorra (Contraataque)
            </button>
          </div>
        )}

        {enc.subPhase === 'enemy_resolve' && (
          <div className="combat-action-row">
            <button
              type="button"
              disabled={busy}
              className="ink-btn"
              onClick={onNextCombatTurn}
            >
              Siguiente Turno de Combate
            </button>
          </div>
        )}

        {enc.subPhase === 'victory_choice' && (
          <div className="choice-grid">
            <button
              type="button"
              disabled={busy}
              className="ink-btn"
              onClick={() => onBossTrophy('armor')}
            >
              +1 Armadura
            </button>
            <button
              type="button"
              disabled={busy}
              className="ink-btn"
              onClick={() => onBossTrophy('heal')}
            >
              +5 HP y +1 Comida
            </button>
            <button
              type="button"
              disabled={busy}
              className="ink-btn ink-btn-gold"
              onClick={() => onBossTrophy('potion')}
            >
              Poción Aleatoria
            </button>
          </div>
        )}
      </div>
    );
  }

  // 2. SKILL CHECK ROOMS (Trap, Tomb, Treasure, Armory)
  if (enc.kind === 'skill_room') {
    const rolledDungeon = enc.shiftedDungeonValue ?? enc.dungeonDie?.face ?? null;
    const totalArmor = state.armor + state.tempArmor;
    const guaranteedGold =
      enc.guaranteedGoldAwarded ?? (state.dangersClearedInArea > 0 ? 2 : 1);

    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type={enc.chamberType} variant={enc.variant} />
          </div>
          <div className="scene-meta">
            <h3>{enc.title}</h3>
            <p className="enemy-subtitle">{enc.subtitle}</p>
            <p className="scene-rules">
              {enc.chamberType === 'trap' &&
                'Prueba de Habilidad (5 o 6 en dado blanco) + Dado Negro.'}
              {enc.chamberType === 'tomb' &&
                'Prueba de Habilidad (5 o 6): si superas, eliges −1 / 0 / +1 al Dado Negro.'}
              {enc.chamberType === 'treasure' &&
                `Ganas +${guaranteedGold} Oro garantizado + Prueba de Habilidad (5 o 6) para abrir el cofre.`}
              {enc.chamberType === 'armory' &&
                'Prueba de Habilidad (5 o 6) + Dado Negro para rescatar un arma.'}
            </p>
            {enc.autoPassedByPotion && (
              <span className="ink-tag tag-good">Percepción: Éxito asegurado</span>
            )}
          </div>
        </div>

        {/* Full room outcome table (just like reading the physical Mini Rogue room card!) */}
        <div className="outcome-ledger">
          {enc.chamberType === 'trap' && (
            <>
              <div className="ledger-section-title">Si superas (5–6 en blanco) · Dado Negro:</div>
              {TRAP_SUCCESS_TABLE.map((row) => {
                const hit =
                  enc.step === 'resolved' &&
                  enc.checkPassed &&
                  rolledDungeon !== null &&
                  row.matches?.(rolledDungeon);
                return (
                  <div
                    key={row.roll}
                    className={`ledger-row row-good ${hit ? 'is-hit' : ''}`}
                  >
                    <span className="ledger-key">Negro {row.roll}</span>
                    <span className="ledger-val">{row.effect}</span>
                  </div>
                );
              })}
              <div
                className={`ledger-row row-bad ${
                  enc.step === 'resolved' && !enc.checkPassed ? 'is-hit' : ''
                }`}
              >
                <span className="ledger-key">Si fallas</span>
                <span className="ledger-val">
                  {getTrapFailDescription(enc.variant, state.floor, totalArmor)}
                </span>
              </div>
            </>
          )}

          {enc.chamberType === 'tomb' && (
            <>
              <div className="ledger-section-title">
                Tabla de la Tumba · Dado Negro (con éxito: ±1):
              </div>
              <div className="ledger-grid-2">
                {[1, 2, 3, 4, 5, 6].map((n) => {
                  const entry = TOMB_TABLE[n];
                  const hit = enc.step === 'resolved' && rolledDungeon === n;
                  return (
                    <div
                      key={n}
                      className={`ledger-row row-${entry.tone} ${hit ? 'is-hit' : ''}`}
                    >
                      <span className="ledger-key">{n}</span>
                      <span className="ledger-val">{entry.label}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {enc.chamberType === 'treasure' && (
            <>
              <div className="ledger-section-title">
                Siempre: +{guaranteedGold} Oro · Si abres el cofre (5–6 en blanco):
              </div>
              {TREASURE_SUCCESS_TABLE.map((row) => {
                const hit =
                  enc.step === 'resolved' &&
                  enc.checkPassed &&
                  rolledDungeon !== null &&
                  row.matches?.(rolledDungeon);
                return (
                  <div
                    key={row.roll}
                    className={`ledger-row row-good ${hit ? 'is-hit' : ''}`}
                  >
                    <span className="ledger-key">Negro {row.roll}</span>
                    <span className="ledger-val">{row.effect}</span>
                  </div>
                );
              })}
              <div
                className={`ledger-row ${
                  enc.step === 'resolved' && !enc.checkPassed ? 'is-hit' : ''
                }`}
              >
                <span className="ledger-key">Si fallas</span>
                <span className="ledger-val">
                  Cofre cerrado (solo +{guaranteedGold} Oro suelto)
                </span>
              </div>
            </>
          )}

          {enc.chamberType === 'armory' && (
            <>
              <div className="ledger-section-title">
                Si superas (5–6 en blanco) · Dado Negro:
              </div>
              {ARMORY_SUCCESS_TABLE.map((row) => {
                const hit =
                  enc.step === 'resolved' &&
                  enc.checkPassed &&
                  rolledDungeon !== null &&
                  row.matches?.(rolledDungeon);
                return (
                  <div
                    key={row.roll}
                    className={`ledger-row row-good ${hit ? 'is-hit' : ''}`}
                  >
                    <span className="ledger-key">Negro {row.roll}</span>
                    <span className="ledger-val">{row.effect}</span>
                  </div>
                );
              })}
              <div
                className={`ledger-row ${
                  enc.step === 'resolved' && !enc.checkPassed ? 'is-hit' : ''
                }`}
              >
                <span className="ledger-key">Si fallas</span>
                <span className="ledger-val">Chatarra oxidada (sin arma)</span>
              </div>
            </>
          )}
        </div>

        {enc.step === 'ready' && (
          <button
            type="button"
            disabled={isRolling}
            className="ink-btn ink-btn-crimson"
            onClick={onTriggerRoll}
          >
            Lanzar Prueba de Habilidad + Dado Negro
          </button>
        )}

        {enc.step === 'tomb_shift' && enc.dungeonDie && (
          <div className="tomb-shift-box">
            <p className="encounter-narration">
              ¡Prueba superada! Dado Negro salió <strong>{enc.dungeonDie.face}</strong>.
              Elige si modificarlo:
            </p>
            <div className="choice-grid">
              {([-1, 0, 1] as const).map((delta) => {
                const target = Math.max(1, Math.min(6, enc.dungeonDie!.face + delta));
                return (
                  <button
                    key={delta}
                    type="button"
                    className="ink-btn ink-btn-sm"
                    onClick={() => onTombShift(delta)}
                  >
                    <strong>
                      {delta === 0 ? `Mantener [${target}]` : `${delta > 0 ? '+1' : '−1'} → [${target}]`}
                    </strong>
                    <span className="btn-sub">{TOMB_TABLE[target].label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {enc.step === 'resolved' && (
          <>
            {enc.characterDice.length > 0 && (
              <div className="rolled-dice-chips">
                {enc.characterDice.map((d) => (
                  <div
                    key={d.id}
                    className={`die-chip ${d.effectiveValue >= 5 ? 'chip-boost' : d.face === 1 ? 'chip-miss' : ''}`}
                    style={{ cursor: 'default' }}
                  >
                    <span className="chip-face">{d.effectiveValue}</span>
                    <span className="chip-hint">
                      {d.effectiveValue >= 5 ? 'Éxito' : 'Blanco'}
                    </span>
                  </div>
                ))}
                {enc.dungeonDie && (
                  <div className="die-chip chip-dungeon" style={{ cursor: 'default' }}>
                    <span className="chip-face">
                      {enc.shiftedDungeonValue ?? enc.dungeonDie.face}
                    </span>
                    <span className="chip-hint">Negro</span>
                  </div>
                )}
              </div>
            )}
            <div className={`outcome-box tone-${enc.outcomeTone}`}>
              <p>{enc.outcomeText}</p>
              <button type="button" className="ink-btn" onClick={onFinishChamber}>
                Continuar exploración
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // 3. SHRINE
  if (enc.kind === 'shrine') {
    const shrineFinal = enc.dungeonDie?.effectiveValue ?? null;
    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type="shrine" />
          </div>
          <div className="scene-meta">
            <h3>Santuario Corrupto</h3>
            <p className="scene-rules">
              Tira el Dado Negro ante el altar. Puedes ofrendar 1 Oro para sumar +1 al resultado.
            </p>
          </div>
        </div>

        <div className="outcome-ledger">
          <div className="ledger-section-title">
            Tabla del Santuario · Dado Negro (+1 con ofrenda):
          </div>
          <div className="ledger-grid-2">
            {[1, 2, 3, 4, 5, 6].map((n) => {
              const entry = SHRINE_TABLE[n];
              const hit = enc.step === 'resolved' && shrineFinal === n;
              return (
                <div
                  key={n}
                  className={`ledger-row row-${entry.tone} ${hit ? 'is-hit' : ''}`}
                >
                  <span className="ledger-key">{n}</span>
                  <span className="ledger-val">{entry.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {enc.step === 'offer' && (
          <div className="choice-grid">
            <button
              type="button"
              disabled={isRolling || state.gold < 1}
              className="ink-btn ink-btn-gold"
              onClick={() => onShrineOffer(true)}
            >
              Ofrendar 1 Oro (+1 al dado)
            </button>
            <button
              type="button"
              disabled={isRolling}
              className="ink-btn"
              onClick={() => onShrineOffer(false)}
            >
              Rezar sin ofrenda
            </button>
          </div>
        )}

        {enc.step === 'resolved' && (
          <div className={`outcome-box tone-${enc.outcomeTone}`}>
            <p>{enc.outcomeText}</p>
            <button type="button" className="ink-btn" onClick={onFinishChamber}>
              Dejar el santuario
            </button>
          </div>
        )}
      </div>
    );
  }

  // 4. BONFIRE
  if (enc.kind === 'bonfire') {
    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type="bonfire" />
          </div>
          <div className="scene-meta">
            <h3>Hoguera</h3>
            <p className="scene-rules">
              Tus habilidades de héroe se han recargado. Elige un respiro junto al fuego:
            </p>
          </div>
        </div>

        {!enc.resolved ? (
          <div className="choice-grid">
            <button
              type="button"
              className="ink-btn"
              onClick={() => onBonfireChoice('sharpen')}
            >
              Afilar (+1 XP)
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => onBonfireChoice('forage')}
            >
              Raciones (+1 Comida)
            </button>
            <button
              type="button"
              className="ink-btn ink-btn-crimson"
              onClick={() => onBonfireChoice('rest')}
            >
              Descansar (+2 HP)
            </button>
          </div>
        ) : (
          <div className="outcome-box tone-good">
            <p>{enc.chosenText}</p>
            <button type="button" className="ink-btn" onClick={onFinishChamber}>
              Apagar brasas y seguir
            </button>
          </div>
        )}
      </div>
    );
  }

  // 5. HERMIT
  if (enc.kind === 'hermit') {
    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type="hermit" />
          </div>
          <div className="scene-meta">
            <h3>El Ermitaño</h3>
            <p className="scene-rules">
              Un anciano alquimista te ofrece cobijo en su gruta secreta.
            </p>
          </div>
        </div>

        {enc.step === 'choose' && (
          <div className="choice-grid">
            <button
              type="button"
              disabled={state.potions.length >= 2}
              className="ink-btn ink-btn-gold"
              onClick={() => onHermitChoice('brew')}
            >
              Destilar Poción {state.potions.length >= 2 ? '(Lleno)' : ''}
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => onHermitChoice('pray')}
            >
              Oración (Cura todo + 2 HP)
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => onHermitChoice('rest')}
            >
              Descansar (+3 HP)
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => onHermitChoice('tunnel')}
            >
              Túnel (Intercambia salas)
            </button>
          </div>
        )}

        {enc.step === 'pick_potion' && (
          <div className="choice-grid">
            {ALL_POTION_IDS.filter((p) => !state.potions.includes(p)).map((pid) => (
              <button
                key={pid}
                type="button"
                className="ink-btn ink-btn-sm"
                onClick={() => onHermitChoice('brew', pid)}
              >
                <strong>{POTIONS[pid].name}</strong>
                <span className="btn-sub">{POTIONS[pid].description}</span>
              </button>
            ))}
          </div>
        )}

        {enc.step === 'resolved' && (
          <div className="outcome-box tone-good">
            <p>{enc.chosenText}</p>
            <button type="button" className="ink-btn" onClick={onFinishChamber}>
              Despedirse del Ermitaño
            </button>
          </div>
        )}
      </div>
    );
  }

  // 6. CROW
  if (enc.kind === 'crow') {
    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type="crow" />
          </div>
          <div className="scene-meta">
            <h3>El Cuervo</h3>
            <p className="scene-rules">
              Un cuervo de tinta observa tu morral. Aliméntalo con 1 Comida para que te guíe por la mazmorra, o te robará 1 Oro.
            </p>
          </div>
        </div>

        {enc.step === 'choose' ? (
          <div className="choice-grid">
            <button
              type="button"
              disabled={state.food < 1}
              className="ink-btn ink-btn-gold"
              onClick={() => onCrowChoice(true)}
            >
              Dar 1 Comida (Reclutar Cuervo)
            </button>
            <button
              type="button"
              className="ink-btn"
              onClick={() => onCrowChoice(false)}
            >
              Ahuyentarlo (Roba 1 Oro)
            </button>
          </div>
        ) : (
          <div className="outcome-box tone-neutral">
            <p>{enc.outcomeText}</p>
            <button type="button" className="ink-btn" onClick={onFinishChamber}>
              Seguir adelante
            </button>
          </div>
        )}
      </div>
    );
  }

  // 7. MERCHANT
  if (enc.kind === 'merchant') {
    return (
      <div className="encounter-stage stage-enter">
        <div className="scene-header">
          <div className="scene-art-compact">
            <ChamberIllustration type="merchant" />
          </div>
          <div className="scene-meta">
            <h3>Mercader Errante</h3>
            <p className="scene-rules">
              Tu bolsa: <strong>{state.gold} Oro</strong>. Compra suministros o vende equipo.
            </p>
          </div>
        </div>

        <div className="shop-grid">
          <button
            type="button"
            disabled={state.gold < 1 || state.food >= state.maxFood}
            className="ink-btn ink-btn-sm"
            onClick={() => onMerchantTrade({ kind: 'buy_food' })}
          >
            +1 Comida · 1g
          </button>
          <button
            type="button"
            disabled={state.gold < 2 || state.hp >= state.maxHp}
            className="ink-btn ink-btn-sm"
            onClick={() => onMerchantTrade({ kind: 'buy_bandage' })}
          >
            +2 HP · 2g
          </button>
          <button
            type="button"
            disabled={state.gold < 4 || state.hp >= state.maxHp}
            className="ink-btn ink-btn-sm"
            onClick={() => onMerchantTrade({ kind: 'buy_elixir' })}
          >
            +5 HP · 4g
          </button>
          <button
            type="button"
            disabled={state.gold < 5 || state.armor >= state.maxArmor}
            className="ink-btn ink-btn-sm ink-btn-gold"
            onClick={() => onMerchantTrade({ kind: 'buy_armor' })}
          >
            +1 Armadura · 5g
          </button>
          {ALL_POTION_IDS.slice(0, 4).map((pid) => (
            <button
              key={pid}
              type="button"
              disabled={
                state.gold < 5 ||
                state.potions.length >= 2 ||
                state.potions.includes(pid)
              }
              className="ink-btn ink-btn-sm"
              onClick={() => onMerchantTrade({ kind: 'buy_potion', potionId: pid })}
            >
              {POTIONS[pid].name.replace('Poción ', '')} · 5g
            </button>
          ))}
          {state.armor > 0 && (
            <button
              type="button"
              className="ink-btn ink-btn-sm"
              onClick={() => onMerchantTrade({ kind: 'sell_armor' })}
            >
              Vender Armadura (+3g)
            </button>
          )}
          {state.potions.map((pid) => (
            <button
              key={`sell_${pid}`}
              type="button"
              className="ink-btn ink-btn-sm"
              onClick={() => onMerchantTrade({ kind: 'sell_potion', potionId: pid })}
            >
              Vender {POTIONS[pid].name.replace('Poción ', '')} (+3g)
            </button>
          ))}
        </div>

        <button type="button" className="ink-btn" onClick={onFinishChamber}>
          Dejar al Mercader
        </button>
      </div>
    );
  }

  // 8. HUNTER
  const rationCost = state.floor;
  const mealCost = Math.max(2, state.floor + 1);
  return (
    <div className="encounter-stage stage-enter">
      <div className="scene-header">
        <div className="scene-art-compact">
          <ChamberIllustration type="hunter" />
        </div>
        <div className="scene-meta">
          <h3>El Cazador</h3>
          <p className="scene-rules">
            Provisiones frescas en Piso {state.floor} (Oro: <strong>{state.gold}</strong>).
          </p>
        </div>
      </div>

      <div className="shop-grid">
        <button
          type="button"
          disabled={state.gold < rationCost || state.food >= state.maxFood}
          className="ink-btn ink-btn-sm"
          onClick={() => onHunterTrade('buy_ration')}
        >
          +1 Comida · {rationCost}g
        </button>
        <button
          type="button"
          disabled={state.gold < mealCost}
          className="ink-btn ink-btn-sm"
          onClick={() => onHunterTrade('buy_camp_meal')}
        >
          +1 Comida y +2 HP · {mealCost}g
        </button>
        <button
          type="button"
          disabled={
            state.gold < 4 ||
            state.potions.length >= 2 ||
            state.potions.includes('poison')
          }
          className="ink-btn ink-btn-sm"
          onClick={() => onHunterTrade('buy_poison_potion')}
        >
          Poción Veneno · 4g
        </button>
        <button
          type="button"
          disabled={
            state.gold < 4 ||
            state.potions.length >= 2 ||
            state.potions.includes('fire')
          }
          className="ink-btn ink-btn-sm"
          onClick={() => onHunterTrade('buy_fire_potion')}
        >
          Poción Fuego · 4g
        </button>
      </div>

      <button type="button" className="ink-btn" onClick={onFinishChamber}>
        Continuar descenso
      </button>
    </div>
  );
};
