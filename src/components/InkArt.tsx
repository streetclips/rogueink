import React from 'react';
import { BossId, ChamberType, HeroId } from '../game/types';

export const InkIcon: React.FC<{
  name:
    | 'hp'
    | 'armor'
    | 'food'
    | 'gold'
    | 'xp'
    | 'poison'
    | 'curse'
    | 'blindness'
    | 'potion'
    | 'sword'
    | 'skull'
    | 'dice'
    | 'map'
    | 'sound_on'
    | 'sound_off'
    | 'crow'
    | 'ruby';
  size?: number;
  className?: string;
}> = ({ name, size = 18, className = '' }) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  };

  switch (name) {
    case 'hp':
      return (
        <svg {...common}>
          <path
            d="M12 20.5s-7.5-4.7-9-9.4C1.9 7.6 4.4 4.5 7.7 4.5c1.9 0 3.4 1 4.3 2.4.9-1.4 2.4-2.4 4.3-2.4 3.3 0 5.8 3.1 4.7 6.6-1.5 4.7-9 9.4-9 9.4z"
            fill="currentColor"
            fillOpacity="0.22"
          />
        </svg>
      );
    case 'armor':
      return (
        <svg {...common}>
          <path
            d="M12 3l7.5 3v5.5c0 5-3.2 8.4-7.5 9.8-4.3-1.4-7.5-4.8-7.5-9.8V6L12 3z"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path d="M12 3v18.3M5 9.5h14" strokeWidth="1.3" opacity="0.6" />
        </svg>
      );
    case 'food':
      return (
        <svg {...common}>
          {/* Bone sticking out bottom-right with twin knobs */}
          <path
            d="M12.5 12.5l4.2 4.2a2 2 0 102.5 2.5 2 2 0 10-2.5 2.5l-4.2-4.2"
            fill="#f5ebd6"
            strokeWidth="1.9"
          />
          {/* Plump roasted drumstick meat (distinct shape & warm ink wash) */}
          <path
            d="M4.2 13.6C2.4 10.6 3.2 6.4 6.2 4.4c3-2 7.2-1.4 9.2 1.6 1.5 2.2 1.2 5.3-.5 7.4l-2.3 2.3c-2.5 1.4-6.4.9-8.4-2.1z"
            fill="#9e5a28"
            fillOpacity="0.62"
            strokeWidth="2"
          />
          {/* Glossy ink highlight on the meat */}
          <path d="M6.4 7.4c.9-.9 2.3-1.2 3.5-.8" stroke="#f5ebd6" strokeWidth="1.5" />
        </svg>
      );
    case 'gold':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity="0.2" />
          <circle cx="12" cy="12" r="5.2" strokeDasharray="3 2" strokeWidth="1.4" />
          <path d="M12 8.5v7M10 10.5h4" strokeWidth="1.6" />
        </svg>
      );
    case 'xp':
      return (
        <svg {...common}>
          <path
            d="M12 2.5l2.6 6.2 6.7.6-5.1 4.4 1.6 6.6-5.8-3.5-5.8 3.5 1.6-6.6-5.1-4.4 6.7-.6z"
            fill="currentColor"
            fillOpacity="0.2"
          />
        </svg>
      );
    case 'poison':
      return (
        <svg {...common}>
          <path
            d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 11-13 0C5.5 10 12 3 12 3z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <path d="M9.5 14.5a2.5 2.5 0 002.5 2.5" strokeWidth="1.5" />
        </svg>
      );
    case 'curse':
      return (
        <svg {...common}>
          <path
            d="M6.5 11.5a5.5 5.5 0 1111 0c0 2-.9 3.6-2 4.4V19h-7v-3.1c-1.1-.8-2-2.4-2-4.4z"
            fill="currentColor"
            fillOpacity="0.22"
          />
          <circle cx="9.8" cy="11.2" r="1.2" fill="currentColor" />
          <circle cx="14.2" cy="11.2" r="1.2" fill="currentColor" />
          <path d="M10.5 19v-2.2M13.5 19v-2.2" strokeWidth="1.5" />
        </svg>
      );
    case 'blindness':
      return (
        <svg {...common}>
          <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" />
          <circle cx="12" cy="12" r="2.5" />
          <path d="M4 20L20 4" strokeWidth="2.4" />
        </svg>
      );
    case 'potion':
      return (
        <svg {...common}>
          <path d="M9.5 3h5M10.5 3v4.2L5.5 15a4 4 0 003.4 6h6.2a4 4 0 003.4-6l-5-7.8V3" fill="currentColor" fillOpacity="0.18" />
          <path d="M7.5 15h9" strokeWidth="1.5" />
        </svg>
      );
    case 'sword':
      return (
        <svg {...common}>
          <path d="M19 4l-9 9M14 4h5v5M7 11l6 6M5 19l4-4" />
        </svg>
      );
    case 'skull':
      return (
        <svg {...common}>
          <path d="M6 11a6 6 0 1112 0c0 2.3-1 4-2.5 5V19h-7v-3C7 15 6 13.3 6 11z" fill="currentColor" fillOpacity="0.18" />
          <circle cx="9.5" cy="11" r="1.3" fill="currentColor" />
          <circle cx="14.5" cy="11" r="1.3" fill="currentColor" />
          <path d="M10 19v-2M12 19v-2M14 19v-2" strokeWidth="1.5" />
        </svg>
      );
    case 'dice':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="2.5" fill="currentColor" fillOpacity="0.12" />
          <circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" />
          <circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" />
          <circle cx="12" cy="12" r="1.1" fill="currentColor" />
          <circle cx="8.5" cy="15.5" r="1.1" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1.1" fill="currentColor" />
        </svg>
      );
    case 'map':
      return (
        <svg {...common}>
          <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6zM9 4v14M15 6v14" />
        </svg>
      );
    case 'sound_on':
      return (
        <svg {...common}>
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" fillOpacity="0.2" />
          <path d="M16.5 8.5a4.5 4.5 0 010 7M19 6a8 8 0 010 12" />
        </svg>
      );
    case 'sound_off':
      return (
        <svg {...common}>
          <path d="M4 9v6h4l5 4V5L8 9H4z" />
          <path d="M16 9l5 6M21 9l-5 6" />
        </svg>
      );
    case 'crow':
      return (
        <svg {...common}>
          <path d="M4 17c3-1 5-4 7-8 1.5-3 4-4 7-3l2 2-3 1c0 4-3 8-8 9-2 .4-4 .3-5-1z" fill="currentColor" fillOpacity="0.22" />
          <circle cx="15.5" cy="8.5" r="0.9" fill="currentColor" />
        </svg>
      );
    case 'ruby':
      return (
        <svg {...common}>
          <path d="M7 4h10l4 5-9 11L3 9l4-5z" fill="#9e1f1b" fillOpacity="0.35" stroke="#9e1f1b" />
          <path d="M3 9h18M7 4l2 5 3 11 3-11 2-5" stroke="#9e1f1b" strokeWidth="1.3" />
        </svg>
      );
  }
};

/** Hand-drawn ink-sketch portrait for each of the 4 Hero Classes */
export const HeroPortrait: React.FC<{ heroId: HeroId; size?: number }> = ({
  heroId,
  size = 64,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className="ink-portrait-svg"
      aria-hidden="true"
    >
      {/* Crosshatched parchment circle backdrop */}
      <circle cx="40" cy="40" r="36" fill="#ebe0c7" stroke="#1c1611" strokeWidth="2.4" />
      <circle
        cx="40"
        cy="40"
        r="32"
        fill="none"
        stroke="#1c1611"
        strokeWidth="1"
        strokeDasharray="4 3"
        opacity="0.45"
      />
      {/* Diagonal ink hatching lines in upper corner */}
      <g stroke="#1c1611" strokeWidth="0.9" opacity="0.22">
        <path d="M14 26L26 14M12 34L34 12M14 40L40 14" />
      </g>

      {heroId === 'crusader' && (
        <g stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Great Helm + Kite Shield */}
          <path d="M24 62c2-11 7-15 16-15s14 4 16 15" fill="#d3c5a8" />
          <path d="M28 24h24v16c0 7-5.5 11-12 12-6.5-1-12-5-12-12V24z" fill="#f5ecd8" />
          <path d="M40 24v28M29 34h22" stroke="#9e1f1b" strokeWidth="2.8" />
          <path d="M33 34h14" stroke="#1c1611" strokeWidth="3" />
          <path d="M28 24l12-8 12 8" fill="#d8cbb0" />
        </g>
      )}

      {heroId === 'rogue' && (
        <g stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Hooded cowl + twin daggers */}
          <path d="M20 63c3-13 9-18 20-18s17 5 20 18" fill="#2c241d" />
          <path d="M24 44c0-15 6-26 16-28 10 2 16 13 16 28-4-4-9-6-16-6s-12 2-16 6z" fill="#3b3128" />
          {/* Shadowed face & scarf */}
          <path d="M31 35c3 2 15 2 18 0l-2 11c-4 3-10 3-14 0z" fill="#efe2c6" />
          <path d="M30 41c4 2 16 2 20 0l-2 6H32z" fill="#8d2420" />
          <circle cx="35.5" cy="36.5" r="1.5" fill="#1c1611" />
          <circle cx="44.5" cy="36.5" r="1.5" fill="#1c1611" />
          {/* Dagger glint */}
          <path d="M56 26l8-6-3 10z" fill="#f5ecd8" />
        </g>
      )}

      {heroId === 'mage' && (
        <g stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Pointed ink hat + beard + arcane orb */}
          <path d="M22 63c3-11 9-16 18-16s15 5 18 16" fill="#3a2c4a" />
          <path d="M32 36h16v12c-3 5-13 5-16 0z" fill="#f4e9d1" />
          <path d="M33 45c2 7 12 7 14 0" fill="#e6dcc6" />
          {/* Wide brimmed wizard hat */}
          <ellipse cx="40" cy="34" rx="22" ry="5" fill="#2c2138" />
          <path d="M27 33l11-21 15 21z" fill="#3a2c4a" />
          {/* Glowing arcane star */}
          <circle cx="58" cy="48" r="5" fill="#c9932c" />
          <path d="M58 40v3M58 53v3M50 48h3M63 48h3" stroke="#9e1f1b" strokeWidth="1.6" />
        </g>
      )}

      {heroId === 'priestess' && (
        <g stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Halo + veil + sanctuary chalice */}
          <circle cx="40" cy="33" r="19" fill="none" stroke="#b68322" strokeWidth="2" strokeDasharray="3 2" />
          <path d="M23 63c2-12 8-17 17-17s15 5 17 17" fill="#efe4cc" />
          <path d="M27 45c0-13 5-22 13-23 8 1 13 10 13 23" fill="#f7efdd" />
          <circle cx="40" cy="36" r="8.5" fill="#f4e8ce" />
          <path d="M37 35.5c1 .8 2 .8 2.5 0M40.5 35.5c1 .8 2 .8 2.5 0" strokeWidth="1.6" />
          <path d="M40 48v10M35 53h10" stroke="#9e1f1b" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
};

/** Large sketched chamber/enemy illustration for the Encounter Stage */
export const ChamberIllustration: React.FC<{
  type: ChamberType;
  bossId?: BossId;
  enemyName?: string;
}> = ({ type, bossId }) => {
  return (
    <svg viewBox="0 0 220 124" className="chamber-art-svg" aria-hidden="true">
      {/* Archway frame & atmospheric ink crosshatch */}
      <path
        d="M16 118V54C16 20 58 6 110 6s94 14 94 48v64"
        fill="#ece0c6"
        stroke="#1c1611"
        strokeWidth="2.4"
      />
      <g stroke="#1c1611" strokeWidth="0.9" opacity="0.16">
        <path d="M20 44L56 12M20 62L74 8M164 12L200 44M148 8L200 60" />
        <path d="M18 114h184" strokeWidth="2" opacity="0.55" />
      </g>

      {type === 'boss' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Crimson aura behind boss */}
          <circle cx="110" cy="64" r="38" fill="#9e1f1b" fillOpacity="0.14" stroke="#9e1f1b" strokeDasharray="5 4" />
          {bossId === 'ogs_remains' ? (
            <>
              {/* Crowned skeletal titan + Og's Blood Ruby */}
              <path d="M74 114l8-42 28-14 28 14 8 42z" fill="#2b231d" />
              <path d="M88 46c0-14 10-24 22-24s22 10 22 24c0 9-4 15-10 18v10H98V64c-6-3-10-9-10-18z" fill="#f3e7ce" />
              <path d="M90 26l8-11 12 8 12-8 8 11" fill="#c79228" />
              <circle cx="101" cy="46" r="4.5" fill="#9e1f1b" />
              <circle cx="119" cy="46" r="4.5" fill="#9e1f1b" />
              <path d="M110 78l11 11-11 17-11-17z" fill="#b31d19" stroke="#1c1611" />
            </>
          ) : bossId === 'spider_queen' ? (
            <>
              <ellipse cx="110" cy="64" rx="22" ry="18" fill="#25201c" />
              <circle cx="110" cy="84" r="12" fill="#322a23" />
              <circle cx="105" cy="83" r="2.2" fill="#6ee080" />
              <circle cx="115" cy="83" r="2.2" fill="#6ee080" />
              <circle cx="110" cy="88" r="2" fill="#6ee080" />
              <path d="M90 60L54 38 42 74M92 68L52 72 44 104M130 60l36-22 12 36M128 68l40 4 8 32" fill="none" strokeWidth="3" />
            </>
          ) : (
            <>
              {/* Horned dread boss silhouette */}
              <path d="M68 114c6-26 20-40 42-40s36 14 42 40z" fill="#2c231c" />
              <path d="M88 48c0-14 10-22 22-22s22 8 22 22-9 24-22 24-22-10-22-24z" fill="#dfd0b2" />
              <path d="M92 32c-12-10-20-6-22 6M128 32c12-10 20-6 22 6" fill="none" strokeWidth="3.5" />
              <path d="M98 48l6 3-6 3zM122 48l-6 3 6 3z" fill="#9e1f1b" />
              <path d="M99 62h22M104 59v6M110 59v6M116 59v6" />
            </>
          )}
        </g>
      )}

      {type === 'monster' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M76 114c4-22 14-34 34-34s30 12 34 34z" fill="#3c3127" />
          <path d="M88 54c0-15 10-24 22-24s22 9 22 24c0 10-6 18-12 21v8H100v-8c-6-3-12-11-12-21z" fill="#f2e6cc" />
          <circle cx="101" cy="54" r="4" fill="#1c1611" />
          <circle cx="119" cy="54" r="4" fill="#1c1611" />
          <circle cx="101" cy="54" r="1.4" fill="#c93026" />
          <circle cx="119" cy="54" r="1.4" fill="#c93026" />
          <path d="M102 72h16M106 68v8M114 68v8" />
          {/* Jagged blade */}
          <path d="M150 96l22-48 8 4-22 48z" fill="#d9ccb0" />
        </g>
      )}

      {type === 'trap' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Spikes & warning sigil */}
          <path d="M36 114l16-44 16 44M72 114l18-54 18 54M112 114l18-54 18 54M152 114l16-44 16 44" fill="#c9bca1" />
          <path d="M52 70l-3 14M90 60l-3 18M130 60l3 18M168 70l3 14" stroke="#9e1f1b" strokeWidth="2" />
          <circle cx="110" cy="32" r="14" fill="#f3e7ce" />
          <path d="M110 25v8M110 38v1" stroke="#9e1f1b" strokeWidth="3" />
        </g>
      )}

      {type === 'tomb' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Stone sarcophagus + wispy spirit */}
          <path d="M58 114l8-34h88l8 34z" fill="#cfc1a4" />
          <path d="M62 80l10-14h76l10 14z" fill="#e5d8bc" />
          <path d="M110 68v34M96 82h28" stroke="#1c1611" strokeWidth="2" opacity="0.6" />
          <path d="M110 56c-12-8-14-24 0-34 14 10 12 26 0 34z" fill="#8b7fa8" fillOpacity="0.3" strokeDasharray="4 3" />
        </g>
      )}

      {type === 'treasure' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Iron-bound wooden chest */}
          <rect x="64" y="64" width="92" height="50" rx="4" fill="#9c7344" />
          <path d="M64 64c4-18 18-24 46-24s42 6 46 24z" fill="#b58852" />
          <path d="M64 64h92M84 42v72M136 42v72" stroke="#1c1611" strokeWidth="3" />
          <rect x="102" y="56" width="16" height="18" rx="2" fill="#d9a638" />
          <circle cx="110" cy="65" r="2.5" fill="#1c1611" />
          {/* Sparkles */}
          <path d="M110 20v10M105 25h10M168 40v8M164 44h8M52 44v8M48 48h8" stroke="#c9932c" strokeWidth="2" />
        </g>
      )}

      {type === 'bonfire' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Coiled sword in bonfire logs */}
          <path d="M66 112l88-14M66 98l88 14" stroke="#5b3e24" strokeWidth="7" />
          <path d="M110 28c16 20 26 36 22 56-4 18-40 18-44 0-4-20 6-36 22-56z" fill="#d96726" fillOpacity="0.65" />
          <path d="M110 46c10 14 14 26 11 38-3 10-19 10-22 0-3-12 1-24 11-38z" fill="#f2c453" />
          <path d="M110 20v82M98 38h24" stroke="#1c1611" strokeWidth="3" />
        </g>
      )}

      {type === 'hermit' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Lantern & cloaked sage */}
          <path d="M74 114c6-30 18-56 36-56s30 26 36 56z" fill="#463a2e" />
          <circle cx="110" cy="46" r="14" fill="#d8c9aa" />
          <path d="M96 44c4-14 24-14 28 0z" fill="#3a2f24" />
          {/* Glowing lantern */}
          <path d="M150 42v18" />
          <rect x="142" y="60" width="16" height="22" rx="3" fill="#f0c55b" />
          <circle cx="150" cy="71" r="14" fill="#f0c55b" fillOpacity="0.22" stroke="none" />
        </g>
      )}

      {type === 'shrine' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Corrupted stone obelisk altar */}
          <path d="M66 114h88v-14H66zM80 100h60V84H80z" fill="#cfc1a4" />
          <path d="M94 84l6-56h20l6 56z" fill="#dfd2b8" />
          <circle cx="110" cy="52" r="10" fill="#6b3b8c" fillOpacity="0.4" />
          <path d="M110 38v28M96 52h28" stroke="#5c2d7c" strokeWidth="2" />
        </g>
      )}

      {type === 'armory' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Crossed greatswords + anvil */}
          <path d="M72 30l76 76M148 30l-76 76" strokeWidth="4" />
          <path d="M64 42l16-16M140 26l16 16" strokeWidth="3" />
          <path d="M84 82h52l-6 22H90z" fill="#524a42" />
          <rect x="78" y="104" width="64" height="10" fill="#3a332d" />
        </g>
      )}

      {type === 'crow' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Perched ink raven on branch */}
          <path d="M36 96c40-10 106-10 148 0" strokeWidth="4" />
          <path d="M82 90c6-26 20-44 40-44 10 0 18 5 22 10l14 4-14 6c-2 16-16 28-36 28-10 0-20-1-26-4z" fill="#231e1a" />
          <circle cx="132" cy="56" r="2.6" fill="#f3e7ce" />
          <path d="M70 100l16-12 6 8z" fill="#231e1a" />
        </g>
      )}

      {type === 'merchant' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Hooded peddler + scales & coin pouch */}
          <path d="M66 114c6-28 20-42 44-42s38 14 44 42z" fill="#5d422c" />
          <path d="M86 56c4-20 14-30 24-30s20 10 24 30z" fill="#473120" />
          <circle cx="102" cy="52" r="2.2" fill="#f0c55b" />
          <circle cx="118" cy="52" r="2.2" fill="#f0c55b" />
          {/* Hanging gold coins */}
          <circle cx="70" cy="64" r="9" fill="#d9a638" />
          <circle cx="150" cy="64" r="9" fill="#d9a638" />
        </g>
      )}

      {type === 'hunter' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Drawn bow + quiver + camp ration */}
          <path d="M86 24c28 16 28 68 0 84" fill="none" strokeWidth="4" />
          <path d="M86 24v84" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M64 66h86M142 58l10 8-10 8" stroke="#9e1f1b" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
};
