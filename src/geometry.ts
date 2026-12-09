import type { Shape } from './types';

export interface Box {
  x: number; // centre
  y: number;
  w: number;
  h: number;
  shape: Shape;
}

/** Point on the outline of `box` along the ray from its centre towards (tx, ty). */
export function boundaryPoint(box: Box, tx: number, ty: number, gap = 2): { x: number; y: number } {
  const dx = tx - box.x;
  const dy = ty - box.y;
  if (dx === 0 && dy === 0) return { x: box.x, y: box.y };
  const a = box.w / 2 + gap;
  const b = box.h / 2 + gap;
  let t: number;
  switch (box.shape) {
    case 'ellipse':
    case 'circle':
      t = 1 / Math.sqrt((dx * dx) / (a * a) + (dy * dy) / (b * b));
      break;
    case 'diamond':
      t = 1 / (Math.abs(dx) / a + Math.abs(dy) / b);
      break;
    case 'pill': {
      // rectangle with fully rounded ends: approximate with a superellipse-ish blend
      const rect = 1 / Math.max(Math.abs(dx) / a, Math.abs(dy) / b);
      const ell = 1 / Math.sqrt((dx * dx) / (a * a) + (dy * dy) / (b * b));
      t = Math.abs(dy) / b > Math.abs(dx) / a ? rect : (rect + ell) / 2;
      break;
    }
    default:
      t = 1 / Math.max(Math.abs(dx) / a, Math.abs(dy) / b);
  }
  return { x: box.x + dx * t, y: box.y + dy * t };
}

/** Which side of a box a boundary point lies on, for elbow routing. */
export function sideOf(box: Box, px: number, py: number): 'left' | 'right' | 'top' | 'bottom' {
  const nx = (px - box.x) / (box.w / 2);
  const ny = (py - box.y) / (box.h / 2);
  if (Math.abs(nx) > Math.abs(ny)) return nx > 0 ? 'right' : 'left';
  return ny > 0 ? 'bottom' : 'top';
}

/** Black or white text depending on background luminance. */
export function readableText(hex: string): string {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((ch) => ch + ch).join('') : c;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const bl = parseInt(full.slice(4, 6), 16) / 255;
  const lum = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const L = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(bl);
  return L > 0.45 ? '#0f172a' : '#ffffff';
}

export function tint(hex: string, amount: number): string {
  const c = hex.replace('#', '');
  const full = c.length === 3 ? c.split('').map((ch) => ch + ch).join('') : c;
  const mix = (i: number) => {
    const v = parseInt(full.slice(i, i + 2), 16);
    return Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0');
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`;
}
