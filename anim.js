/* Animated ASCII engine. A piece registers itself with:
 *   ASCII.register('slug', { cols, rows, still: <t for the .txt snapshot>, frame(t, g) { g.put(x, y, ch, color, z) } })
 * The Player draws the grid to a <canvas> with a soft glow; g.text() gives the current frame as plain text.
 */
window.ASCII = (() => {
  'use strict';
  const defs = {}, pending = {};
  const MONO = '"JetBrains Mono","Cascadia Mono","SF Mono",ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function register(slug, def) { defs[slug] = def; }
  function load(slug, src) {
    if (defs[slug]) return Promise.resolve(defs[slug]);
    return pending[slug] ||= new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => defs[slug] ? ok(defs[slug]) : fail(new Error(`${src} did not register "${slug}"`));
      s.onerror = () => fail(new Error(`failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  class Grid {
    constructor(cols, rows) {
      this.cols = cols; this.rows = rows;
      const n = cols * rows;
      this.ch = new Array(n); this.color = new Array(n); this.z = new Float32Array(n);
      this.clear();
    }
    clear() { this.ch.fill(' '); this.color.fill(null); this.z.fill(-Infinity); }
    /* z: larger = closer to the viewer; a cell keeps the closest glyph */
    put(x, y, ch, color, z = 0) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
      const i = y * this.cols + x;
      if (z < this.z[i]) return;
      this.z[i] = z; this.ch[i] = ch; this.color[i] = color;
    }
    text() {
      const out = [];
      for (let y = 0; y < this.rows; y++) out.push(this.ch.slice(y * this.cols, (y + 1) * this.cols).join('').replace(/\s+$/, ''));
      return out.join('\n').replace(/^\n+|\s+$/g, '');
    }
  }

  function snapshot(def, t = def.still ?? 8) {
    const g = new Grid(def.cols, def.rows);
    def.frame(t, g);
    return g.text();
  }

  class Player {
    constructor(canvas, def, { fps = 30, glow = true } = {}) {
      this.c = canvas; this.def = def; this.fps = fps; this.glow = glow;
      this.ctx = canvas.getContext('2d');
      this.off = document.createElement('canvas');
      this.octx = this.off.getContext('2d');
      this.grid = new Grid(def.cols, def.rows);
      this.t0 = performance.now(); this.running = false; this.last = 0;
      this.canFilter = 'filter' in this.ctx;
      this.loop = this.loop.bind(this);
    }
    resize(maxW, maxH) {
      const { cols, rows } = this.def;
      this.octx.font = `100px ${MONO}`;
      const cwRatio = this.octx.measureText('M').width / 100 || 0.6;
      const lh = 1.0;
      const fs = Math.max(3, Math.min(maxW / (cols * cwRatio), maxH / (rows * lh)));
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = cols * cwRatio * fs, h = rows * lh * fs;
      this.c.style.width = `${w}px`; this.c.style.height = `${h}px`;
      for (const cv of [this.c, this.off]) { cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); }
      Object.assign(this, { fs: fs * dpr, cw: cwRatio * fs * dpr, lh: lh * fs * dpr });
      this.draw();
    }
    get t() { return reduced ? (this.def.still ?? 8) : (performance.now() - this.t0) / 1000; }
    restart() { this.t0 = performance.now(); this.draw(); }
    start() { if (this.running || reduced) { this.draw(); return; } this.running = true; requestAnimationFrame(this.loop); }
    stop() { this.running = false; }
    loop(now) {
      if (!this.running) return;
      if (now - this.last >= 1000 / this.fps - 2) { this.last = now; this.draw(); }
      requestAnimationFrame(this.loop);
    }
    draw() {
      if (!this.cw) return;
      const g = this.grid, o = this.octx, { cw, lh, fs } = this;
      g.clear();
      this.def.frame(this.t, g);
      o.clearRect(0, 0, this.off.width, this.off.height);
      o.font = `${fs}px ${MONO}`; o.textBaseline = 'middle'; o.textAlign = 'center';
      let lastColor = null;
      for (let y = 0, i = 0; y < g.rows; y++) {
        for (let x = 0; x < g.cols; x++, i++) {
          const ch = g.ch[i];
          if (ch === ' ' || !g.color[i]) continue;
          if (g.color[i] !== lastColor) { o.fillStyle = lastColor = g.color[i]; }
          o.fillText(ch, (x + 0.5) * cw, (y + 0.5) * lh);
        }
      }
      const c = this.ctx;
      c.clearRect(0, 0, this.c.width, this.c.height);
      if (this.glow && this.canFilter) {
        c.globalCompositeOperation = 'lighter';
        c.filter = `blur(${Math.max(1.5, fs * 0.45)}px)`; c.globalAlpha = 0.85; c.drawImage(this.off, 0, 0);
        c.filter = `blur(${Math.max(4, fs * 1.4)}px)`; c.globalAlpha = 0.75; c.drawImage(this.off, 0, 0);
        c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
      c.drawImage(this.off, 0, 0);
    }
  }

  /* small helpers for piece scripts */
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (n) => { n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return (n ^ (n >>> 16)) >>> 0; };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);

  return { register, load, Grid, Player, snapshot, util: { rng, hash, clamp, ease }, defs };
})();
if (typeof module !== 'undefined') module.exports = window.ASCII;
