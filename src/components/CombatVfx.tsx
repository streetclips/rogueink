import React from 'react';

export type EnemyHitStyle =
  | 'slash'
  | 'crit'
  | 'fire'
  | 'frost'
  | 'poison'
  | 'stun'
  | 'miss';

export interface FloatingTextItem {
  id: number;
  text: string;
  tone: 'dmg' | 'crit' | 'poison' | 'frost' | 'fire' | 'miss' | 'block' | 'heal' | 'enemy_dmg';
  /** Offset percentage inside container for staggered multi-popups */
  offsetX?: number;
  offsetY?: number;
}

export interface CombatFxState {
  /** Monotonic key to re-trigger enemy hit / slash animation */
  enemyHitKey: number;
  enemyHitStyle: EnemyHitStyle | null;
  /** Monotonic key to re-trigger enemy counterattack lunge */
  enemyLungeKey: number;
  enemyLungeResult: 'hit' | 'pierce' | 'miss' | 'block' | null;
  /** Enemy is playing its brief defeat ink-crossout animation */
  enemyDefeated: boolean;
  /** Floating numbers anchored over the enemy header */
  enemyPopups: FloatingTextItem[];
  /** Screen-level pulse & shake */
  screenShakeKey: number;
  screenShakeHeavy: boolean;
  screenVignette: null | {
    key: number;
    kind: 'damage' | 'pierce' | 'poison' | 'heal' | 'block';
  };
  /** Floating hero HP / block feedback anchored near HUD */
  heroPopups: FloatingTextItem[];
}

export const INITIAL_COMBAT_FX: CombatFxState = {
  enemyHitKey: 0,
  enemyHitStyle: null,
  enemyLungeKey: 0,
  enemyLungeResult: null,
  enemyDefeated: false,
  enemyPopups: [],
  screenShakeKey: 0,
  screenShakeHeavy: false,
  screenVignette: null,
  heroPopups: [],
};

/** Hand-inked SVG strike overlay drawn rapidly over the enemy portrait */
export const EnemyStrikeOverlay: React.FC<{
  hitKey: number;
  style: EnemyHitStyle | null;
}> = ({ hitKey, style }) => {
  if (!hitKey || !style || style === 'miss') return null;

  return (
    <svg
      key={`${hitKey}-${style}`}
      viewBox="0 0 220 124"
      className={`vfx-strike-svg vfx-style-${style}`}
      aria-hidden="true"
    >
      {style === 'slash' && (
        <g fill="none" strokeLinecap="round">
          <path
            className="vfx-slash-path"
            d="M36 106 Q104 54 186 18"
            stroke="#1a120d"
            strokeWidth="10"
          />
          <path
            className="vfx-slash-path vfx-slash-core"
            d="M40 104 Q106 54 184 20"
            stroke="#c42b23"
            strokeWidth="4.5"
          />
          <circle className="vfx-droplet d1" cx="152" cy="34" r="3.5" fill="#9e1f1b" />
          <circle className="vfx-droplet d2" cx="84" cy="76" r="2.8" fill="#1a120d" />
          <circle className="vfx-droplet d3" cx="122" cy="48" r="2.4" fill="#c42b23" />
        </g>
      )}

      {style === 'crit' && (
        <g fill="none" strokeLinecap="round">
          {/* Crossed X ink slashes */}
          <path
            className="vfx-slash-path"
            d="M28 108 Q106 52 192 14"
            stroke="#1a120d"
            strokeWidth="12"
          />
          <path
            className="vfx-slash-path vfx-slash-core"
            d="M32 106 Q108 52 190 16"
            stroke="#d92b21"
            strokeWidth="5.5"
          />
          <path
            className="vfx-slash-path vfx-slash-second"
            d="M42 18 Q112 58 186 106"
            stroke="#1a120d"
            strokeWidth="10"
          />
          <path
            className="vfx-slash-path vfx-slash-second vfx-slash-core"
            d="M45 20 Q112 58 184 104"
            stroke="#f2c453"
            strokeWidth="4"
          />
          {/* Ink splatter burst */}
          <circle className="vfx-droplet d1" cx="110" cy="60" r="5" fill="#c42b23" />
          <circle className="vfx-droplet d2" cx="76" cy="42" r="3.5" fill="#1a120d" />
          <circle className="vfx-droplet d3" cx="152" cy="84" r="3.8" fill="#c42b23" />
          <circle className="vfx-droplet d4" cx="148" cy="36" r="3" fill="#f2c453" />
          <circle className="vfx-droplet d5" cx="72" cy="86" r="3.2" fill="#9e1f1b" />
        </g>
      )}

      {style === 'fire' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            className="vfx-burst-ring"
            d="M110 18 L124 44 L154 32 L138 60 L168 74 L136 82 L144 108 L112 90 L82 108 L88 82 L54 74 L84 60 L68 32 L98 44 Z"
            fill="#e86a24"
            fillOpacity="0.48"
            stroke="#9e1f1b"
            strokeWidth="3"
          />
          <path
            className="vfx-burst-core"
            d="M110 34 L120 52 L140 48 L128 66 L142 82 L118 78 L110 96 L102 78 L78 82 L92 66 L80 48 L100 52 Z"
            fill="#f7cf60"
            fillOpacity="0.78"
            stroke="#d94e1f"
            strokeWidth="2"
          />
        </g>
      )}

      {style === 'frost' && (
        <g fill="none" strokeLinecap="round">
          <g className="vfx-frost-star" stroke="#53a4c9" strokeWidth="3.5">
            <path d="M110 14 V110 M62 62 H158 M76 28 L144 96 M144 28 L76 96" />
          </g>
          <g className="vfx-frost-star" stroke="#e8f7ff" strokeWidth="1.8">
            <path d="M110 20 V104 M68 62 H152 M82 34 L138 90 M138 34 L82 90" />
          </g>
          <circle className="vfx-burst-ring" cx="110" cy="62" r="36" stroke="#7bc5e8" strokeWidth="2.5" strokeDasharray="8 6" />
        </g>
      )}

      {style === 'poison' && (
        <g>
          <path
            className="vfx-burst-ring"
            d="M110 24 C128 46 144 64 138 84 C132 102 88 102 82 84 C76 64 92 46 110 24 Z"
            fill="#328a49"
            fillOpacity="0.52"
            stroke="#163f22"
            strokeWidth="2.8"
          />
          <circle className="vfx-droplet d1" cx="76" cy="48" r="5" fill="#43a85c" />
          <circle className="vfx-droplet d2" cx="148" cy="52" r="4.2" fill="#2b6b3c" />
          <circle className="vfx-droplet d3" cx="136" cy="96" r="3.6" fill="#5cc474" />
          <circle className="vfx-droplet d4" cx="84" cy="94" r="3.2" fill="#1d522c" />
        </g>
      )}

      {style === 'stun' && (
        <g fill="none" strokeLinecap="round">
          <circle className="vfx-stun-ring" cx="110" cy="62" r="24" stroke="#1a1510" strokeWidth="5" />
          <circle className="vfx-stun-ring vfx-stun-ring2" cx="110" cy="62" r="40" stroke="#c9932c" strokeWidth="3.2" strokeDasharray="10 6" />
          <path className="vfx-slash-path" d="M74 62 H146 M110 26 V98" stroke="#f5ecd8" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
};

/** Persistent animated status overlays on enemy portrait (Poison bubbles / Frost crystal glaze / Defeat ink cross-out) */
export const EnemyStatusOverlay: React.FC<{
  poisoned: boolean;
  frozen: boolean;
  defeated: boolean;
}> = ({ poisoned, frozen, defeated }) => {
  return (
    <>
      {poisoned && !defeated && (
        <svg viewBox="0 0 220 124" className="vfx-status-svg vfx-status-poison" aria-hidden="true">
          <circle className="poison-bubble b1" cx="56" cy="104" r="5" />
          <circle className="poison-bubble b2" cx="92" cy="110" r="3.8" />
          <circle className="poison-bubble b3" cx="134" cy="106" r="5.5" />
          <circle className="poison-bubble b4" cx="166" cy="108" r="4" />
          <circle className="poison-bubble b5" cx="112" cy="114" r="3.2" />
        </svg>
      )}

      {frozen && !defeated && (
        <svg viewBox="0 0 220 124" className="vfx-status-svg vfx-status-frost" aria-hidden="true">
          {/* Frost crystalline corner shards */}
          <path
            d="M16 118 L16 80 L38 96 L28 118 Z M204 118 L204 76 L180 94 L190 118 Z M16 42 L44 16 L34 46 Z M204 42 L176 16 L186 46 Z"
            fill="#a7ddf5"
            fillOpacity="0.46"
            stroke="#3a7ca5"
            strokeWidth="1.8"
          />
          <path
            className="frost-glint"
            d="M66 36 L74 28 M152 38 L160 30 M110 24 V34 M105 29 H115"
            stroke="#f0fbff"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      )}

      {defeated && (
        <svg viewBox="0 0 220 124" className="vfx-status-svg vfx-defeat-x" aria-hidden="true">
          <path
            className="defeat-stroke s1"
            d="M36 22 Q108 62 184 104"
            fill="none"
            stroke="#9e1f1b"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            className="defeat-stroke s2"
            d="M184 22 Q112 62 36 104"
            fill="none"
            stroke="#9e1f1b"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </svg>
      )}
    </>
  );
};
