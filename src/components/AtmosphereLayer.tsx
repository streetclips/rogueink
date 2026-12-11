import React from 'react';
import { AfflictionId } from '../game/types';

interface AtmosphereLayerProps {
  floor: 1 | 2 | 3 | 4;
  afflictions: AfflictionId[];
}

const MOTES = [
  { id: 1, left: '8%', delay: '0s', duration: '7.5s', size: 4 },
  { id: 2, left: '19%', delay: '1.8s', duration: '9.2s', size: 3 },
  { id: 3, left: '33%', delay: '3.4s', duration: '8.1s', size: 5 },
  { id: 4, left: '47%', delay: '0.9s', duration: '10.4s', size: 3 },
  { id: 5, left: '61%', delay: '2.6s', duration: '7.8s', size: 4 },
  { id: 6, left: '74%', delay: '4.1s', duration: '9.6s', size: 3 },
  { id: 7, left: '86%', delay: '1.2s', duration: '8.7s', size: 5 },
  { id: 8, left: '93%', delay: '5.0s', duration: '7.2s', size: 3 },
  { id: 9, left: '26%', delay: '5.8s', duration: '9.0s', size: 4 },
  { id: 10, left: '68%', delay: '6.3s', duration: '8.4s', size: 3.5 },
];

/** Subtle floor-themed ambient particles + persistent affliction edge ambience */
export const AtmosphereLayer: React.FC<AtmosphereLayerProps> = ({
  floor,
  afflictions,
}) => {
  const hasBlindness = afflictions.includes('blindness');
  const hasPoison = afflictions.includes('poison');
  const hasCurse = afflictions.includes('curse');

  return (
    <>
      {/* Ambient floating/falling motes per dungeon floor */}
      <div className={`atmosphere-motes floor-motes-${floor}`} aria-hidden="true">
        {MOTES.map((m) => (
          <span
            key={m.id}
            className="atmos-mote"
            style={{
              left: m.left,
              width: `${m.size}px`,
              height: floor === 1 ? `${m.size * 1.9}px` : `${m.size}px`,
              animationDelay: m.delay,
              animationDuration: m.duration,
            }}
          />
        ))}
      </div>

      {/* Persistent affliction border ambience */}
      {hasPoison && <div className="affliction-edge edge-poison" aria-hidden="true" />}
      {hasCurse && <div className="affliction-edge edge-curse" aria-hidden="true" />}
      {hasBlindness && <div className="affliction-edge edge-blind" aria-hidden="true" />}
    </>
  );
};

export interface DescentBannerData {
  key: number;
  floor: 1 | 2 | 3 | 4;
  area: number;
  title: string;
  subtitle: string;
  isNewFloor: boolean;
}

const ROMAN_FLOOR: Record<1 | 2 | 3 | 4, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
};

/** Non-blocking illuminated ink banner shown briefly on floor/area descent */
export const DescentBanner: React.FC<{ data: DescentBannerData | null }> = ({ data }) => {
  if (!data) return null;
  return (
    <div
      key={data.key}
      className={`descent-plate ${data.isNewFloor ? 'is-new-floor' : 'is-area'}`}
      aria-live="polite"
    >
      <div className="descent-card">
        <span className="descent-kicker">
          PISO {ROMAN_FLOOR[data.floor]} · ÁREA {data.area}/10
        </span>
        <strong className="descent-title">{data.title}</strong>
        <span className="descent-rule" aria-hidden="true" />
        <span className="descent-sub">{data.subtitle}</span>
      </div>
    </div>
  );
};
