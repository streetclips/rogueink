import React, { useEffect, useMemo, useState } from 'react';
import { ChamberCell, ChamberType, GameState } from '../game/types';
import { getReachableChambers } from '../game/engine';
import { HeroPortrait, InkIcon } from './InkArt';

interface DungeonMapProps {
  state: GameState;
  onSelectChamber: (row: number, col: number) => void;
  onAdvanceArea: () => void;
}

// Persists revealed cells across DungeonMap <-> EncounterStage mounts within the same area
let cachedAreaFingerprint = '';
let cachedRevealedKeys = new Set<string>();

function chamberGlyph(type: ChamberType): React.ReactNode {
  switch (type) {
    case 'boss':
      return <InkIcon name="skull" size={22} />;
    case 'monster':
      return <InkIcon name="sword" size={20} />;
    case 'trap':
      return <span className="chamber-glyph-txt">▲!</span>;
    case 'tomb':
      return <span className="chamber-glyph-txt">✝</span>;
    case 'treasure':
      return <InkIcon name="gold" size={20} />;
    case 'bonfire':
      return <span className="chamber-glyph-txt">🔥</span>;
    case 'hermit':
      return <span className="chamber-glyph-txt">☾</span>;
    case 'shrine':
      return <span className="chamber-glyph-txt">❖</span>;
    case 'armory':
      return <InkIcon name="armor" size={20} />;
    case 'crow':
      return <InkIcon name="crow" size={20} />;
    case 'merchant':
      return <span className="chamber-glyph-txt">⚖</span>;
    case 'hunter':
      return <InkIcon name="food" size={20} />;
  }
}

export const DungeonMap: React.FC<DungeonMapProps> = ({
  state,
  onSelectChamber,
  onAdvanceArea,
}) => {
  const reachable = state.pendingAreaTransition ? [] : getReachableChambers(state);

  const areaFingerprint = useMemo(
    () =>
      `${state.area}:${state.grid[0][0].templateId}:${state.grid[1][1].templateId}:${state.grid[2][2].templateId}`,
    [state.area, state.grid]
  );

  const currentRevealedKeyList = useMemo(() => {
    const keys: string[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cell = state.grid[r][c];
        if (cell.revealed || cell.visited) {
          keys.push(`${r}-${c}`);
        }
      }
    }
    return keys;
  }, [state.grid]);

  const currentRevealedSig = currentRevealedKeyList.join(',');
  const [freshReveals, setFreshReveals] = useState<string[]>([]);

  useEffect(() => {
    if (cachedAreaFingerprint !== areaFingerprint) {
      cachedAreaFingerprint = areaFingerprint;
      cachedRevealedKeys = new Set(currentRevealedKeyList);
      setFreshReveals([]);
      return;
    }

    const newlyRevealed = currentRevealedKeyList.filter((k) => !cachedRevealedKeys.has(k));
    if (newlyRevealed.length > 0) {
      newlyRevealed.forEach((k) => cachedRevealedKeys.add(k));
      setFreshReveals(newlyRevealed);
      const t = window.setTimeout(() => setFreshReveals([]), 850);
      return () => window.clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaFingerprint, currentRevealedSig]);

  const isReachable = (cell: ChamberCell) =>
    reachable.some((r) => r.row === cell.row && r.col === cell.col);

  return (
    <div className="dungeon-map-panel stage-enter">
      <div className="map-header-row">
        <div>
          <h2 className="map-title">Plano del Área {state.area}</h2>
          <p className="map-subtitle">
            {state.pendingAreaTransition
              ? 'Has despejado la salida de esta área.'
              : state.afflictions.includes('blindness')
                ? 'Ceguera activa: elige una cámara a ciegas (→ o ↓).'
                : 'Avanza hacia la derecha (→) o abajo (↓).'}
          </p>
        </div>
        {state.evasionActive && (
          <span className="ink-tag tag-good">Evasión activa</span>
        )}
        {state.tempArmor > 0 && (
          <span className="ink-tag tag-good">+{state.tempArmor} Armadura</span>
        )}
      </div>

      {/* 3x3 Architectural Ink Chamber Blueprint */}
      <div
        key={areaFingerprint}
        className="chamber-blueprint"
        role="grid"
        aria-label="Mapa de cámaras 3 por 3"
      >
        {state.grid.map((row, rIdx) => (
          <React.Fragment key={rIdx}>
            {row.map((cell, cIdx) => {
              const cellKey = `${rIdx}-${cIdx}`;
              const current =
                state.playerPos.row === rIdx && state.playerPos.col === cIdx;
              const canEnter = isReachable(cell);
              const showDetails = cell.revealed || cell.visited;
              const justRevealed = freshReveals.includes(cellKey);
              const revealIdx = justRevealed ? freshReveals.indexOf(cellKey) : 0;

              // Corridor states (right neighbor & bottom neighbor)
              const rightCell = cIdx < 2 ? state.grid[rIdx][cIdx + 1] : null;
              const downCell = rIdx < 2 ? state.grid[rIdx + 1][cIdx] : null;
              const rightTraversed = Boolean(cell.visited && rightCell?.visited);
              const rightAvailable = Boolean(current && rightCell && isReachable(rightCell));
              const downTraversed = Boolean(cell.visited && downCell?.visited);
              const downAvailable = Boolean(current && downCell && isReachable(downCell));

              return (
                <div key={cellKey} className="chamber-node-wrap">
                  {/* Horizontal corridor ink line */}
                  {cIdx < 2 && (
                    <span
                      className={[
                        'corridor-h',
                        rightTraversed ? 'is-traversed' : '',
                        rightAvailable ? 'is-available' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    />
                  )}
                  {/* Vertical corridor ink line */}
                  {rIdx < 2 && (
                    <span
                      className={[
                        'corridor-v',
                        downTraversed ? 'is-traversed' : '',
                        downAvailable ? 'is-available' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      aria-hidden="true"
                    />
                  )}

                  <button
                    type="button"
                    disabled={!canEnter}
                    onClick={() => canEnter && onSelectChamber(rIdx, cIdx)}
                    style={{
                      animationDelay: justRevealed
                        ? `${revealIdx * 80}ms`
                        : `${(rIdx + cIdx) * 32}ms`,
                    }}
                    className={[
                      'chamber-node',
                      'chamber-node-enter',
                      current ? 'is-current' : '',
                      cell.visited && !current ? 'is-visited' : '',
                      canEnter ? 'is-reachable' : '',
                      !showDetails ? 'is-hidden' : '',
                      cell.type === 'boss' ? 'is-boss' : '',
                      justRevealed ? 'just-revealed' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="chamber-icon">
                      {showDetails ? (
                        chamberGlyph(cell.type)
                      ) : (
                        <span className="fog-question">?</span>
                      )}
                    </div>
                    <div className="chamber-label">
                      {showDetails ? cell.name : 'Cámara oculta'}
                    </div>
                    {showDetails && (
                      <div className="chamber-sub">
                        {current ? 'Estás aquí' : cell.visited ? 'Despejada' : cell.subtitle}
                      </div>
                    )}
                    {cell.visited && !current && (
                      <span className="chamber-cleared-mark" aria-hidden="true">
                        ✓
                      </span>
                    )}
                    {current && (
                      <span className="hero-token-badge" title="Tu posición">
                        <HeroPortrait heroId={state.heroId} size={24} />
                      </span>
                    )}
                    {canEnter && <span className="enter-pulse" aria-hidden="true" />}
                  </button>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {state.pendingAreaTransition && (
        <div className="area-exit-bar area-exit-enter">
          <p className="area-exit-note">
            {state.food > 0
              ? 'Descender a la siguiente área consume 1 Comida.'
              : '¡Sin comida! Descender te costará 3 HP por hambre.'}
          </p>
          <button
            type="button"
            className="ink-btn ink-btn-crimson"
            onClick={onAdvanceArea}
          >
            {state.area >= 10
              ? 'Reclamar la Sangre de Og'
              : `Descender al Área ${state.area + 1} (${state.food > 0 ? '−1 Comida' : '−3 HP'})`}
          </button>
        </div>
      )}
    </div>
  );
};
