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
          <path
            d="M12.5 12.5l4.2 4.2a2 2 0 102.5 2.5 2 2 0 10-2.5 2.5l-4.2-4.2"
            fill="#f5ebd6"
            strokeWidth="1.9"
          />
          <path
            d="M4.2 13.6C2.4 10.6 3.2 6.4 6.2 4.4c3-2 7.2-1.4 9.2 1.6 1.5 2.2 1.2 5.3-.5 7.4l-2.3 2.3c-2.5 1.4-6.4.9-8.4-2.1z"
            fill="#9e5a28"
            fillOpacity="0.62"
            strokeWidth="2"
          />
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
          <path
            d="M9.5 3h5M10.5 3v4.2L5.5 15a4 4 0 003.4 6h6.2a4 4 0 003.4-6l-5-7.8V3"
            fill="currentColor"
            fillOpacity="0.18"
          />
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
          <path
            d="M6 11a6 6 0 1112 0c0 2.3-1 4-2.5 5V19h-7v-3C7 15 6 13.3 6 11z"
            fill="currentColor"
            fillOpacity="0.18"
          />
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
          <path
            d="M4 17c3-1 5-4 7-8 1.5-3 4-4 7-3l2 2-3 1c0 4-3 8-8 9-2 .4-4 .3-5-1z"
            fill="currentColor"
            fillOpacity="0.22"
          />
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
      <g stroke="#1c1611" strokeWidth="0.9" opacity="0.22">
        <path d="M14 26L26 14M12 34L34 12M14 40L40 14" />
      </g>

      {heroId === 'crusader' && (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 62c2-11 7-15 16-15s14 4 16 15" fill="#d3c5a8" />
          <path d="M28 24h24v16c0 7-5.5 11-12 12-6.5-1-12-5-12-12V24z" fill="#f5ecd8" />
          <path className="ink-anim-glow" d="M40 24v28M29 34h22" stroke="#9e1f1b" strokeWidth="2.8" />
          <path d="M33 34h14" stroke="#1c1611" strokeWidth="3" />
          <path d="M28 24l12-8 12 8" fill="#d8cbb0" />
        </g>
      )}

      {heroId === 'rogue' && (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 63c3-13 9-18 20-18s17 5 20 18" fill="#2c241d" />
          <path d="M24 44c0-15 6-26 16-28 10 2 16 13 16 28-4-4-9-6-16-6s-12 2-16 6z" fill="#3b3128" />
          <path d="M31 35c3 2 15 2 18 0l-2 11c-4 3-10 3-14 0z" fill="#efe2c6" />
          <path d="M30 41c4 2 16 2 20 0l-2 6H32z" fill="#8d2420" />
          <circle cx="35.5" cy="36.5" r="1.5" fill="#1c1611" />
          <circle cx="44.5" cy="36.5" r="1.5" fill="#1c1611" />
          <path className="ink-anim-sparkle" d="M56 26l8-6-3 10z" fill="#f5ecd8" />
        </g>
      )}

      {heroId === 'mage' && (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 63c3-11 9-16 18-16s15 5 18 16" fill="#3a2c4a" />
          <path d="M32 36h16v12c-3 5-13 5-16 0z" fill="#f4e9d1" />
          <path d="M33 45c2 7 12 7 14 0" fill="#e6dcc6" />
          <ellipse cx="40" cy="34" rx="22" ry="5" fill="#2c2138" />
          <path d="M27 33l11-21 15 21z" fill="#3a2c4a" />
          <g className="ink-anim-sparkle">
            <circle cx="58" cy="48" r="5" fill="#c9932c" />
            <path d="M58 40v3M58 53v3M50 48h3M63 48h3" stroke="#9e1f1b" strokeWidth="1.6" />
          </g>
        </g>
      )}

      {heroId === 'priestess' && (
        <g stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <circle
            className="ink-anim-spin-slow"
            cx="40"
            cy="33"
            r="19"
            fill="none"
            stroke="#b68322"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          <g className="ink-anim-breathe">
            <path d="M23 63c2-12 8-17 17-17s15 5 17 17" fill="#efe4cc" />
            <path d="M27 45c0-13 5-22 13-23 8 1 13 10 13 23" fill="#f7efdd" />
            <circle cx="40" cy="36" r="8.5" fill="#f4e8ce" />
            <path d="M37 35.5c1 .8 2 .8 2.5 0M40.5 35.5c1 .8 2 .8 2.5 0" strokeWidth="1.6" />
            <path d="M40 48v10M35 53h10" stroke="#9e1f1b" strokeWidth="2.5" />
          </g>
        </g>
      )}
    </svg>
  );
};

type MonsterArchetype =
  | 'rats'
  | 'goblin'
  | 'slime'
  | 'skeleton'
  | 'orc'
  | 'gargoyle'
  | 'acolyte'
  | 'spider'
  | 'knight'
  | 'sentinel'
  | 'minotaur'
  | 'wraith'
  | 'ghost';

function resolveMonsterArchetype(enemyName?: string): MonsterArchetype {
  const n = (enemyName ?? '').toLowerCase();
  if (n.includes('rata')) return 'rats';
  if (n.includes('goblin')) return 'goblin';
  if (n.includes('limo')) return 'slime';
  if (n.includes('esqueleto')) return 'skeleton';
  if (n.includes('orco')) return 'orc';
  if (n.includes('gárgola') || n.includes('gargola')) return 'gargoyle';
  if (n.includes('acólito') || n.includes('acolito')) return 'acolyte';
  if (n.includes('araña') || n.includes('arana')) return 'spider';
  if (n.includes('caballero')) return 'knight';
  if (n.includes('centinela')) return 'sentinel';
  if (n.includes('minotauro')) return 'minotaur';
  if (n.includes('espectro')) return 'wraith';
  if (n.includes('fantasma')) return 'ghost';
  return 'skeleton';
}

const MonsterSilhouette: React.FC<{ archetype: MonsterArchetype }> = ({ archetype }) => {
  switch (archetype) {
    case 'rats':
      return (
        <g stroke="#1c1611" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Back scuttling rat */}
          <g className="ink-anim-scurry">
            <path d="M44 106c6-16 18-22 30-16l10 8-8 8H44z" fill="#5e5245" />
            <circle cx="74" cy="96" r="2" fill="#c93026" className="ink-anim-eye" />
            <path d="M44 104c-12-4-14-14-6-18" fill="none" strokeWidth="1.8" />
          </g>
          {/* Main front alpha rat */}
          <g className="ink-anim-breathe">
            <path d="M74 114c4-22 22-34 44-28 14 4 22 14 28 24l-8 4H74z" fill="#3f362e" />
            <circle cx="118" cy="82" r="7" fill="#6b5c4d" />
            <circle cx="132" cy="86" r="6" fill="#6b5c4d" />
            <circle cx="129" cy="97" r="2.6" fill="#c93026" className="ink-anim-eye" />
            <path d="M144 104l10-2M144 108l9 3M74 110c-16 2-26-8-20-20" fill="none" strokeWidth="1.8" />
          </g>
          {/* Right lurking rat */}
          <g className="ink-anim-scurry-alt">
            <path d="M142 114c4-14 14-20 26-16l10 10-4 6h-32z" fill="#52463a" />
            <circle cx="164" cy="103" r="2" fill="#c93026" className="ink-anim-eye" />
          </g>
        </g>
      );

    case 'goblin':
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Hunched ragged cloak */}
          <path d="M78 114c4-20 14-30 32-30s28 10 32 30z" fill="#4f5737" />
          {/* Pointy goblin ears */}
          <path d="M88 56L62 46l18 22zM132 56l26-10-18 22z" fill="#7d8c52" />
          {/* Head */}
          <path d="M86 58c0-14 10-22 24-22s24 8 24 22c0 12-10 20-24 20s-24-8-24-20z" fill="#8fa15f" />
          {/* Malicious eyes & grin */}
          <path d="M95 55l9 4-9 2zM125 55l-9 4 9 2z" fill="#d9b226" className="ink-anim-eye" />
          <path d="M98 69c6 5 18 5 24 0M104 71v3M116 71v3" />
          {/* Crooked scavenging knife */}
          <path className="ink-anim-weapon" d="M148 92l26-30 6 8-22 28z" fill="#d8cbb0" />
        </g>
      );

    case 'slime':
      return (
        <g className="ink-anim-slime" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Translucent toxic ooze dome */}
          <path
            d="M52 114c-4-24 8-54 28-64 12-6 22-14 34-10 18 6 18 14 32 22 18 10 26 32 20 52z"
            fill="#4d8a55"
            fillOpacity="0.62"
          />
          <path
            d="M66 112c2-18 12-38 28-44 18-6 36 4 46 20 6 10 8 18 6 24z"
            fill="#73b87a"
            fillOpacity="0.48"
            stroke="none"
          />
          {/* Floating absorbed skull & bubbles */}
          <circle cx="94" cy="84" r="9" fill="#efe3c8" opacity="0.82" />
          <circle cx="91" cy="83" r="1.6" fill="#1c1611" />
          <circle cx="97" cy="83" r="1.6" fill="#1c1611" />
          <circle className="ink-anim-bubble" cx="128" cy="76" r="5" fill="#bfe8b4" fillOpacity="0.8" />
          <circle className="ink-anim-bubble-alt" cx="114" cy="96" r="3.5" fill="#bfe8b4" fillOpacity="0.8" />
          <circle className="ink-anim-bubble" cx="142" cy="94" r="4" fill="#bfe8b4" fillOpacity="0.8" />
        </g>
      );

    case 'orc':
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Broad armored shoulders */}
          <path d="M62 114c6-28 22-40 48-40s42 12 48 40z" fill="#4a4035" />
          <path d="M68 88l16-8M152 88l-16-8" strokeWidth="3.5" />
          {/* Heavy jawed orc head */}
          <path d="M84 48c0-14 11-22 26-22s26 8 26 22v18c0 8-10 14-26 14s-26-6-26-14z" fill="#6b7a4c" />
          {/* Brow & red eyes */}
          <path d="M92 44l14 4M128 44l-14 4" strokeWidth="3" />
          <circle cx="100" cy="51" r="2.8" fill="#c93026" className="ink-anim-eye" />
          <circle cx="120" cy="51" r="2.8" fill="#c93026" className="ink-anim-eye" />
          {/* Tusks */}
          <path d="M96 71l4-9 4 9M116 71l4-9 4 9" fill="#f5ebd6" />
          {/* Spiked jailer club */}
          <path className="ink-anim-weapon" d="M156 102l16-58 10 3-14 58z" fill="#5e432b" />
          <path d="M168 54l12-2M174 64l10 2M164 66l-8-4" strokeWidth="2.2" />
        </g>
      );

    case 'gargoyle':
      return (
        <g className="ink-anim-float-slow" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Stone bat-like wings */}
          <path className="ink-anim-wing-l" d="M88 68L34 30l8 38 18-8 14 18z" fill="#7c756b" />
          <path className="ink-anim-wing-r" d="M132 68l54-38-8 38-18-8-14 18z" fill="#7c756b" />
          {/* Crouched stone torso */}
          <path d="M82 114c4-22 12-34 28-34s24 12 28 34z" fill="#655e55" />
          {/* Horned gargoyle head */}
          <path d="M90 54c0-13 9-20 20-20s20 7 20 20-8 22-20 22-20-9-20-22z" fill="#8f887d" />
          <path d="M94 38l-10-16 16 10M126 38l10-16-16 10" fill="#655e55" />
          <path d="M98 54l8 3-8 2zM122 54l-8 3 8 2z" fill="#d93829" className="ink-anim-eye" />
          <path d="M101 66h18M105 64v5M115 64v5" />
        </g>
      );

    case 'acolyte':
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Deep cultist robe */}
          <path d="M72 114l14-56h48l14 56z" fill="#3a2847" />
          {/* Pointed dark hood */}
          <path d="M84 58L110 18l26 40c-6 8-16 12-26 12s-20-4-26-12z" fill="#291b33" />
          {/* Void face with glowing violet eyes */}
          <ellipse cx="110" cy="52" rx="13" ry="11" fill="#17111c" />
          <circle cx="105" cy="51" r="2.2" fill="#c77dff" className="ink-anim-eye" />
          <circle cx="115" cy="51" r="2.2" fill="#c77dff" className="ink-anim-eye" />
          {/* Eldritch staff */}
          <path d="M158 114V38" stroke="#473322" strokeWidth="3.5" />
          <circle className="ink-anim-glow" cx="158" cy="30" r="10" fill="#7c3ca6" fillOpacity="0.65" />
          <path d="M158 22v16M150 30h16" stroke="#f2e6ce" strokeWidth="1.6" />
        </g>
      );

    case 'spider':
      return (
        <g className="ink-anim-dangle" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Silk thread from ceiling */}
          <path d="M110 6v36" stroke="#75685a" strokeWidth="1.4" strokeDasharray="3 2" />
          {/* Legs */}
          <path d="M92 60L52 44 42 74M90 68L48 76 44 102M128 60l40-16 10 30M130 68l42 8 4 26" fill="none" strokeWidth="2.8" />
          {/* Abdomen & cephalothorax */}
          <ellipse cx="110" cy="54" rx="20" ry="16" fill="#2b241f" />
          <path d="M104 50l6 8 6-8" stroke="#9e1f1b" strokeWidth="2" fill="none" />
          <circle cx="110" cy="76" r="12" fill="#3a3028" />
          {/* Four glowing toxic eyes */}
          <circle cx="104" cy="76" r="2.1" fill="#6ee080" className="ink-anim-eye" />
          <circle cx="116" cy="76" r="2.1" fill="#6ee080" className="ink-anim-eye" />
          <circle cx="108" cy="80" r="1.6" fill="#6ee080" className="ink-anim-eye" />
          <circle cx="112" cy="80" r="1.6" fill="#6ee080" className="ink-anim-eye" />
          {/* Fangs */}
          <path d="M105 87l-2 7M115 87l2 7" strokeWidth="2.4" />
        </g>
      );

    case 'knight':
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Plume */}
          <path d="M110 22c14-12 28-4 26 12-8-4-16-4-26-12z" fill="#9e1f1b" />
          {/* Hollow pauldrons & chestplate */}
          <path d="M68 114c6-26 18-38 42-38s36 12 42 38z" fill="#5e5952" />
          <path d="M84 78l26 16 26-16" fill="none" strokeWidth="2" />
          {/* Cracked greathelm */}
          <path d="M88 34h44v26c0 10-10 16-22 18-12-2-22-8-22-18V34z" fill="#8a847a" />
          <path d="M92 50h36M110 38v34" stroke="#1c1611" strokeWidth="3.2" />
          <circle cx="101" cy="50" r="2.2" fill="#d93026" className="ink-anim-eye" />
          <circle cx="119" cy="50" r="2.2" fill="#d93026" className="ink-anim-eye" />
          {/* Planted greatsword */}
          <path className="ink-anim-weapon" d="M162 28v84M150 44h24" stroke="#d9ccb0" strokeWidth="3.4" />
        </g>
      );

    case 'sentinel':
      return (
        <g className="ink-anim-float-slow" stroke="#1c1611" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Orbiting abyssal rune halo */}
          <circle
            className="ink-anim-spin-slow"
            cx="110"
            cy="60"
            r="36"
            fill="none"
            stroke="#9e1f1b"
            strokeWidth="1.6"
            strokeDasharray="6 5"
          />
          {/* Floating obsidian shards */}
          <path d="M110 18l24 38-24 44-24-44z" fill="#231e24" />
          <path d="M64 46l16 14-12 22zM156 46l-16 14 12 22z" fill="#3a323d" />
          {/* Burning crimson eye-core */}
          <path className="ink-anim-glow" d="M110 42l10 18-10 18-10-18z" fill="#c42b23" />
          <circle cx="110" cy="60" r="3.5" fill="#f5d57a" />
        </g>
      );

    case 'minotaur':
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Massive shoulders */}
          <path d="M58 114c6-30 22-44 52-44s46 14 52 44z" fill="#33261d" />
          {/* Sweeping bull horns */}
          <path d="M88 42C66 36 58 20 68 12c4 12 12 18 24 20z" fill="#efe2c6" />
          <path d="M132 42c22-6 30-22 20-30-4 12-12 18-24 20z" fill="#efe2c6" />
          {/* Bull head & snout */}
          <path d="M86 38h48l-8 34c-6 8-26 8-32 0z" fill="#4d382a" />
          <circle cx="99" cy="49" r="2.8" fill="#d93026" className="ink-anim-eye" />
          <circle cx="121" cy="49" r="2.8" fill="#d93026" className="ink-anim-eye" />
          {/* Brass nose ring */}
          <circle cx="110" cy="70" r="6" fill="none" stroke="#c9932c" strokeWidth="2.6" />
          {/* Double-headed ink axe */}
          <path className="ink-anim-weapon" d="M162 24v88M146 34c10 6 22 6 32 0v22c-10-6-22-6-32 0z" fill="#827b72" />
        </g>
      );

    case 'wraith':
      return (
        <g className="ink-anim-float" stroke="#1c1611" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Tattered crimson shroud */}
          <path
            d="M110 20c22 0 34 22 36 52l-10 38-14-14-12 16-12-16-14 14-10-38c2-30 14-52 36-52z"
            fill="#5e1919"
            fillOpacity="0.86"
          />
          <ellipse cx="110" cy="48" rx="14" ry="16" fill="#171110" />
          <path d="M101 46l7 3-7 2zM119 46l-7 3 7 2z" fill="#f7c85c" className="ink-anim-eye" />
          {/* Spectral claws */}
          <path d="M74 68l-14 10M72 74l-12 12M146 68l14 10M148 74l12 12" stroke="#9e1f1b" strokeWidth="2.4" />
        </g>
      );

    case 'ghost':
      return (
        <g className="ink-anim-float" stroke="#1c1611" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* Translucent spectral adventurer */}
          <path
            d="M110 22c20 0 30 18 30 42 0 18-6 32-12 44l-10-12-8 14-8-14-10 12c-6-12-12-26-12-44 0-24 10-42 30-42z"
            fill="#8b88a8"
            fillOpacity="0.46"
            strokeDasharray="6 3"
          />
          <circle cx="102" cy="50" r="3.4" fill="#1c1611" />
          <circle cx="118" cy="50" r="3.4" fill="#1c1611" />
          <circle cx="102" cy="50" r="1.4" fill="#d9f0ff" className="ink-anim-eye" />
          <circle cx="118" cy="50" r="1.4" fill="#d9f0ff" className="ink-anim-eye" />
          <ellipse cx="110" cy="64" rx="5" ry="7" fill="#1c1611" opacity="0.65" />
        </g>
      );

    case 'skeleton':
    default:
      return (
        <g className="ink-anim-breathe" stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M76 114c4-22 14-34 34-34s30 12 34 34z" fill="#3c3127" />
          <path d="M88 54c0-15 10-24 22-24s22 9 22 24c0 10-6 18-12 21v8H100v-8c-6-3-12-11-12-21z" fill="#f2e6cc" />
          <circle cx="101" cy="54" r="4" fill="#1c1611" />
          <circle cx="119" cy="54" r="4" fill="#1c1611" />
          <circle cx="101" cy="54" r="1.6" fill="#c93026" className="ink-anim-eye" />
          <circle cx="119" cy="54" r="1.6" fill="#c93026" className="ink-anim-eye" />
          <path d="M102 72h16M106 68v8M114 68v8" />
          <path className="ink-anim-weapon" d="M150 96l22-48 8 4-22 48z" fill="#d9ccb0" />
        </g>
      );
  }
};

/** Large sketched chamber/enemy illustration for the Encounter Stage */
export const ChamberIllustration: React.FC<{
  type: ChamberType;
  bossId?: BossId;
  enemyName?: string;
  variant?: string;
}> = ({ type, bossId, enemyName, variant }) => {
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
          {/* Rotating crimson dread aura behind boss */}
          <circle
            className="ink-anim-spin-slow"
            cx="110"
            cy="64"
            r="38"
            fill="#9e1f1b"
            fillOpacity="0.14"
            stroke="#9e1f1b"
            strokeDasharray="6 4"
          />

          {bossId === 'ogs_remains' && (
            <g className="ink-anim-breathe">
              <path d="M74 114l8-42 28-14 28 14 8 42z" fill="#2b231d" />
              <path d="M88 46c0-14 10-24 22-24s22 10 22 24c0 9-4 15-10 18v10H98V64c-6-3-10-9-10-18z" fill="#f3e7ce" />
              <path d="M90 26l8-11 12 8 12-8 8 11" fill="#c79228" />
              <circle cx="101" cy="46" r="4.5" fill="#9e1f1b" className="ink-anim-eye" />
              <circle cx="119" cy="46" r="4.5" fill="#9e1f1b" className="ink-anim-eye" />
              <path className="ink-anim-glow" d="M110 78l11 11-11 17-11-17z" fill="#b31d19" stroke="#1c1611" />
            </g>
          )}

          {bossId === 'spider_queen' && (
            <g className="ink-anim-dangle">
              <path d="M110 6v28" stroke="#75685a" strokeWidth="1.5" strokeDasharray="3 2" />
              <path d="M90 60L54 38 42 74M92 68L52 72 44 104M130 60l36-22 12 36M128 68l40 4 8 32" fill="none" strokeWidth="3" />
              <ellipse cx="110" cy="62" rx="23" ry="18" fill="#25201c" />
              <path d="M96 46l6-8 8 6 8-6 6 8" fill="#9e1f1b" />
              <circle cx="110" cy="84" r="12" fill="#322a23" />
              <circle cx="105" cy="83" r="2.3" fill="#6ee080" className="ink-anim-eye" />
              <circle cx="115" cy="83" r="2.3" fill="#6ee080" className="ink-anim-eye" />
              <circle cx="110" cy="88" r="2.1" fill="#6ee080" className="ink-anim-eye" />
            </g>
          )}

          {bossId === 'ghoul' && (
            <g className="ink-anim-breathe">
              {/* Hunched pale ghoul with outstretched claws & drifting memory wisps */}
              <path d="M70 114c4-24 16-38 40-38s36 14 40 38z" fill="#3b3630" />
              <path d="M88 48c0-14 10-22 22-22s22 8 22 22c0 12-6 22-14 26h-16c-8-4-14-14-14-26z" fill="#d9cfb8" />
              <circle cx="101" cy="47" r="4" fill="#1c1611" />
              <circle cx="119" cy="47" r="4" fill="#1c1611" />
              <circle cx="101" cy="47" r="1.8" fill="#7be090" className="ink-anim-eye" />
              <circle cx="119" cy="47" r="1.8" fill="#7be090" className="ink-anim-eye" />
              {/* Wide fang jaw */}
              <path d="M99 63c6 7 16 7 22 0M103 64v4M110 65v4M117 64v4" />
              {/* Clawed arms */}
              <path d="M74 86l-18-16M64 78l-12-4M146 86l18-16M156 78l12-4" strokeWidth="2.8" />
              <circle className="ink-anim-bubble" cx="62" cy="42" r="3.5" fill="#9bc9a3" stroke="none" />
              <circle className="ink-anim-bubble-alt" cx="158" cy="38" r="4" fill="#9bc9a3" stroke="none" />
            </g>
          )}

          {bossId === 'kings_protector' && (
            <g className="ink-anim-breathe">
              {/* Towering armored royal guardian + tower shield + cursed halberd */}
              <path d="M68 114l8-42 34-8 34 8 8 42z" fill="#46413b" />
              <path d="M90 30h40v28c0 9-9 15-20 17-11-2-20-8-20-17V30z" fill="#8f877a" />
              {/* Royal iron crown */}
              <path d="M90 30l6-12 14 8 14-8 6 12z" fill="#c9932c" />
              {/* Glowing cursed visor */}
              <path d="M94 46h32" stroke="#1c1611" strokeWidth="4" />
              <path d="M98 46h24" stroke="#b35ce6" strokeWidth="2" className="ink-anim-eye" />
              {/* Tower shield left & halberd right */}
              <path d="M52 64h26v34l-13 14-13-14z" fill="#786e60" />
              <path d="M65 70v32M57 82h16" stroke="#c9932c" strokeWidth="2" />
              <path className="ink-anim-weapon" d="M162 20v94M162 28c14 4 16 18 0 24z" fill="#b8ae9c" />
            </g>
          )}

          {bossId === 'cursed_dragon' && (
            <g className="ink-anim-breathe">
              {/* Unfurled tattered dragon wings */}
              <path className="ink-anim-wing-l" d="M92 70L28 24l12 46 22-10 18 20z" fill="#362c38" />
              <path className="ink-anim-wing-r" d="M128 70l64-46-12 46-22-10-18 20z" fill="#362c38" />
              {/* Scaled neck & horned drake head */}
              <path d="M84 114c4-22 10-34 26-34s22 12 26 34z" fill="#2b222e" />
              <path d="M86 50l12-22h24l12 22-14 26h-20z" fill="#47384a" />
              <path d="M96 30L76 14l14 22M124 30l20-16-14 22" fill="#d9cbb0" />
              <path d="M95 50l9 4-9 2zM125 50l-9 4 9 2z" fill="#e03a2b" className="ink-anim-eye" />
              {/* Curling shadow smoke */}
              <circle className="ink-anim-bubble" cx="102" cy="82" r="4" fill="#6b5678" fillOpacity="0.6" stroke="none" />
              <circle className="ink-anim-bubble-alt" cx="118" cy="84" r="3.5" fill="#6b5678" fillOpacity="0.6" stroke="none" />
            </g>
          )}

          {!bossId && (
            <g className="ink-anim-breathe">
              <path d="M68 114c6-26 20-40 42-40s36 14 42 40z" fill="#2c231c" />
              <path d="M88 48c0-14 10-22 22-22s22 8 22 22-9 24-22 24-22-10-22-24z" fill="#dfd0b2" />
              <path d="M92 32c-12-10-20-6-22 6M128 32c12-10 20-6 22 6" fill="none" strokeWidth="3.5" />
              <path d="M98 48l6 3-6 3zM122 48l-6 3 6 3z" fill="#9e1f1b" className="ink-anim-eye" />
              <path d="M99 62h22M104 59v6M110 59v6M116 59v6" />
            </g>
          )}
        </g>
      )}

      {type === 'monster' && (
        <MonsterSilhouette archetype={resolveMonsterArchetype(enemyName)} />
      )}

      {type === 'trap' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {variant === 'bats' ? (
            <>
              {/* Fluttering bat swarm */}
              <g className="ink-anim-float">
                <path d="M72 48c-12-10-24-8-30 2 10 0 18 4 24 10 4-4 8-4 12 0 6-6 14-10 24-10-6-10-18-12-30-2z" fill="#2c241f" />
                <circle cx="69" cy="51" r="1.4" fill="#d93026" className="ink-anim-eye" />
                <circle cx="75" cy="51" r="1.4" fill="#d93026" className="ink-anim-eye" />
              </g>
              <g className="ink-anim-float-slow">
                <path d="M144 42c-10-9-20-7-25 2 8 0 15 3 20 8 3-3 7-3 10 0 5-5 12-8 20-8-5-9-15-11-25-2z" fill="#3a2f28" />
                <circle cx="141" cy="45" r="1.3" fill="#d93026" className="ink-anim-eye" />
                <circle cx="147" cy="45" r="1.3" fill="#d93026" className="ink-anim-eye" />
              </g>
              <g className="ink-anim-dangle">
                <path d="M110 80c-14-11-28-9-34 2 11 0 20 4 27 11 5-4 9-4 14 0 7-7 16-11 27-11-6-11-20-13-34-2z" fill="#211b17" />
                <circle cx="106" cy="83" r="1.6" fill="#d93026" className="ink-anim-eye" />
                <circle cx="114" cy="83" r="1.6" fill="#d93026" className="ink-anim-eye" />
              </g>
            </>
          ) : variant === 'acid' ? (
            <>
              {/* Bubbling acid pool + rising corrosive mist */}
              <path d="M36 114c10-14 34-18 74-18s64 4 74 18z" fill="#4b8f54" fillOpacity="0.65" />
              <path
                className="ink-anim-float-slow"
                d="M58 88c-8-14 6-28 24-24 8-14 32-16 44-4 18-8 38 6 30 24z"
                fill="#6ab571"
                fillOpacity="0.38"
                stroke="#265e31"
                strokeDasharray="5 3"
              />
              <circle className="ink-anim-bubble" cx="76" cy="96" r="5" fill="#7cd984" />
              <circle className="ink-anim-bubble-alt" cx="112" cy="92" r="6" fill="#7cd984" />
              <circle className="ink-anim-bubble" cx="146" cy="98" r="4.5" fill="#7cd984" />
            </>
          ) : variant === 'collapse' ? (
            <>
              {/* Cracked vault ceiling & tumbling boulders */}
              <path d="M84 10l12 22-8 16 14 14M136 12l-10 18 8 14" fill="none" stroke="#1c1611" strokeWidth="2.5" />
              <path className="ink-anim-tremor" d="M74 44l20-8 14 16-18 14z" fill="#b8aa8e" />
              <path className="ink-anim-tremor-alt" d="M126 52l22-6 10 20-20 12z" fill="#c7b99d" />
              <path d="M44 114l18-24 26 10 18-16 28 14 22-14 20 30z" fill="#9c8f75" />
            </>
          ) : (
            <>
              {/* Spikes & pulsing warning sigil */}
              <path d="M36 114l16-44 16 44M72 114l18-54 18 54M112 114l18-54 18 54M152 114l16-44 16 44" fill="#c9bca1" />
              <path d="M52 70l-3 14M90 60l-3 18M130 60l3 18M168 70l3 14" stroke="#9e1f1b" strokeWidth="2" />
              <g className="ink-anim-glow">
                <circle cx="110" cy="32" r="14" fill="#f3e7ce" />
                <path d="M110 25v8M110 38v1" stroke="#9e1f1b" strokeWidth="3" />
              </g>
            </>
          )}
        </g>
      )}

      {type === 'tomb' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M58 114l8-34h88l8 34z" fill="#cfc1a4" />
          <path d="M62 80l10-14h76l10 14z" fill="#e5d8bc" />
          <path d="M110 68v34M96 82h28" stroke="#1c1611" strokeWidth="2" opacity="0.6" />
          <path
            className="ink-anim-float"
            d="M110 58c-12-8-14-24 0-34 14 10 12 26 0 34z"
            fill="#8b7fa8"
            fillOpacity="0.35"
            strokeDasharray="4 3"
          />
        </g>
      )}

      {type === 'treasure' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="64" y="64" width="92" height="50" rx="4" fill="#9c7344" />
          <path d="M64 64c4-18 18-24 46-24s42 6 46 24z" fill="#b58852" />
          <path d="M64 64h92M84 42v72M136 42v72" stroke="#1c1611" strokeWidth="3" />
          <rect x="102" y="56" width="16" height="18" rx="2" fill="#d9a638" />
          <circle cx="110" cy="65" r="2.5" fill="#1c1611" />
          {/* Staggered twinkling gold sparkles */}
          <path className="ink-anim-sparkle" d="M110 18v12M104 24h12" stroke="#c9932c" strokeWidth="2.2" />
          <path className="ink-anim-sparkle s2" d="M168 38v10M163 43h10" stroke="#c9932c" strokeWidth="2" />
          <path className="ink-anim-sparkle s3" d="M52 42v10M47 47h10" stroke="#c9932c" strokeWidth="2" />
        </g>
      )}

      {type === 'bonfire' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Warm pulsing firelight halo */}
          <circle className="ink-anim-glow" cx="110" cy="68" r="42" fill="#e67e22" fillOpacity="0.16" stroke="none" />
          <path d="M66 112l88-14M66 98l88 14" stroke="#5b3e24" strokeWidth="7" />
          <path
            className="ink-anim-flame-outer"
            d="M110 28c16 20 26 36 22 56-4 18-40 18-44 0-4-20 6-36 22-56z"
            fill="#d96726"
            fillOpacity="0.7"
          />
          <path
            className="ink-anim-flame-inner"
            d="M110 46c10 14 14 26 11 38-3 10-19 10-22 0-3-12 1-24 11-38z"
            fill="#f2c453"
          />
          {/* Rising embers */}
          <circle className="ink-anim-ember e1" cx="94" cy="54" r="2.2" fill="#e86a24" stroke="none" />
          <circle className="ink-anim-ember e2" cx="126" cy="50" r="2" fill="#f5c956" stroke="none" />
          <circle className="ink-anim-ember e3" cx="108" cy="38" r="1.8" fill="#d94e1f" stroke="none" />
          <path d="M110 20v82M98 38h24" stroke="#1c1611" strokeWidth="3" />
        </g>
      )}

      {type === 'hermit' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <g className="ink-anim-breathe">
            <path d="M74 114c6-30 18-56 36-56s30 26 36 56z" fill="#463a2e" />
            <circle cx="110" cy="46" r="14" fill="#d8c9aa" />
            <path d="M96 44c4-14 24-14 28 0z" fill="#3a2f24" />
          </g>
          {/* Swaying glowing lantern */}
          <g className="ink-anim-sway">
            <path d="M150 42v18" />
            <circle className="ink-anim-glow" cx="150" cy="71" r="18" fill="#f0c55b" fillOpacity="0.28" stroke="none" />
            <rect x="142" y="60" width="16" height="22" rx="3" fill="#f0c55b" />
          </g>
        </g>
      )}

      {type === 'shrine' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M66 114h88v-14H66zM80 100h60V84H80z" fill="#cfc1a4" />
          <path d="M94 84l6-56h20l6 56z" fill="#dfd2b8" />
          <circle
            className="ink-anim-spin-slow"
            cx="110"
            cy="52"
            r="16"
            fill="none"
            stroke="#6b3b8c"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <g className="ink-anim-glow">
            <circle cx="110" cy="52" r="10" fill="#6b3b8c" fillOpacity="0.48" />
            <path d="M110 38v28M96 52h28" stroke="#5c2d7c" strokeWidth="2" />
          </g>
        </g>
      )}

      {type === 'armory' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M72 30l76 76M148 30l-76 76" strokeWidth="4" />
          <path d="M64 42l16-16M140 26l16 16" strokeWidth="3" />
          <path className="ink-anim-sparkle" d="M110 56v12M104 62h12" stroke="#d9a638" strokeWidth="2.2" />
          <path d="M84 82h52l-6 22H90z" fill="#524a42" />
          <rect x="78" y="104" width="64" height="10" fill="#3a332d" />
        </g>
      )}

      {type === 'crow' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M36 96c40-10 106-10 148 0" strokeWidth="4" />
          <g className="ink-anim-crow">
            <path d="M82 90c6-26 20-44 40-44 10 0 18 5 22 10l14 4-14 6c-2 16-16 28-36 28-10 0-20-1-26-4z" fill="#231e1a" />
            <circle className="ink-anim-blink" cx="132" cy="56" r="2.7" fill="#f3e7ce" />
            <path d="M70 100l16-12 6 8z" fill="#231e1a" />
          </g>
        </g>
      )}

      {type === 'merchant' && (
        <g stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <g className="ink-anim-breathe">
            <path d="M66 114c6-28 20-42 44-42s38 14 44 42z" fill="#5d422c" />
            <path d="M86 56c4-20 14-30 24-30s20 10 24 30z" fill="#473120" />
            <circle cx="102" cy="52" r="2.2" fill="#f0c55b" className="ink-anim-eye" />
            <circle cx="118" cy="52" r="2.2" fill="#f0c55b" className="ink-anim-eye" />
          </g>
          {/* Swaying gold coins */}
          <g className="ink-anim-sway-coin-l">
            <path d="M70 46v10" strokeWidth="1.5" />
            <circle cx="70" cy="64" r="9" fill="#d9a638" />
          </g>
          <g className="ink-anim-sway-coin-r">
            <path d="M150 46v10" strokeWidth="1.5" />
            <circle cx="150" cy="64" r="9" fill="#d9a638" />
          </g>
        </g>
      )}

      {type === 'hunter' && (
        <g className="ink-anim-bow" stroke="#1c1611" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M86 24c28 16 28 68 0 84" fill="none" strokeWidth="4" />
          <path d="M86 24v84" strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M64 66h86M142 58l10 8-10 8" stroke="#9e1f1b" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
};
