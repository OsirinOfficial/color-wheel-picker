import { describe, it, expect } from 'vitest';
import {
  hsvToRgb,
  rgbToHsv,
  rgbToHsl,
  toHex,
  parseHex,
  formatColor,
  harmonyPalette,
} from '../../src/color-utils.js';

describe('hsvToRgb', () => {
  it.each([
    [0, [255, 0, 0]],
    [90, [128, 255, 0]],
    [150, [0, 255, 128]],
    [210, [0, 128, 255]],
    [270, [128, 0, 255]],
    [330, [255, 0, 128]],
  ])('odcień %i° daje poprawny kolor', (h, expected) => {
    expect(hsvToRgb(h, 1, 1)).toEqual(expected);
  });

  it('normalizuje odcień spoza zakresu 0–360', () => {
    expect(hsvToRgb(-120, 1, 1)).toEqual([0, 0, 255]);
    expect(hsvToRgb(360, 1, 1)).toEqual([255, 0, 0]);
  });

  it('bez nasycenia zwraca szarość o zadanej jasności', () => {
    expect(hsvToRgb(200, 0, 0.5)).toEqual([128, 128, 128]);
  });
});

describe('rgbToHsv', () => {
  it('rozpoznaje czysty czerwony, zielony i niebieski', () => {
    expect(rgbToHsv(255, 0, 0)).toEqual({ h: 0, s: 1, v: 1 });
    expect(rgbToHsv(0, 255, 0)).toEqual({ h: 120, s: 1, v: 1 });
    expect(rgbToHsv(0, 0, 255)).toEqual({ h: 240, s: 1, v: 1 });
  });

  it('obsługuje odcienie z ujemnym kątem (magenta)', () => {
    expect(rgbToHsv(255, 0, 255)).toEqual({ h: 300, s: 1, v: 1 });
  });

  it('szarość ma nasycenie 0, a czerń jasność 0', () => {
    const grey = rgbToHsv(128, 128, 128);
    expect(grey.s).toBe(0);
    expect(grey.v).toBeCloseTo(0.502, 2);
    expect(rgbToHsv(0, 0, 0)).toEqual({ h: 0, s: 0, v: 0 });
  });
});

describe('rgbToHsl', () => {
  it('czerwony ma H=0, S=100%, L=50%', () => {
    expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
  });

  it('szarość ma S=0%', () => {
    expect(rgbToHsl(128, 128, 128)).toEqual({ h: 0, s: 0, l: 50 });
  });

  it('jasny kolor (L > 50%) jest liczony poprawnie', () => {
    expect(rgbToHsl(255, 128, 128)).toEqual({ h: 0, s: 100, l: 75 });
  });

  it('czerń ma L=0%', () => {
    expect(rgbToHsl(0, 0, 0)).toEqual({ h: 0, s: 0, l: 0 });
  });
});

describe('toHex', () => {
  it('zamienia RGB na kod HEX małymi literami', () => {
    expect(toHex([255, 0, 128])).toBe('#ff0080');
    expect(toHex([0, 0, 0])).toBe('#000000');
  });
});

describe('parseHex', () => {
  it('rozumie kody pełne i skrócone, z # lub bez, w dowolnej wielkości liter', () => {
    expect(parseHex('#3b82f6')).toEqual([59, 130, 246]);
    expect(parseHex('#abc')).toEqual([170, 187, 204]);
    expect(parseHex('  #FFF ')).toEqual([255, 255, 255]);
    expect(parseHex('abc')).toEqual([170, 187, 204]);
  });

  it('zwraca null dla błędnych wartości', () => {
    expect(parseHex('zzz')).toBeNull();
    expect(parseHex('#12345')).toBeNull();
    expect(parseHex(undefined)).toBeNull();
  });
});

describe('formatColor', () => {
  it('formatuje w HEX (domyślnie), RGB i HSL', () => {
    expect(formatColor([59, 130, 246])).toBe('#3B82F6');
    expect(formatColor([59, 130, 246], 'rgb')).toBe('rgb(59, 130, 246)');
    expect(formatColor([0, 0, 0], 'hsl')).toBe('hsl(0, 0%, 0%)');
    expect(formatColor([255, 0, 0], 'hsl')).toBe('hsl(0, 100%, 50%)');
  });

  it('nieznany format zwraca HEX', () => {
    expect(formatColor([255, 0, 0], 'xyz')).toBe('#FF0000');
  });
});

describe('harmonyPalette', () => {
  const red = { h: 0, s: 1, v: 1 };

  it('komplementarna: kolor i jego dopełnienie', () => {
    expect(harmonyPalette(red, 'complementary')).toEqual(['#ff0000', '#00ffff']);
  });

  it('analogiczna: trzy sąsiednie odcienie', () => {
    expect(harmonyPalette(red, 'analogous')).toEqual(['#ff0080', '#ff0000', '#ff8000']);
  });

  it('triadyczna i tetradyczna mają odpowiednio 3 i 4 kolory', () => {
    expect(harmonyPalette(red, 'triadic')).toHaveLength(3);
    expect(harmonyPalette(red, 'tetradic')).toHaveLength(4);
  });

  it('monochromatyczna: pięć jasności tego samego odcienia', () => {
    const mono = harmonyPalette(red, 'monochromatic');
    expect(mono).toHaveLength(5);
    expect(mono[0]).toBe('#330000');
    expect(mono[4]).toBe('#ff0000');
  });

  it('nieznany typ harmonii wraca do analogicznej', () => {
    expect(harmonyPalette(red, 'xyz')).toEqual(harmonyPalette(red, 'analogous'));
  });
});