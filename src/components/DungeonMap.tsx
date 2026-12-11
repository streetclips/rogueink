import React from 'react';
import { ChamberCell, ChamberType, GameState } from '../game/types';
import { getReachableChambers } from '../game/engine';
import { InkIcon } from './InkArt';

interface DungeonMapProps {
  state: GameState;
  onSelectChamber: (row: number, col: number) => void;
  onAdvanceArea: () => void;
}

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

  const isReachable = (cell: ChamberCell) =>
    reachable.some((r) => r.row === cell.row && r.col === cell.col);

  return (
    <div className="dungeon-map-panel">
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

      {/* 3x3 Architectural Ink Chamber Blueprint (NOT cards!) */}
      <div className="chamber-blueprint" role="grid" aria-label="Mapa de cámaras 3 por 3">
        {state.grid.map((row, rIdx) => (
          <React.Fragment key={rIdx}>
            {row.map((cell, cIdx) => {
              const current =
                state.playerPos.row === rIdx && state.playerPos.col === cIdx;
              const canEnter = isReachable(cell);
              const showDetails = cell.revealed || cell.visited;

              return (
                <div key={`${rIdx}-${cIdx}`} className="chamber-node-wrap">
                  {/* Horizontal corridor ink line */}
                  {cIdx < 2 && <span className="corridor-h" aria-hidden="true" />}
                  {/* Vertical corridor ink line */}
                  {rIdx < 2 && <span className="corridor-v" aria-hidden="true" />}

                  <button
                    type="button"
                    disabled={!canEnter}
                    onClick={() => canEnter && onSelectChamber(rIdx, cIdx)}
                    className={[
                      'chamber-node',
                      current ? 'is-current' : '',
                      cell.visited && !current ? 'is-visited' : '',
                      canEnter ? 'is-reachable' : '',
                      !showDetails ? 'is-hidden' : '',
                      cell.type === 'boss' ? 'is-boss' : '',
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
                    {current && <span className="hero-pin" title="Tu posición" />}
                    {canEnter && <span className="enter-pulse" aria-hidden="true" />}
                  </button>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {state.pendingAreaTransition && (
        <div className="area-exit-bar">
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
