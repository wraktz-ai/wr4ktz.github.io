/* wr4ktz ASCII Sandbox — image/webcam, draw, text banner, effects. Self-contained, no engine deps. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const MONO = '"JetBrains Mono","Cascadia Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace';
  const CHAR_AR = 0.5;            // cell width / height for monospace
  const TARGET_W = 1100;          // internal render width for crisp output

  const RAMPS = {
    'Classic': ' .:-=+*#%@',
    'Blocks': ' ░▒▓█',
    'Fine': " .'`^\\\",:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    'Minimal': ' .oO@',
    'Dots': ' ·•●',
    'Shade': ' ⠁⠃⠇⠧⠷⠿█',
  };
  const BRAND = [[134, 207, 174], [227, 197, 131], [216, 146, 160]]; // c1 c2 c3 (matches style.css)
  function gradColor(t) {                         // t 0..1 across brand gradient
    t = Math.max(0, Math.min(1, t)); const s = t * 2, i = Math.min(1, Math.floor(s)), f = s - i;
    const a = BRAND[i], b = BRAND[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }

  function fillRamps(sel, def) {
    sel.replaceChildren(...Object.keys(RAMPS).map((k) => { const o = document.createElement('option'); o.value = o.textContent = k; o.selected = k === def; return o; }));
  }

  // Sample a source canvas/image/video into ASCII cell data.
  const tmp = document.createElement('canvas'), tctx = tmp.getContext('2d', { willReadFrequently: true });
  function sample(src, sw, sh, cols, opt) {
    const rows = Math.max(1, Math.round(cols * (sh / sw) * CHAR_AR));
    tmp.width = cols; tmp.height = rows;
    tctx.clearRect(0, 0, cols, rows);
    tctx.drawImage(src, 0, 0, cols, rows);
    const d = tctx.getImageData(0, 0, cols, rows).data;
    const n = cols * rows;
    const ch = new Array(n), lum = new Float32Array(n), cr = new Uint8Array(n), cg = new Uint8Array(n), cb = new Uint8Array(n);
    const ramp = RAMPS[opt.ramp] || RAMPS.Classic, L = ramp.length - 1;
    const con = opt.contrast ?? 1, bri = (opt.brightness ?? 0) / 255, inv = !!opt.invert;
    for (let i = 0; i < n; i++) {
      const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], a = d[i * 4 + 3] / 255;
      let y = (0.299 * r + 0.587 * g + 0.114 * b) / 255 * a;
      y = (y - 0.5) * con + 0.5 + bri;
      if (inv) y = 1 - y;
      y = Math.max(0, Math.min(1, y));
      lum[i] = y; ch[i] = ramp[Math.round(y * L)];
      cr[i] = r; cg[i] = g; cb[i] = b;
    }
    return { cols, rows, ch, lum, cr, cg, cb };
  }

  // Render cell data to a display canvas. colorMode: 'source' | 'grad' | '#hex'
  function paint(cv, data, { glow = 0, colorMode = 'source', bg = '#000' } = {}) {
    const { cols, rows, ch, lum, cr, cg, cb } = data;
    const cw = Math.max(3, Math.floor(TARGET_W / cols)), chh = Math.round(cw / CHAR_AR);
    cv.width = cols * cw; cv.height = rows * chh;
    const g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
    g.font = `${Math.round(chh * 0.92)}px ${MONO}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const solid = colorMode[0] === '#' ? hexRGB(colorMode) : null;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, s = ch[i];
        if (s === ' ' || s === undefined) continue;
        let col;
        if (colorMode === 'source') col = [cr[i], cg[i], cb[i]];
        else if (colorMode === 'grad') { const gc = gradColor(c / (cols - 1)); const k = 0.4 + 0.6 * lum[i]; col = [gc[0] * k, gc[1] * k, gc[2] * k]; }
        else { const k = 0.4 + 0.6 * lum[i]; col = [solid[0] * k, solid[1] * k, solid[2] * k]; }
        g.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
        g.fillText(s, c * cw + cw / 2, r * chh + chh / 2 + 1);
      }
    }
    if (glow > 0) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.filter = `blur(${(glow * chh * 0.5).toFixed(1)}px)`;
      g.globalAlpha = Math.min(1, glow * 0.8);
      g.drawImage(cv, 0, 0); g.filter = 'none'; g.restore();
    }
  }
  function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function toText(data) {
    const { cols, rows, ch } = data; const out = [];
    for (let r = 0; r < rows; r++) out.push(ch.slice(r * cols, r * cols + cols).join('').replace(/\s+$/, ''));
    return out.join('\n');
  }
  function savePNG(cv, name) { cv.toBlob((b) => dl(b, name)); }
  function dl(blob, name) { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  async function copy(txt, btn) { try { await navigator.clipboard.writeText(txt); flash(btn, 'copied!'); } catch (e) { flash(btn, 'blocked'); } }
  function flash(btn, msg) { if (!btn) return; const o = btn.textContent; btn.textContent = msg; setTimeout(() => btn.textContent = o, 1100); }

  /* ---------------- tabs ---------------- */
  $$('.tab').forEach((t) => t.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.setAttribute('aria-selected', x === t));
    const id = t.dataset.tab;
    $$('.panel').forEach((p) => p.classList.toggle('on', p.dataset.panel === id));
    stopCam(); fxRun(id === 'fx');
  }));

  /* ---------------- IMAGE / WEBCAM ---------------- */
  (() => {
    const cv = $('#im-canvas'), stage = $('#im-stage'), drop = $('#im-drop');
    const ui = { cols: $('#im-cols'), ramp: $('#im-ramp'), con: $('#im-con'), bri: $('#im-bri'), glow: $('#im-glow'), color: $('#im-color'), invert: $('#im-invert') };
    fillRamps(ui.ramp, 'Classic');
    let srcImg = null, srcW = 0, srcH = 0;
    const opt = () => ({ ramp: ui.ramp.value, contrast: +ui.con.value, brightness: +ui.bri.value, invert: ui.invert.checked });
    let lastData = null;
    function render() {
      if (!srcImg) return;
      lastData = sample(srcImg, srcW, srcH, +ui.cols.value, opt());
      paint(cv, lastData, { glow: +ui.glow.value, colorMode: ui.color.checked ? 'source' : '#dfe6f2' });
    }
    function setSrc(el, w, h) { srcImg = el; srcW = w; srcH = h; drop.classList.add('hide'); render(); }
    // sliders
    const sync = () => { $('#im-colsv').textContent = ui.cols.value; $('#im-conv').textContent = (+ui.con.value).toFixed(2); $('#im-briv').textContent = ui.bri.value; $('#im-glowv').textContent = (+ui.glow.value).toFixed(2); };
    Object.values(ui).forEach((e) => e.addEventListener('input', () => { sync(); if (!camOn) render(); })); sync();
    // upload
    $('#im-file').addEventListener('click', () => $('#im-input').click());
    $('#im-input').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) loadFile(f); });
    function loadFile(f) { const img = new Image(); img.onload = () => { stopCam(); setSrc(img, img.naturalWidth, img.naturalHeight); }; img.src = URL.createObjectURL(f); }
    // drag/drop
    ['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.remove('dragover'); }));
    stage.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f && f.type.startsWith('image/')) loadFile(f); });
    // sample
    $('#im-sample').addEventListener('click', () => { stopCam(); setSrc(makeSample(), 480, 480); });
    function makeSample() {
      const c = document.createElement('canvas'); c.width = 480; c.height = 480; const x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 480, 480); g.addColorStop(0, '#1a0f3a'); g.addColorStop(1, '#0a2a3a'); x.fillStyle = g; x.fillRect(0, 0, 480, 480);
      const rg = x.createRadialGradient(200, 180, 20, 230, 210, 240); rg.addColorStop(0, '#ffe9a8'); rg.addColorStop(.4, '#d892a0'); rg.addColorStop(1, '#2a1550'); x.fillStyle = rg; x.beginPath(); x.arc(230, 210, 150, 0, 7); x.fill();
      x.fillStyle = '#86cfae'; for (let i = 0; i < 60; i++) { x.globalAlpha = Math.random(); x.fillRect(Math.random() * 480, Math.random() * 480, 2, 2); } x.globalAlpha = 1;
      return c;
    }
    // webcam
    let camOn = false, cam = null, raf = 0;
    const vid = document.createElement('video'); vid.playsInline = true; vid.muted = true;
    window._stopCam = () => { if (!camOn) return; camOn = false; cancelAnimationFrame(raf); if (cam) cam.getTracks().forEach((t) => t.stop()); cam = null; $('#im-camnote').style.display = 'none'; };
    $('#im-cam').addEventListener('click', async () => {
      if (camOn) { window._stopCam(); return; }
      try {
        cam = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
        vid.srcObject = cam; await vid.play(); camOn = true; drop.classList.add('hide'); $('#im-camnote').style.display = 'block';
        srcW = vid.videoWidth || 640; srcH = vid.videoHeight || 480;
        const loop = () => { if (!camOn) return; lastData = sample(vid, srcW, srcH, +ui.cols.value, opt()); paint(cv, lastData, { glow: +ui.glow.value, colorMode: ui.color.checked ? 'source' : '#dfe6f2' }); raf = requestAnimationFrame(loop); };
        loop();
      } catch (e) { $('#im-camnote').style.display = 'block'; $('#im-camnote').textContent = 'webcam blocked or unavailable'; }
    });
    // exports
    $('#im-png').addEventListener('click', () => render() ?? savePNG(cv, 'wr4ktz-ascii.png'));
    $('#im-copy').addEventListener('click', (e) => lastData && copy(toText(lastData), e.target));
    $('#im-txt').addEventListener('click', () => lastData && dl(new Blob([toText(lastData)], { type: 'text/plain' }), 'wr4ktz-ascii.txt'));
  })();
  function stopCam() { if (window._stopCam) window._stopCam(); }

  /* ---------------- DRAW ---------------- */
  (() => {
    const cv = $('#dr-canvas'), stage = $('#dr-stage');
    let cols = 60, rows = 30, grid = [], colors = [];
    const GLYPHS = ['█', '▓', '▒', '░', '#', '@', '*', '+', '.', 'o', 'O', '/', '\\', '|', '-', '='];
    const SW = ['#86cfae', '#e3c583', '#d892a0', '#8fc8e8', '#a58bd8', '#ffffff', '#828b9c'];
    let glyph = '█', color = '#86cfae', brush = 1, erasing = false;
    function reset() { rows = Math.round(cols * CHAR_AR); grid = new Array(cols * rows).fill(' '); colors = new Array(cols * rows).fill('#86cfae'); render(); }
    function render() {
      const cw = Math.max(5, Math.floor(TARGET_W / cols)), chh = Math.round(cw / CHAR_AR);
      cv.width = cols * cw; cv.height = rows * chh; const g = cv.getContext('2d');
      g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
      // faint grid
      g.strokeStyle = '#ffffff07'; g.lineWidth = 1;
      for (let c = 0; c <= cols; c++) { g.beginPath(); g.moveTo(c * cw, 0); g.lineTo(c * cw, cv.height); g.stroke(); }
      for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * chh); g.lineTo(cv.width, r * chh); g.stroke(); }
      g.font = `${Math.round(chh * 0.92)}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; if (grid[i] === ' ') continue; g.fillStyle = colors[i]; g.fillText(grid[i], c * cw + cw / 2, r * chh + chh / 2 + 1); }
    }
    // glyph picker
    $('#dr-glyphs').replaceChildren(...GLYPHS.map((ch) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = ch; b.setAttribute('aria-pressed', ch === glyph); b.textContent = ch; return b; }));
    $$('#dr-glyphs button').forEach((b, idx) => b.addEventListener('click', () => { glyph = GLYPHS[idx]; erasing = false; $('#dr-erase').setAttribute('aria-pressed', 'false'); $('#dr-custom').value = ''; $$('#dr-glyphs button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $('#dr-custom').addEventListener('input', (e) => { if (e.target.value) { glyph = e.target.value[0]; erasing = false; $('#dr-erase').setAttribute('aria-pressed', 'false'); $$('#dr-glyphs button').forEach((x) => x.setAttribute('aria-pressed', 'false')); } });
    // colors
    $('#dr-colors').replaceChildren(...SW.map((c) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.style.background = c; b.setAttribute('aria-pressed', c === color); return b; }));
    $$('#dr-colors button').forEach((b) => b.addEventListener('click', () => { color = b.dataset.c; $('#dr-colorpick').value = color; $$('#dr-colors button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $('#dr-colorpick').addEventListener('input', (e) => { color = e.target.value; $$('#dr-colors button').forEach((x) => x.setAttribute('aria-pressed', 'false')); });
    // brush / size / tools
    $('#dr-size').addEventListener('input', (e) => { cols = +e.target.value; $('#dr-sizev').textContent = `${cols} × ${Math.round(cols * CHAR_AR)}`; reset(); });
    $('#dr-brush').addEventListener('input', (e) => { brush = +e.target.value; $('#dr-brushv').textContent = brush; });
    $('#dr-erase').addEventListener('click', (e) => { erasing = !erasing; e.target.setAttribute('aria-pressed', erasing); });
    $('#dr-clear').addEventListener('click', reset);
    // painting
    let down = false;
    function paintAt(ev) {
      const r = cv.getBoundingClientRect(); const cw = cv.width / cols, chh = cv.height / rows;
      const cx = Math.floor((ev.clientX - r.left) / r.width * cv.width / cw);
      const cy = Math.floor((ev.clientY - r.top) / r.height * cv.height / chh);
      const half = Math.floor(brush / 2);
      for (let dy = -half; dy <= half; dy++) for (let dx = -half; dx <= half; dx++) {
        const c = cx + dx, y = cy + dy; if (c < 0 || y < 0 || c >= cols || y >= rows) continue;
        const i = y * cols + c; grid[i] = erasing ? ' ' : glyph; colors[i] = color;
      }
      render();
    }
    cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); paintAt(e); });
    cv.addEventListener('pointermove', (e) => { if (down) paintAt(e); });
    cv.addEventListener('pointerup', () => down = false);
    cv.addEventListener('pointerleave', () => down = false);
    // export
    const asData = () => ({ cols, rows, ch: grid });
    $('#dr-png').addEventListener('click', () => savePNG(cv, 'wr4ktz-draw.png'));
    $('#dr-copy').addEventListener('click', (e) => copy(toText(asData()), e.target));
    $('#dr-txt').addEventListener('click', () => dl(new Blob([toText(asData())], { type: 'text/plain' }), 'wr4ktz-draw.txt'));
    reset();
  })();

  /* ---------------- TEXT BANNER ---------------- */
  (() => {
    const cv = $('#tx-canvas');
    const ui = { text: $('#tx-text'), font: $('#tx-font'), cols: $('#tx-cols'), ramp: $('#tx-ramp'), glow: $('#tx-glow'), color: $('#tx-color') };
    fillRamps(ui.ramp, 'Blocks');
    let lastData = null;
    function render() {
      const txt = ui.text.value || ' '; const cols = +ui.cols.value;
      // render text to an offscreen bitmap sized to its bounds
      const fs = 200; const font = ui.font.value.replace('1px', fs + 'px');
      const m = document.createElement('canvas'), mx = m.getContext('2d');
      mx.font = font; const lines = txt.split('\n');
      let w = 10; lines.forEach((l) => { w = Math.max(w, mx.measureText(l).width); });
      const lh = fs * 1.1, pad = fs * 0.2; m.width = Math.ceil(w + pad * 2); m.height = Math.ceil(lh * lines.length + pad * 2);
      mx.fillStyle = '#000'; mx.fillRect(0, 0, m.width, m.height);
      mx.font = font; mx.fillStyle = '#fff'; mx.textBaseline = 'top'; mx.textAlign = 'left';
      lines.forEach((l, i) => mx.fillText(l, pad, pad + i * lh));
      lastData = sample(m, m.width, m.height, cols, { ramp: ui.ramp.value, contrast: 1.2, brightness: 0, invert: false });
      const cm = ui.color.value === 'grad' ? 'grad' : ui.color.value === 'white' ? '#ffffff' : ui.color.value === 'c1' ? '#86cfae' : ui.color.value === 'c2' ? '#e3c583' : '#d892a0';
      paint(cv, lastData, { glow: +ui.glow.value, colorMode: cm });
    }
    const sync = () => { $('#tx-colsv').textContent = ui.cols.value; $('#tx-glowv').textContent = (+ui.glow.value).toFixed(2); };
    Object.values(ui).forEach((e) => e.addEventListener('input', () => { sync(); render(); })); sync();
    $('#tx-png').addEventListener('click', () => savePNG(cv, 'wr4ktz-banner.png'));
    $('#tx-copy').addEventListener('click', (e) => lastData && copy(toText(lastData), e.target));
    $('#tx-txt').addEventListener('click', () => lastData && dl(new Blob([toText(lastData)], { type: 'text/plain' }), 'wr4ktz-banner.txt'));
    render();
  })();

  /* ---------------- EFFECTS ---------------- */
  const fx = (() => {
    const cv = $('#fx-canvas');
    const buf = document.createElement('canvas');   // persistent trails live here; glow is composited from it, never from itself
    const ui = { kind: $('#fx-kind'), cols: $('#fx-cols'), spd: $('#fx-spd'), glow: $('#fx-glow'), pal: $('#fx-pal') };
    const PAL = { mint: [134, 207, 174], amber: [227, 197, 131], violet: [165, 139, 216], ice: [143, 200, 232] };
    const GL = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽ01<>*#=+'.split('');
    let cols = 110, rows = 55, cw = 10, chh = 20, raf = 0, playing = false, t = 0;
    let drops = [], chars = [], waves = null, life = null, lifeStep = 0;
    function dims() {
      cols = +ui.cols.value; rows = Math.round(cols * CHAR_AR);
      cw = Math.max(4, Math.floor(1000 / cols)); chh = Math.round(cw / CHAR_AR);
      cv.width = buf.width = cols * cw; cv.height = buf.height = rows * chh;
    }
    function initMatrix() { drops = new Array(cols); chars = new Array(cols * rows).fill(' '); for (let c = 0; c < cols; c++) drops[c] = -Math.random() * rows; }
    function initLife() { life = new Uint8Array(cols * rows); for (let i = 0; i < life.length; i++) life[i] = Math.random() < 0.18 ? 1 : 0; }
    function colAt(frac) { const p = ui.pal.value; if (p === 'brand') return gradColor(frac); const b = PAL[p] || PAL.mint; return b.slice(); }
    function frame() {
      if (!playing) return;
      const out = cv.getContext('2d'), g = buf.getContext('2d'); const spd = +ui.spd.value;
      const kind = ui.kind.value;
      g.fillStyle = kind === 'matrix' ? 'rgba(0,0,0,0.18)' : '#000'; g.fillRect(0, 0, cv.width, cv.height);
      g.font = `${Math.round(chh * 0.92)}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (kind === 'matrix') {
        for (let c = 0; c < cols; c++) {
          drops[c] += spd * 0.6;
          const head = Math.floor(drops[c]);
          if (head >= 0 && head < rows) chars[head * cols + c] = GL[(Math.random() * GL.length) | 0];
          if (drops[c] > rows + Math.random() * 20) drops[c] = -Math.random() * 20;
          for (let r = 0; r < rows; r++) {
            const s = chars[r * cols + c]; if (s === ' ') continue;
            const dist = head - r;
            if (dist < 0 || dist > 18) { continue; }
            const base = colAt(c / (cols - 1)); let col;
            if (dist === 0) col = [220, 255, 230]; else { const k = 1 - dist / 18; col = [base[0] * k, base[1] * k, base[2] * k]; }
            g.fillStyle = `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`;
            g.fillText(s, c * cw + cw / 2, r * chh + chh / 2 + 1);
          }
        }
      } else if (kind === 'waves') {
        t += spd * 0.04; const ramp = RAMPS.Classic, L = ramp.length - 1;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const v = (Math.sin(c * 0.25 + t) + Math.sin(r * 0.3 - t * 1.3) + Math.sin((c + r) * 0.15 + t * 0.7)) / 3;
          const y = (v + 1) / 2; const s = ramp[Math.round(y * L)]; if (s === ' ') continue;
          const base = colAt((c / (cols - 1) + y) / 2); const k = 0.35 + 0.65 * y;
          g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`;
          g.fillText(s, c * cw + cw / 2, r * chh + chh / 2 + 1);
        }
      } else { // life
        lifeStep += spd; if (lifeStep >= 3) { lifeStep = 0; stepLife(); }
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          if (!life[r * cols + c]) continue; const base = colAt(c / (cols - 1));
          g.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
          g.fillText('#', c * cw + cw / 2, r * chh + chh / 2 + 1);
        }
      }
      out.fillStyle = '#000'; out.fillRect(0, 0, cv.width, cv.height);
      out.drawImage(buf, 0, 0);
      const glow = +ui.glow.value;
      if (glow > 0) { out.save(); out.globalCompositeOperation = 'lighter'; out.filter = `blur(${(glow * chh * 0.5).toFixed(1)}px)`; out.globalAlpha = Math.min(1, glow * 0.7); out.drawImage(buf, 0, 0); out.restore(); }
      raf = requestAnimationFrame(frame);
    }
    function stepLife() {
      const nx = new Uint8Array(cols * rows);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const cc = (c + dx + cols) % cols, rr = (r + dy + rows) % rows; n += life[rr * cols + cc]; }
        const alive = life[r * cols + c]; nx[r * cols + c] = (alive && (n === 2 || n === 3)) || (!alive && n === 3) ? 1 : 0;
      }
      life = nx;
    }
    function rebuild() { dims(); initMatrix(); initLife(); t = 0; }
    function run(on) {
      if (on) { if (!playing) { rebuild(); playing = true; $('#fx-play').textContent = 'Pause'; $('#fx-play').setAttribute('aria-pressed', 'true'); frame(); } }
      else { playing = false; cancelAnimationFrame(raf); }
    }
    ['input', 'change'].forEach((ev) => Object.values(ui).forEach((e) => e.addEventListener(ev, () => {
      $('#fx-colsv').textContent = ui.cols.value; $('#fx-spdv').textContent = (+ui.spd.value).toFixed(1); $('#fx-glowv').textContent = (+ui.glow.value).toFixed(2);
      if (playing) { const was = playing; playing = false; cancelAnimationFrame(raf); rebuild(); playing = true; frame(); }
    })));
    $('#fx-play').addEventListener('click', () => { if (playing) run(false), $('#fx-play').textContent = 'Play', $('#fx-play').setAttribute('aria-pressed', 'false'); else run(true); });
    $('#fx-png').addEventListener('click', () => savePNG(cv, 'wr4ktz-fx.png'));
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(); const c = Math.floor((e.clientX - r.left) / r.width * cols), rr = Math.floor((e.clientY - r.top) / r.height * rows);
      if (ui.kind.value === 'life') { if (c >= 0 && rr >= 0 && c < cols && rr < rows) life[rr * cols + c] ^= 1; }
      else if (ui.kind.value === 'matrix') { for (let k = -2; k <= 2; k++) if (c + k >= 0 && c + k < cols) drops[c + k] = 0; }
    });
    return { run };
  })();
  function fxRun(on) { fx.run(on); }

  // start: effects paused until its tab is shown; nothing else to init
})();
