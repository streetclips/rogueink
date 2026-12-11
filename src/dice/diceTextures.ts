import * as THREE from 'three';
import { DieKind } from '../game/types';

// Standard opposite-7 face order matching Three.js BoxGeometry material groups:
// 0: +X -> 3, 1: -X -> 4, 2: +Y -> 6, 3: -Y -> 1, 4: +Z -> 2, 5: -Z -> 5
export const BOX_FACE_VALUES: readonly [number, number, number, number, number, number] = [
  3, 4, 6, 1, 2, 5,
];

const materialCache = new Map<DieKind, THREE.MeshStandardMaterial[]>();

function drawParchmentGrain(
  ctx: CanvasRenderingContext2D,
  size: number,
  baseColor: string,
  inkColor: string,
  darkBg: boolean
): void {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle hand-shaded vignette along cube edges for beveled 3D ink-sketch depth
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.25,
    size / 2,
    size / 2,
    size * 0.72
  );
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(1, darkBg ? 'rgba(0,0,0,0.48)' : 'rgba(55,40,22,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle paper speckles
  ctx.fillStyle = darkBg ? 'rgba(255,245,220,0.035)' : 'rgba(28,22,16,0.045)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 73) % size;
    const y = (i * 137) % size;
    ctx.fillRect(x, y, 2, 2);
  }

  // Hand-drawn double ink border
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 7;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  ctx.strokeStyle = darkBg ? 'rgba(244,234,210,0.35)' : 'rgba(26,21,16,0.32)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(22, 22, size - 44, size - 44);

  // Corner crosshatching marks
  ctx.strokeStyle = darkBg ? 'rgba(244,234,210,0.2)' : 'rgba(26,21,16,0.18)';
  ctx.lineWidth = 2;
  const corners = [
    [22, 22, 1, 1],
    [size - 22, 22, -1, 1],
    [22, size - 22, 1, -1],
    [size - 22, size - 22, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * (k * 7), cy);
      ctx.lineTo(cx, cy + dy * (k * 7));
      ctx.stroke();
    }
  }
}

function drawInkPip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fill: string,
  ring?: string
): void {
  if (ring) {
    ctx.beginPath();
    ctx.arc(x, y, radius + 5, 0, Math.PI * 2);
    ctx.strokeStyle = ring;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();

  // Small ink highlight dot for hand-carved feel
  ctx.beginPath();
  ctx.arc(x - radius * 0.28, y - radius * 0.28, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fill();
}

function drawPips(
  ctx: CanvasRenderingContext2D,
  size: number,
  face: number,
  fill: string,
  ring?: string
): void {
  const c = size / 2;
  const off = size * 0.24;
  const r = size * 0.082;

  const coords: Record<number, Array<[number, number]>> = {
    1: [[c, c]],
    2: [
      [c - off, c - off],
      [c + off, c + off],
    ],
    3: [
      [c - off, c - off],
      [c, c],
      [c + off, c + off],
    ],
    4: [
      [c - off, c - off],
      [c + off, c - off],
      [c - off, c + off],
      [c + off, c + off],
    ],
    5: [
      [c - off, c - off],
      [c + off, c - off],
      [c, c],
      [c - off, c + off],
      [c + off, c + off],
    ],
    6: [
      [c - off, c - off],
      [c + off, c - off],
      [c - off, c],
      [c + off, c],
      [c - off, c + off],
      [c + off, c + off],
    ],
  };

  for (const [px, py] of coords[face] ?? []) {
    drawInkPip(ctx, px, py, r, fill, ring);
  }
}

function drawPoisonDrop(ctx: CanvasRenderingContext2D, size: number): void {
  const c = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(c, size * 0.2);
  ctx.bezierCurveTo(size * 0.74, size * 0.52, size * 0.74, size * 0.78, c, size * 0.8);
  ctx.bezierCurveTo(size * 0.26, size * 0.78, size * 0.26, size * 0.52, c, size * 0.2);
  ctx.closePath();
  ctx.fillStyle = '#7bf08b';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0e1f14';
  ctx.stroke();

  // Inner ink shine & "-1"
  ctx.fillStyle = '#0e1f14';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('-1', c, size * 0.6);
  ctx.restore();
}

function drawCurseSkull(ctx: CanvasRenderingContext2D, size: number): void {
  const c = size / 2;
  ctx.save();
  // Cranium
  ctx.beginPath();
  ctx.arc(c, size * 0.44, size * 0.23, Math.PI, 0);
  ctx.lineTo(c + size * 0.2, size * 0.62);
  ctx.lineTo(c + size * 0.12, size * 0.64);
  ctx.lineTo(c + size * 0.12, size * 0.77);
  ctx.lineTo(c - size * 0.12, size * 0.77);
  ctx.lineTo(c - size * 0.12, size * 0.64);
  ctx.lineTo(c - size * 0.2, size * 0.62);
  ctx.closePath();
  ctx.fillStyle = '#e7d5ff';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#180d22';
  ctx.stroke();

  // Eye sockets
  ctx.fillStyle = '#180d22';
  ctx.beginPath();
  ctx.arc(c - 24, size * 0.45, 13, 0, Math.PI * 2);
  ctx.arc(c + 24, size * 0.45, 13, 0, Math.PI * 2);
  ctx.fill();

  // Teeth scratches
  ctx.strokeStyle = '#180d22';
  ctx.lineWidth = 4;
  for (const dx of [-10, 0, 10]) {
    ctx.beginPath();
    ctx.moveTo(c + dx, size * 0.66);
    ctx.lineTo(c + dx, size * 0.77);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlankRune(ctx: CanvasRenderingContext2D, size: number, stroke: string): void {
  const c = size / 2;
  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(c, c, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function createFaceTexture(kind: DieKind, face: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  if (kind === 'character') {
    drawParchmentGrain(ctx, size, '#f4ead2', '#1d1711', false);

    if (face === 1) {
      // Crossed-out ink Miss symbol!
      const c = size / 2;
      drawInkPip(ctx, c, c, 24, '#7e221b');
      ctx.strokeStyle = '#1d1711';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c - 44, c - 44);
      ctx.lineTo(c + 44, c + 44);
      ctx.moveTo(c + 44, c - 44);
      ctx.lineTo(c - 44, c + 44);
      ctx.stroke();
    } else if (face === 6) {
      // Crimson & gold burst behind the 6 pips for CRIT!
      const c = size / 2;
      ctx.save();
      ctx.strokeStyle = 'rgba(176, 36, 28, 0.35)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 12; i++) {
        const angle = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(angle) * 32, c + Math.sin(angle) * 32);
        ctx.lineTo(c + Math.cos(angle) * 96, c + Math.sin(angle) * 96);
        ctx.stroke();
      }
      ctx.restore();
      drawPips(ctx, size, 6, '#a91e1a', '#c9932c');
    } else if (face === 5) {
      drawPips(ctx, size, 5, '#1b1510', 'rgba(181,132,38,0.65)');
    } else {
      drawPips(ctx, size, face, '#1b1510');
    }
  } else if (kind === 'dungeon') {
    drawParchmentGrain(ctx, size, '#211c18', '#e8dcc0', true);
    if (face === 1) {
      // Monster miss!
      const c = size / 2;
      ctx.strokeStyle = '#a89c85';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(c, c, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(c - 34, c + 34);
      ctx.lineTo(c + 34, c - 34);
      ctx.stroke();
    } else if (face === 6) {
      // Crimson armor pierce!
      drawPips(ctx, size, 6, '#e04235', '#f6c453');
    } else {
      drawPips(ctx, size, face, '#f0e4c8');
    }
  } else if (kind === 'poison') {
    drawParchmentGrain(ctx, size, '#1d3826', '#98e0a4', true);
    if (face <= 3) {
      drawPoisonDrop(ctx, size);
    } else {
      drawBlankRune(ctx, size, 'rgba(152,224,164,0.35)');
    }
  } else {
    // Curse die (purple)
    drawParchmentGrain(ctx, size, '#2f1a40', '#d8b7f5', true);
    if (face <= 3) {
      drawCurseSkull(ctx, size);
    } else {
      drawBlankRune(ctx, size, 'rgba(216,183,245,0.35)');
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function getDiceMaterials(kind: DieKind): THREE.MeshStandardMaterial[] {
  const existing = materialCache.get(kind);
  if (existing) return existing;

  const mats = BOX_FACE_VALUES.map((face) => {
    const map = createFaceTexture(kind, face);
    return new THREE.MeshStandardMaterial({
      map,
      roughness: kind === 'character' ? 0.55 : 0.45,
      metalness: kind === 'dungeon' ? 0.12 : 0.04,
    });
  });
  materialCache.set(kind, mats);
  return mats;
}

/** Parchment-and-ink tabletop tray floor texture */
let cachedFloorTex: THREE.CanvasTexture | null = null;
export function getTrayFloorTexture(): THREE.CanvasTexture {
  if (cachedFloorTex) return cachedFloorTex;
  const w = 512;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Aged leather/stone sketchbook mat
  ctx.fillStyle = '#e7dac0';
  ctx.fillRect(0, 0, w, h);

  // Soft ink-wash radial shadow
  const grad = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 310);
  grad.addColorStop(0, 'rgba(255,248,232,0.4)');
  grad.addColorStop(1, 'rgba(42,32,22,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle compass rose / alchemy circle etched in the center of the dice tray
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.strokeStyle = 'rgba(38, 28, 18, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32);
    ctx.lineTo(Math.cos(a) * 108, Math.sin(a) * 108);
    ctx.stroke();
  }
  ctx.restore();

  // Hand-drawn ink frame lines
  ctx.strokeStyle = 'rgba(28, 22, 16, 0.36)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Crosshatch corners
  ctx.strokeStyle = 'rgba(28, 22, 16, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(18 + i * 8, 18);
    ctx.lineTo(18, 18 + i * 8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w - 18 - i * 8, h - 18);
    ctx.lineTo(w - 18, h - 18 - i * 8);
    ctx.stroke();
  }

  cachedFloorTex = new THREE.CanvasTexture(canvas);
  cachedFloorTex.colorSpace = THREE.SRGBColorSpace;
  return cachedFloorTex;
}
