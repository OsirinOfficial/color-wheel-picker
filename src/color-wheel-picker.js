const SIZE = 200;            // rozmiar koła w px
const RADIUS = SIZE / 2;

const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host {
      display: inline-block;
      font-family: system-ui, sans-serif;
    }
    .wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      width: ${SIZE}px;
    }
    .wheel {
      position: relative;
      width: ${SIZE}px;
      height: ${SIZE}px;
    }
    canvas {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      cursor: crosshair;
      touch-action: none;
    }
    .marker {
      position: absolute;
      width: 14px;
      height: 14px;
      margin: -7px 0 0 -7px;
      border: 2px solid #fff;
      border-radius: 50%;
      box-shadow: 0 0 0 1px #000;
      pointer-events: none;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
    }
    .swatch {
      width: 36px;
      height: 36px;
      flex: none;
      border-radius: 8px;
      border: 1px solid #0003;
    }
    input {
      flex: 1;
      min-width: 0;
      padding: 8px 10px;
      font: inherit;
      text-transform: uppercase;
      border: 1px solid #999;
      border-radius: 8px;
    }
    input.invalid {
      border-color: #d33;
      outline-color: #d33;
    }
  </style>
  <div class="wrap">
    <div class="wheel">
      <canvas width="${SIZE}" height="${SIZE}" part="wheel"></canvas>
      <div class="marker" part="marker"></div>
    </div>
    <div class="row">
      <div class="swatch" part="swatch"></div>
      <input type="text" maxlength="7" spellcheck="false"
             aria-label="Kod HEX koloru" part="input">
    </div>
  </div>
`;

/* ---------- Funkcje pomocnicze (konwersje kolorów) ---------- */

// HSV (h: 0–360, s: 0–1, v: 0–1) -> [r, g, b] (0–255)
function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r, g, b;
  if (h < 60)       [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else              [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

// [r, g, b] (0–255) -> HSV
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r)      h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else                h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

// [r, g, b] -> "#rrggbb"
function toHex([r, g, b]) {
  return '#' + [r, g, b]
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
}

// "#rgb" / "#rrggbb" / "rrggbb" -> [r, g, b] lub null, gdy niepoprawny
function parseHex(str) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str.trim());
  if (!m) return null;
  let hex = m[1];
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/* ---------- Komponent ---------- */

class ColorWheelPicker extends HTMLElement {
  static observedAttributes = ['value'];

  #hsv = { h: 0, s: 1, v: 1 };   // stan wewnętrzny: domyślnie czerwony
  #canvas;
  #marker;
  #swatch;
  #input;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.appendChild(template.content.cloneNode(true));

    this.#canvas = root.querySelector('canvas');
    this.#marker = root.querySelector('.marker');
    this.#swatch = root.querySelector('.swatch');
    this.#input = root.querySelector('input');

    this.#drawWheel();
    this.#bindEvents();
    this.#render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'value' && oldValue !== newValue) {
      this.value = newValue;
    }
  }

  // Aktualna wartość jako HEX
  get value() {
    const { h, s, v } = this.#hsv;
    return toHex(hsvToRgb(h, s, v));
  }

  // Ustawienie wartości z kodu, np. picker.value = '#3498db'
  set value(hex) {
    const rgb = parseHex(hex);
    if (!rgb) return;
    this.#hsv = rgbToHsv(...rgb);
    this.#render();
  }

  // Rysuje koło barw (jasność = 1) piksel po pikselu
  #drawWheel() {
    const ctx = this.#canvas.getContext('2d');
    const img = ctx.createImageData(SIZE, SIZE);

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const dx = x + 0.5 - RADIUS;
        const dy = y + 0.5 - RADIUS;
        const dist = Math.hypot(dx, dy) / RADIUS;
        if (dist > 1) continue;            // poza kołem: przezroczysty

        let h = (Math.atan2(dy, dx) * 180) / Math.PI;
        if (h < 0) h += 360;

        const [r, g, b] = hsvToRgb(h, dist, 1);
        const i = (y * SIZE + x) * 4;
        img.data[i]     = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  #bindEvents() {
    this.#canvas.addEventListener('pointerdown', (e) => {
      this.#canvas.setPointerCapture(e.pointerId);
      this.#pick(e);
    });

    this.#canvas.addEventListener('pointermove', (e) => {
      if (this.#canvas.hasPointerCapture(e.pointerId)) this.#pick(e);
    });

    this.#input.addEventListener('input', () => {
      const rgb = parseHex(this.#input.value);
      this.#input.classList.toggle('invalid', !rgb);
      if (!rgb) return;
      this.#hsv = rgbToHsv(...rgb);
      this.#render();
      this.#emitChange();
    });
  }

  // Przelicza położenie kursora na odcień (kąt) i nasycenie (promień)
  #pick(e) {
    const rect = this.#canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * SIZE - RADIUS;
    const y = ((e.clientY - rect.top) / rect.height) * SIZE - RADIUS;

    let h = (Math.atan2(y, x) * 180) / Math.PI;
    if (h < 0) h += 360;
    const s = Math.min(Math.hypot(x, y) / RADIUS, 1);

    this.#hsv = { h, s, v: this.#hsv.v };
    this.#render();
    this.#emitChange();
  }

  // Aktualizuje marker, podgląd i pole tekstowe
  #render() {
    const { h, s } = this.#hsv;
    const hex = this.value;
    const rad = (h * Math.PI) / 180;

    this.#marker.style.left = `${50 + s * 50 * Math.cos(rad)}%`;
    this.#marker.style.top = `${50 + s * 50 * Math.sin(rad)}%`;
    this.#marker.style.background = hex;
    this.#swatch.style.background = hex;

    // Nie nadpisuj pola, w którym użytkownik właśnie pisze
    if (this.shadowRoot.activeElement !== this.#input) {
      this.#input.value = hex.toUpperCase();
      this.#input.classList.remove('invalid');
    }
  }

  // Zdarzenie 'change' – można go nasłuchiwać z zewnątrz
  #emitChange() {
    this.dispatchEvent(new CustomEvent('change', {
      detail: { value: this.value },
      bubbles: true,
      composed: true,
    }));
  }
}

if (!customElements.get('color-wheel-picker')) {
  customElements.define('color-wheel-picker', ColorWheelPicker);
}

export { ColorWheelPicker };