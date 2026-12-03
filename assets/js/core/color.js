// Colour helpers, used to keep rating colours readable on light & dark cards.

function hexToRgb(hex) {
  let h = String(hex || '').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (!/^[0-9a-f]{6}$/i.test(h) || Number.isNaN(n)) return null;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
}

function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a, b) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  if (!A || !B) return 21;
  const [l1, l2] = [luminance(A), luminance(B)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/**
 * Nudge `color` towards black (on light backgrounds) or white (on dark ones)
 * until it reaches `min` contrast against `bg`. Keeps the hue recognisable.
 */
export function readableOn(color, bg, min = 4.5) {
  const rgb = hexToRgb(color);
  const bgRgb = hexToRgb(bg);
  if (!rgb || !bgRgb) return color;
  const target = luminance(bgRgb) > 0.4 ? [0, 0, 0] : [255, 255, 255];
  for (let t = 0; t <= 1.0001; t += 0.04) {
    const mixed = rgb.map((c, i) => c + (target[i] - c) * t);
    const hex = rgbToHex(mixed);
    if (contrastRatio(hex, bg) >= min) return hex;
  }
  return rgbToHex(target);
}
