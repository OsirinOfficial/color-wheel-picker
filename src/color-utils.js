// Funkcje konwersji kolorów – czyste funkcje, bez DOM (łatwe do testowania)

const normHue = (h) => ((h % 360) + 360) % 360;

// HSV (h: 0–360, s: 0–1, v: 0–1) -> [r, g, b] (0–255)
export function hsvToRgb(h, s, v) {
  h = normHue(h);
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r;
  let g;
  let b;
  if (h < 60) {
    [r, g, b] = [c, x, 0];
  } else if (h < 120) {
    [r, g, b] = [x, c, 0];
  } else if (h < 180) {
    [r, g, b] = [0, c, x];
  } else if (h < 240) {
    [r, g, b] = [0, x, c];
  } else if (h < 300) {
    [r, g, b] = [x, 0, c];
  } else {
    [r, g, b] = [c, 0, x];
  }
  return [r, g, b].map((n) => Math.round((n + m) * 255));
}

// [r, g, b] (0–255) -> HSV
export function rgbToHsv(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = normHue(h * 60);
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

// [r, g, b] -> { h: 0–359, s: 0–100 (%), l: 0–100 (%) }
export function rgbToHsl(r, g, b) {
  const { h } = rgbToHsv(r, g, b);
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

// [r, g, b] -> "#rrggbb"
export function toHex([r, g, b]) {
  return '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('');
}

// "#rgb" / "#rrggbb" / "rrggbb" -> [r, g, b] lub null
export function parseHex(str) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(str ?? '').trim());
  if (!m) return null;
  let hex = m[1];
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// Tekst koloru w wybranym formacie
export function formatColor(rgb, format = 'hex') {
  const [r, g, b] = rgb;
  if (format === 'rgb') return `rgb(${r}, ${g}, ${b})`;
  if (format === 'hsl') {
    const { h, s, l } = rgbToHsl(r, g, b);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }
  return toHex(rgb).toUpperCase();
}

// Przesunięcia odcienia dla harmonii kolorów
const HARMONY_OFFSETS = {
  complementary: [0, 180],
  analogous: [-30, 0, 30],
  triadic: [0, 120, 240],
  tetradic: [0, 90, 180, 270],
};

// Zwraca listę kolorów HEX na podstawie koloru bazowego (HSV)
export function harmonyPalette({ h, s, v }, type) {
  if (type === 'monochromatic') {
    return [0.2, 0.4, 0.6, 0.8, 1].map((val) => toHex(hsvToRgb(h, s, val)));
  }
  const offsets = HARMONY_OFFSETS[type] ?? HARMONY_OFFSETS.analogous;
  return offsets.map((o) => toHex(hsvToRgb(h + o, s, v)));
}