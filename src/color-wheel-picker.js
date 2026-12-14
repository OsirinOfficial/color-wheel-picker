import {
  hsvToRgb,
  rgbToHsv,
  toHex,
  parseHex,
  formatColor,
  harmonyPalette,
} from './color-utils.js';

const SIZE = 200;               // rozmiar koła w px
const RADIUS = SIZE / 2;
const MAX_PALETTE = 12;
const DEFAULT_VALUE = '#3b82f6';
const FORMATS = ['hex', 'rgb', 'hsl'];

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      --ccp-accent: #4f46e5;
      --ccp-accent-soft: #eef2ff;
      --ccp-bg: #ffffff;
      --ccp-text: #111827;
      --ccp-muted: #6b7280;
      --ccp-border: #e5e7eb;
      --ccp-radius: 16px;
      display: inline-block;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: var(--ccp-text);
    }
    .card {
      box-sizing: border-box;
      width: 440px;
      max-width: 100%;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      background: var(--ccp-bg);
      border: 1px solid var(--ccp-border);
      border-radius: var(--ccp-radius);
      box-shadow: 0 10px 30px rgba(17, 24, 39, 0.08);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      justify-content: center;
      align-items: center;
    }
    .wheel {
      position: relative;
      width: ${SIZE}px;
      height: ${SIZE}px;
      flex: none;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      cursor: crosshair;
      touch-action: none;
    }
    canvas:focus-visible {
      outline: 3px solid var(--ccp-accent);
      outline-offset: 4px;
    }
    .marker {
      position: absolute;
      width: 16px;
      height: 16px;
      margin: -8px 0 0 -8px;
      border: 3px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.4), 0 2px 6px rgba(0, 0, 0, 0.3);
      pointer-events: none;
    }
    .side {
      flex: 1;
      min-width: 180px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .preview {
      height: 72px;
      border-radius: 12px;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
    }
    .label {
      display: block;
      margin-bottom: 6px;
      font-size: 13px;
      font-weight: 600;
      color: var(--ccp-muted);
    }
    .brightness {
      width: 100%;
      margin: 0;
      accent-color: var(--ccp-accent);
    }
    .out-row {
      display: flex;
      gap: 8px;
    }
    select,
    input[type="text"] {
      font: inherit;
      font-size: 14px;
      padding: 9px 10px;
      color: var(--ccp-text);
      background: #fff;
      border: 1px solid var(--ccp-border);
      border-radius: 10px;
    }
    select {
      cursor: pointer;
    }
    .output {
      flex: 1;
      min-width: 0;
      font-family: ui-monospace, Menlo, Consolas, monospace;
      text-transform: uppercase;
    }
    .output[readonly] {
      background: #f9fafb;
      color: var(--ccp-muted);
    }
    .output.invalid {
      border-color: #dc2626;
    }
    button {
      font: inherit;
      font-weight: 600;
      padding: 9px 14px;
      color: #fff;
      background: var(--ccp-accent);
      border: none;
      border-radius: 10px;
      cursor: pointer;
      transition: filter 0.15s, transform 0.05s;
    }
    button:hover:not(:disabled) {
      filter: brightness(1.08);
    }
    button:active:not(:disabled) {
      transform: scale(0.98);
    }
    button:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
    .ghost {
      color: var(--ccp-accent);
      background: var(--ccp-accent-soft);
    }
    button:focus-visible,
    select:focus-visible,
    input:focus-visible {
      outline: 3px solid var(--ccp-accent);
      outline-offset: 2px;
    }
    .status {
      min-height: 16px;
      font-size: 12px;
      color: var(--ccp-accent);
    }
    .palette {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-top: 18px;
      border-top: 1px solid var(--ccp-border);
    }
    .palette-head {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
    }
    .palette-title {
      font-size: 15px;
      font-weight: 700;
    }
    .palette-tools {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }
    .palette-tools button {
      padding: 7px 10px;
      font-size: 13px;
    }
    .strip {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
      gap: 10px;
    }
    .empty {
      grid-column: 1 / -1;
      padding: 14px;
      font-size: 13px;
      color: var(--ccp-muted);
      text-align: center;
      border: 1px dashed var(--ccp-border);
      border-radius: 12px;
    }
    .item {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .sw {
      height: 56px;
      padding: 0;
      background: none;
      border-radius: 12px;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
      transition: transform 0.12s;
    }
    .sw:hover {
      transform: translateY(-2px);
    }
    .sw[aria-pressed="true"] {
      box-shadow: 0 0 0 3px #fff, 0 0 0 5px var(--ccp-accent);
    }
    .caption {
      font: 12px ui-monospace, Menlo, Consolas, monospace;
      text-align: center;
      text-transform: uppercase;
      color: var(--ccp-muted);
    }
    .rm {
      display: none;
      position: absolute;
      top: -6px;
      right: -6px;
      width: 22px;
      height: 22px;
      padding: 0;
      font-size: 13px;
      line-height: 22px;
      border-radius: 50%;
      background: #111827;
    }
    .item:hover .rm,
    .item:focus-within .rm {
      display: block;
    }
    @media (max-width: 480px) {
      .card {
        width: 100%;
      }
    }
  </style>

  <div class="card" part="card">
    <div class="top">
      <div class="wheel" part="wheel">
        <canvas width="${SIZE}" height="${SIZE}" tabindex="0" role="application"
                aria-label="Koło barw. Strzałki w lewo i w prawo zmieniają odcień, w górę i w dół nasycenie. Shift przyspiesza zmianę."></canvas>
        <div class="marker" part="marker"></div>
      </div>

      <div class="side">
        <div class="preview" part="preview"></div>

        <div>
          <span class="label" id="bri-label">Jasność</span>
          <input class="brightness" type="range" min="0" max="100" step="1"
                 aria-labelledby="bri-label" part="brightness">
        </div>

        <div>
          <span class="label" id="fmt-label">Format</span>
          <div class="out-row">
            <select class="format" aria-labelledby="fmt-label" part="format">
              <option value="hex">HEX</option>
              <option value="rgb">RGB</option>
              <option value="hsl">HSL</option>
            </select>
            <input class="output" type="text" spellcheck="false"
                   aria-label="Wartość koloru" part="output">
            <button type="button" class="copy" part="copy">Kopiuj</button>
          </div>
          <div class="status" role="status" aria-live="polite"></div>
        </div>
      </div>
    </div>

    <section class="palette" part="palette" aria-label="Paleta kolorów">
      <div class="palette-head">
        <span class="palette-title">Paleta</span>
        <div class="palette-tools">
          <select class="harmony" aria-label="Typ harmonii">
            <option value="analogous">Analogiczna</option>
            <option value="complementary">Komplementarna</option>
            <option value="triadic">Triadyczna</option>
            <option value="tetradic">Tetradyczna</option>
            <option value="monochromatic">Monochromatyczna</option>
          </select>
          <button type="button" class="gen">Generuj</button>
          <button type="button" class="ghost add">Dodaj kolor</button>
          <button type="button" class="ghost copy-pal">Kopiuj CSS</button>
          <button type="button" class="ghost clear">Wyczyść</button>
        </div>
      </div>
      <div class="strip" aria-live="polite"></div>
    </section>
  </div>
`;

class ColorWheelPicker extends HTMLElement {
  static formAssociated = true;
  static observedAttributes = ['value', 'format'];

  #hsv = { h: 0, s: 0, v: 1 };
  #format = 'hex';
  #palette = [];
  #internals;
  #statusTimer = null;
  #els = {};

  constructor() {
    super();
    this.#internals = this.attachInternals();

    const root = this.attachShadow({ mode: 'open' });
    root.appendChild(template.content.cloneNode(true));

    const $ = (sel) => root.querySelector(sel);
    this.#els = {
      canvas: $('canvas'),
      marker: $('.marker'),
      preview: $('.preview'),
      bright: $('.brightness'),
      format: $('.format'),
      output: $('.output'),
      copy: $('.copy'),
      status: $('.status'),
      strip: $('.strip'),
      harmony: $('.harmony'),
      gen: $('.gen'),
      add: $('.add'),
      copyPal: $('.copy-pal'),
      clear: $('.clear'),
    };

    this.#bindEvents();
    this.value = DEFAULT_VALUE;
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'value' && newValue) this.value = newValue;
    if (name === 'format') this.format = newValue;
  }

  // Obsługa formularza: reset przywraca wartość z atrybutu value
  formResetCallback() {
    this.value = this.getAttribute('value') ?? DEFAULT_VALUE;
  }

  /* ---------- API publiczne ---------- */

  get value() {
    return toHex(this.#rgb());
  }

  set value(hex) {
    const rgb = parseHex(hex);
    if (!rgb) return;
    this.#hsv = rgbToHsv(...rgb);
    this.#drawWheel();
    this.#render();
    this.#renderPalette();
  }

  get format() {
    return this.#format;
  }

  set format(f) {
    this.#format = FORMATS.includes(f) ? f : 'hex';
    this.#els.format.value = this.#format;
    this.#render();
  }

  get palette() {
    return [...this.#palette];
  }

  set palette(list) {
    const colors = (Array.isArray(list) ? list : [])
      .map((c) => parseHex(c))
      .filter(Boolean)
      .map((rgb) => toHex(rgb));
    this.#setPalette([...new Set(colors)]);
  }

  /* ---------- Zdarzenia ---------- */

  #bindEvents() {
    const { canvas, bright, format, output, copy, gen, harmony, add, copyPal, clear } = this.#els;

    canvas.addEventListener('pointerdown', (e) => {
      canvas.focus();
      canvas.setPointerCapture(e.pointerId);
      this.#pick(e);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) this.#pick(e);
    });

    canvas.addEventListener('keydown', (e) => this.#onKey(e));

    bright.addEventListener('input', () => {
      this.#hsv = { ...this.#hsv, v: Number(bright.value) / 100 };
      this.#update({ redraw: true });
    });

    format.addEventListener('change', () => {
      this.format = format.value;
    });

    output.addEventListener('input', () => {
      if (this.#format !== 'hex') return;
      const rgb = parseHex(output.value);
      output.classList.toggle('invalid', !rgb);
      if (!rgb) return;
      this.#hsv = rgbToHsv(...rgb);
      this.#update({ redraw: true });
    });

    copy.addEventListener('click', () => {
      this.#copyText(formatColor(this.#rgb(), this.#format), 'Skopiowano!');
    });

    gen.addEventListener('click', () => {
      this.#setPalette(harmonyPalette(this.#hsv, harmony.value));
    });

    add.addEventListener('click', () => {
      const hex = this.value;
      if (!this.#palette.includes(hex) && this.#palette.length < MAX_PALETTE) {
        this.#setPalette([...this.#palette, hex]);
      }
    });

    copyPal.addEventListener('click', () => {
      const css = `:root {\n${this.#palette
        .map((c, i) => `  --color-${i + 1}: ${c};`)
        .join('\n')}\n}`;
      this.#copyText(css, 'Skopiowano paletę');
    });

    clear.addEventListener('click', () => this.#setPalette([]));
  }

  // Kliknięcie lub przeciągnięcie po kole
  #pick(e) {
    const rect = this.#els.canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SIZE - RADIUS;
    const y = ((e.clientY - rect.top) / rect.height) * SIZE - RADIUS;

    let h = (Math.atan2(y, x) * 180) / Math.PI;
    if (h < 0) h += 360;
    const s = Math.min(Math.hypot(x, y) / RADIUS, 1);

    this.#hsv = { h, s, v: this.#hsv.v };
    this.#update();
  }

  // Klawiatura: strzałki zmieniają odcień (lewo/prawo) i nasycenie (góra/dół)
  #onKey(e) {
    const step = e.shiftKey ? 10 : 1;
    const stepS = e.shiftKey ? 0.1 : 0.01;
    let { h, s } = this.#hsv;

    switch (e.key) {
      case 'ArrowLeft':  h = (h - step + 360) % 360; break;
      case 'ArrowRight': h = (h + step) % 360; break;
      case 'ArrowUp':    s = Math.min(1, s + stepS); break;
      case 'ArrowDown':  s = Math.max(0, s - stepS); break;
      default: return;
    }
    e.preventDefault();
    this.#hsv = { h, s, v: this.#hsv.v };
    this.#update();
  }

  /* ---------- Stan i renderowanie ---------- */

  #rgb() {
    const { h, s, v } = this.#hsv;
    return hsvToRgb(h, s, v);
  }

  // Aktualizacja widoku po zmianie koloru + emisja zdarzenia change
  #update({ redraw = false } = {}) {
    if (redraw) this.#drawWheel();
    this.#render();
    this.#renderPalette();
    this.#dispatch('change', { value: this.value });
  }

  // Rysuje koło barw dla aktualnej jasności (piksel po pikselu)
  #drawWheel() {
    const ctx = this.#els.canvas.getContext('2d');
    const img = ctx.createImageData(SIZE, SIZE);
    const { v } = this.#hsv;

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = x + 0.5 - RADIUS;
        const dy = y + 0.5 - RADIUS;
        const dist = Math.hypot(dx, dy) / RADIUS;
        if (dist > 1) continue;

        let h = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (h < 0) h += 360;

        const [r, g, b] = hsvToRgb(h, dist, v);
        const i = (y * SIZE + x) * 4;
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  // Marker, podgląd, suwak, pole wyjściowe i wartość formularza
  #render() {
    const { h, s, v } = this.#hsv;
    const rgb = this.#rgb();
    const hex = toHex(rgb);
    const rad = (h * Math.PI) / 180;
    const { marker, preview, bright, output } = this.#els;

    marker.style.left = `${50 + s * 50 * Math.cos(rad)}%`;
    marker.style.top = `${50 + s * 50 * Math.sin(rad)}%`;
    marker.style.background = hex;
    preview.style.background = hex;
    bright.value = String(Math.round(v * 100));

    // Nie nadpisuj pola, w którym użytkownik właśnie pisze
    if (this.shadowRoot.activeElement !== output) {
      output.value = formatColor(rgb, this.#format);
      output.classList.remove('invalid');
    }
    output.readOnly = this.#format !== 'hex';

    this.#internals.setFormValue(hex);
  }

  // Przebudowa palety (bezpieczna: tekst i style, bez innerHTML)
  #renderPalette() {
    const { strip, add, copyPal, clear } = this.#els;
    const current = this.value;
    strip.replaceChildren();

    if (this.#palette.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Paleta jest pusta. Dodaj bieżący kolor albo wygeneruj harmonię.';
      strip.append(empty);
    }

    for (const hex of this.#palette) {
      const item = document.createElement('div');
      item.className = 'item';

      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = 'sw';
      sw.style.background = hex;
      sw.setAttribute('aria-label', `Wybierz kolor ${hex.toUpperCase()}`);
      sw.setAttribute('aria-pressed', String(hex === current));
      sw.addEventListener('click', () => {
        this.#hsv = rgbToHsv(...parseHex(hex));
        this.#update({ redraw: true });
      });

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'rm';
      rm.textContent = '×';
      rm.setAttribute('aria-label', `Usuń kolor ${hex.toUpperCase()} z palety`);
      rm.addEventListener('click', () => {
        this.#setPalette(this.#palette.filter((c) => c !== hex));
      });

      const caption = document.createElement('span');
      caption.className = 'caption';
      caption.textContent = hex;

      item.append(sw, rm, caption);
      strip.append(item);
    }

    add.disabled = this.#palette.length >= MAX_PALETTE || this.#palette.includes(current);
    copyPal.disabled = this.#palette.length === 0;
    clear.disabled = this.#palette.length === 0;
  }

  #setPalette(list) {
    this.#palette = list.slice(0, MAX_PALETTE);
    this.#renderPalette();
    this.#dispatch('palettechange', { palette: [...this.#palette] });
  }

  /* ---------- Pomocnicze ---------- */

  async #copyText(text, message) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Awaryjnie: kopiowanie przez zaznaczenie tekstu
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      this.shadowRoot.append(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    this.#flash(message);
  }

  #flash(message) {
    const { status } = this.#els;
    status.textContent = message;
    clearTimeout(this.#statusTimer);
    this.#statusTimer = setTimeout(() => {
      status.textContent = '';
    }, 1800);
  }

  #dispatch(type, detail) {
    this.dispatchEvent(new CustomEvent(type, {
      detail,
      bubbles: true,
      composed: true,
    }));
  }
}

if (!customElements.get('color-wheel-picker')) {
  customElements.define('color-wheel-picker', ColorWheelPicker);
}

export { ColorWheelPicker };