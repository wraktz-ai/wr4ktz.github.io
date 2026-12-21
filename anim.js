/* wr4ktz animated-ASCII engine.
 *
 * A piece registers itself:
 *   ASCII.register('slug', { cols, rows, loop, still, lineHeight, weight, bloom, frame(t, g) { ... } })
 * and draws each frame into the Grid `g`:
 *   g.set(x, y, glyph, r, g, b, z)   glyph = char or index (ASCII.gi(ch)); r,g,b 0-255; z: larger wins
 *   g.put(x, y, ch, cssColor, z)     convenience, slower
 * Rendering: WebGL2 glyph atlas + multi-level bloom; Canvas2D fallback. g.text() = current frame as plain text.
 */
(function (root) {
  'use strict';
  const hasDOM = typeof document !== 'undefined';
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MONO = '"JetBrains Mono","Cascadia Mono","SF Mono",Menlo,Consolas,"DejaVu Sans Mono","Liberation Mono",ui-monospace,monospace';

  /* ---------- glyphs ---------- */
  const GLYPHS = [' '];
  for (let c = 33; c < 127; c++) GLYPHS.push(String.fromCharCode(c));
  GLYPHS.push('\u00B7', '\u2591', '\u2592', '\u2593', '\u2588', '\u25CF', '\u2605', '\u2665', '\u2022', '\u2014', '\u2580', '\u2584');
  // half-width katakana (digital rain), box drawing (UIs), and a handful of symbols.
  // Appended only — existing indices never move. Max 255 glyphs (indices are bytes).
  const KANA = Array.from({ length: 0xFF9D - 0xFF66 + 1 }, (_, i) => String.fromCharCode(0xFF66 + i)).join('');
  GLYPHS.push(...KANA);
  GLYPHS.push(...'\u2500\u2502\u250C\u2510\u2514\u2518\u251C\u2524\u252C\u2534\u253C\u2550\u2551\u2554\u2557\u255A\u255D\u258C\u2590');
  GLYPHS.push(...'\u00B0\u00D7\u00F7\u00B1\u2248\u221E\u25CB\u25C6\u25C7\u25A0\u25A1\u25B2\u25BC\u25C4\u25BA\u2666\u2663\u2660\u263C\u2726\u2727\u2217\u00A4\u00A7\u00B6\u00B5\u03A9\u0394\u03C0\u03A3\u03BB\u03C6\u03B8');
  const GI = new Map(GLYPHS.map((c, i) => [c, i]));
  const gi = (c) => GI.get(c) ?? 31; // '?'
  const RAMP = " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$";
  const RAMP_I = Uint8Array.from([...RAMP].map(gi));
  const RL = RAMP_I.length - 1;
  /* density 0..1 -> glyph index along the classic 70-char ramp */
  const ramp = (v) => RAMP_I[v <= 0 ? 0 : v >= 1 ? RL : (v * RL + 0.5) | 0];
  const idx = (s) => Uint8Array.from([...s].map(gi));

  /* ---------- colors ---------- */
  const colorCache = new Map();
  let cctx = null;
  function parseColor(c) {
    let v = colorCache.get(c);
    if (v) return v;
    let s = c;
    if (!/^#/.test(s) && hasDOM) { cctx ||= document.createElement('canvas').getContext('2d'); cctx.fillStyle = '#000'; cctx.fillStyle = c; s = cctx.fillStyle; }
    if (/^#[0-9a-f]{6}$/i.test(s)) v = [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    else if (/^#[0-9a-f]{3}$/i.test(s)) v = [...s.slice(1)].map((h) => parseInt(h + h, 16));
    else { const m = s.match(/[\d.]+/g); v = m ? m.slice(0, 3).map(Number) : [255, 255, 255]; }
    colorCache.set(c, v);
    return v;
  }

  /* ---------- grid ---------- */
  class Grid {
    constructor(cols, rows) {
      this.cols = cols; this.rows = rows;
      const n = cols * rows;
      this.ch = new Uint8Array(n);
      this.rgb = new Uint8ClampedArray(n * 3);
      this.z = new Float32Array(n);
      this.clear();
    }
    clear() { this.ch.fill(0); this.z.fill(-Infinity); }
    set(x, y, c, r, g, b, z = 0) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return;
      const i = y * this.cols + x;
      if (z < this.z[i]) return;
      this.z[i] = z;
      this.ch[i] = typeof c === 'number' ? c : gi(c);
      const k = i * 3; this.rgb[k] = r; this.rgb[k + 1] = g; this.rgb[k + 2] = b;
    }
    /* unconditional write by flat index (no z test) */
    setI(i, c, r, g, b) { this.ch[i] = c; const k = i * 3; this.rgb[k] = r; this.rgb[k + 1] = g; this.rgb[k + 2] = b; }
    put(x, y, ch, color, z = 0) { const [r, g, b] = parseColor(color); this.set(x, y, ch, r, g, b, z); }
    text() {
      const out = [];
      for (let y = 0; y < this.rows; y++) {
        let s = '';
        for (let x = 0; x < this.cols; x++) s += GLYPHS[this.ch[y * this.cols + x]];
        out.push(s.replace(/\s+$/, ''));
      }
      return out.join('\n').replace(/^\n+|\s+$/g, '');
    }
  }

  /* ---------- glyph atlas (shared) ---------- */
  const atlases = new Map();
  function atlas(weight = 'bold') {
    if (atlases.has(weight)) return atlases.get(weight);
    const F = 112, pad = 12;
    const c = document.createElement('canvas'), x = c.getContext('2d');
    x.font = `${weight} ${F}px ${MONO}`;
    const cw = Math.ceil(x.measureText('M').width);
    const gh = Math.ceil(F * 1.16);
    const sw = cw + pad * 2, sh = gh + pad * 2, cols = 16, rows = Math.ceil(GLYPHS.length / cols);
    c.width = sw * cols; c.height = sh * rows;
    x.font = `${weight} ${F}px ${MONO}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    GLYPHS.forEach((g, i) => {
      if (i === 0) return;
      const sx = (i % cols) * sw, sy = ((i / cols) | 0) * sh;
      if (g === '\u2588') { x.fillRect(sx + pad, sy + pad, cw, gh); return; }
      const px = sx + pad + cw / 2, py = sy + pad + gh / 2 + F * 0.04;
      const w = x.measureText(g).width;
      if (w > cw * 1.02) {                       // fallback-font glyph wider than a cell: squeeze it to fit
        x.save(); x.translate(px, py); x.scale(cw / w, 1); x.fillText(g, 0, 0); x.restore();
      } else x.fillText(g, px, py);
    });
    const a = { canvas: c, cols, rows, pad: [pad / sw, pad / sh], inner: [cw / sw, gh / sh], aspect: cw / gh, weight };
    atlases.set(weight, a);
    return a;
  }

  /* ---------- WebGL2 renderer with bloom ---------- */
  const VS = `#version 300 es
  in vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
  const FS_SCENE = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uData; uniform sampler2D uAtlas;
  uniform vec2 uGrid, uAG, uPad, uInner; uniform float uLine;
  void main(){
    vec2 q = vec2(uv.x, 1.0 - uv.y) * uGrid;
    vec2 cell = floor(q); vec2 f = fract(q);
    vec4 d = texelFetch(uData, ivec2(cell), 0);
    float g = floor(d.a * 255.0 + 0.5);
    float fy = (f.y - 0.5) * uLine + 0.5;
    if (g < 0.5 || fy < 0.0 || fy > 1.0) { o = vec4(0.0); return; }
    vec2 slot = vec2(mod(g, uAG.x), floor(g / uAG.x));
    vec2 a = (slot + uPad + vec2(f.x, fy) * uInner) / uAG;
    vec2 dx = vec2(dFdx(q.x) * uInner.x / uAG.x, 0.0);
    vec2 dy = vec2(0.0, dFdy(q.y) * uLine * uInner.y / uAG.y);
    float al = textureGrad(uAtlas, a, dx, dy).a;
    o = vec4(d.rgb * al, al);
  }`;
  const FS_DOWN = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uTex; uniform vec2 uTexel; uniform float uKnee;
  void main(){
    vec3 c = texture(uTex, uv + uTexel * vec2(-1.0, -1.0)).rgb + texture(uTex, uv + uTexel * vec2(1.0, -1.0)).rgb
           + texture(uTex, uv + uTexel * vec2(-1.0, 1.0)).rgb + texture(uTex, uv + uTexel * vec2(1.0, 1.0)).rgb;
    c *= 0.25;
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(uKnee, uKnee + 0.35, l);
    o = vec4(c, 1.0);
  }`;
  const FS_BLUR = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uTex; uniform vec2 uDir;
  void main(){
    vec3 c = texture(uTex, uv).rgb * 0.2270270270;
    c += (texture(uTex, uv + uDir * 1.3846153846).rgb + texture(uTex, uv - uDir * 1.3846153846).rgb) * 0.3162162162;
    c += (texture(uTex, uv + uDir * 3.2307692308).rgb + texture(uTex, uv - uDir * 3.2307692308).rgb) * 0.0702702703;
    o = vec4(c, 1.0);
  }`;
  const FS_COMP = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uScene, uB0, uB1, uB2, uB3; uniform vec4 uW; uniform float uStr, uExp;
  void main(){
    vec3 s = texture(uScene, uv).rgb;
    vec3 b = texture(uB0, uv).rgb * uW.x + texture(uB1, uv).rgb * uW.y + texture(uB2, uv).rgb * uW.z + texture(uB3, uv).rgb * uW.w;
    vec3 c = s * uExp + b * uStr;
    c = vec3(1.0) - exp(-c * 1.6) * (1.0 - 0.0);   // soft shoulder, hot cores go white
    c = mix(s * uExp + b * uStr, c, 0.55);
    c = clamp(c * 1.14, 0.0, 1.0);   // gentle global brightness lift
    o = vec4(c, max(c.r, max(c.g, c.b)));
  }`;

  class GLRenderer {
    static create(canvas, def) {
      try {
        const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: false });
        if (!gl) return null;
        return new GLRenderer(gl, canvas, def);
      } catch (e) { console.warn(e); return null; }
    }
    constructor(gl, canvas, def) {
      this.gl = gl; this.c = canvas; this.def = def;
      this.at = atlas(def.weight || 'bold');
      this.aspect = this.at.aspect;
      const mk = (fs) => {
        const p = gl.createProgram();
        for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
          const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
          gl.attachShader(p, s);
        }
        gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
        return { p, u };
      };
      this.pScene = mk(FS_SCENE); this.pDown = mk(FS_DOWN); this.pBlur = mk(FS_BLUR); this.pComp = mk(FS_COMP);
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      // atlas
      this.tAtlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tAtlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.at.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      // grid data
      this.cols = def.cols; this.rows = def.rows;
      this.data = new Uint8Array(this.cols * this.rows * 4);
      this.tData = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tData);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      this.targets = null;
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    }
    target(w, h) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      return { t, f, w, h };
    }
    resize(w, h) {
      const gl = this.gl;
      if (this.targets) for (const x of this.targets.all) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }
      const scene = this.target(w, h), levels = [];
      let lw = w, lh = h;
      for (let i = 0; i < 4; i++) {
        lw = Math.max(1, lw >> 1); lh = Math.max(1, lh >> 1);
        levels.push([this.target(lw, lh), this.target(lw, lh)]);
      }
      this.targets = { scene, levels, all: [scene, ...levels.flat()] };
    }
    render(grid) {
      if (this.lost || !this.targets) return;
      const gl = this.gl, d = this.data, { ch, rgb } = grid, n = this.cols * this.rows;
      for (let i = 0, k = 0, j = 0; i < n; i++, k += 4, j += 3) { d[k] = rgb[j]; d[k + 1] = rgb[j + 1]; d[k + 2] = rgb[j + 2]; d[k + 3] = ch[i]; }
      gl.bindTexture(gl.TEXTURE_2D, this.tData);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.cols, this.rows, gl.RGBA, gl.UNSIGNED_BYTE, d);
      const { scene, levels } = this.targets, at = this.at, bl = this.def.bloom || {};
      const draw = (prog, fb, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.useProgram(prog.p); };
      const tex = (unit, t, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); };
      // 1. glyphs
      const P = this.pScene;
      draw(P, scene.f, scene.w, scene.h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      tex(0, this.tData, P.u.uData); tex(1, this.tAtlas, P.u.uAtlas);
      gl.uniform2f(P.u.uGrid, this.cols, this.rows); gl.uniform2f(P.u.uAG, at.cols, at.rows);
      gl.uniform2f(P.u.uPad, at.pad[0], at.pad[1]); gl.uniform2f(P.u.uInner, at.inner[0], at.inner[1]);
      gl.uniform1f(P.u.uLine, this.def.lineHeight || 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // 2. bloom pyramid
      let src = scene;
      levels.forEach(([a, b], i) => {
        const D = this.pDown; draw(D, a.f, a.w, a.h);
        tex(0, src.t, D.u.uTex); gl.uniform2f(D.u.uTexel, 0.5 / src.w, 0.5 / src.h);
        gl.uniform1f(D.u.uKnee, i === 0 ? (bl.knee ?? 0) : -1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const B = this.pBlur, sp = bl.spread ?? 1;
        draw(B, b.f, b.w, b.h); tex(0, a.t, B.u.uTex); gl.uniform2f(B.u.uDir, sp / a.w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
        draw(B, a.f, a.w, a.h); tex(0, b.t, B.u.uTex); gl.uniform2f(B.u.uDir, 0, sp / a.h); gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = a;
      });
      // 3. composite
      const C = this.pComp;
      draw(C, null, this.c.width, this.c.height);
      tex(0, scene.t, C.u.uScene);
      levels.forEach(([a], i) => tex(1 + i, a.t, C.u['uB' + i]));
      const w = bl.weights || [0.9, 0.8, 0.7, 0.6];
      gl.uniform4f(C.u.uW, w[0], w[1], w[2], w[3]);
      gl.uniform1f(C.u.uStr, (bl.strength ?? 1.0) * 0.78 * (root.ASCII?._bloomMul ?? 1));  // glow, globally scalable (dialed back for crisper glyphs)
      gl.uniform1f(C.u.uExp, bl.exposure ?? 1.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /* ---------- Canvas2D fallback ---------- */
  class C2DRenderer {
    constructor(canvas, def) {
      this.c = canvas; this.def = def; this.ctx = canvas.getContext('2d');
      this.off = document.createElement('canvas'); this.o = this.off.getContext('2d');
      this.o.font = `${def.weight || 'bold'} 100px ${MONO}`;
      this.aspect = (this.o.measureText('M').width / 100) / 1.16;
    }
    resize(w, h) { this.off.width = w; this.off.height = h; }
    render(grid) {
      const o = this.o, { cols, rows, ch, rgb } = grid, W = this.off.width, H = this.off.height;
      const cw = W / cols, lh = H / rows, fs = lh / (this.def.lineHeight || 1) / 1.16;
      o.clearRect(0, 0, W, H); o.font = `${this.def.weight || 'bold'} ${fs}px ${MONO}`; o.textAlign = 'center'; o.textBaseline = 'middle';
      for (let y = 0, i = 0; y < rows; y++) for (let x = 0; x < cols; x++, i++) {
        if (!ch[i]) continue;
        o.fillStyle = `rgb(${Math.min(255, rgb[i * 3] * 1.14 | 0)},${Math.min(255, rgb[i * 3 + 1] * 1.14 | 0)},${Math.min(255, rgb[i * 3 + 2] * 1.14 | 0)})`;   // gentle global brightness lift
        o.fillText(GLYPHS[ch[i]], (x + 0.5) * cw, (y + 0.5) * lh);
      }
      const c = this.ctx; c.clearRect(0, 0, W, H);
      if ('filter' in c) {
        c.globalCompositeOperation = 'lighter';
        c.filter = `blur(${Math.max(2, fs * 0.6)}px)`; c.globalAlpha = 0.9; c.drawImage(this.off, 0, 0);
        c.filter = `blur(${Math.max(6, fs * 2.2)}px)`; c.globalAlpha = 0.8; c.drawImage(this.off, 0, 0);
        c.filter = 'none'; c.globalAlpha = 1;
      }
      c.drawImage(this.off, 0, 0); c.globalCompositeOperation = 'source-over';
    }
  }

  /* ---------- player ---------- */
  /* ---------- input ----------
     Every frame gets (t, grid, input, state):
       input.x/.y   pointer in grid cells (fractional); input.nx/.ny in 0..1
       input.over   pointer is over the canvas;  input.down  button/finger held
       input.dx/.dy drag movement (cells) since the last frame
       input.taps   [{x, y}] taps since the last frame
       input.idle   seconds since the pointer last moved;  input.dt  seconds since the last frame
     state is a per-player object for simulations (a card and the viewer never share it). */
  const newInput = () => ({ x: -1, y: -1, nx: 0.5, ny: 0.5, over: false, down: false, dx: 0, dy: 0, taps: [], idle: 1e9, dt: 1 / 30, lastMove: -1e12 });

  class Player {
    constructor(canvas, def, { fps = 60, maxPixels = 8.3e6, interact = 'full' } = {}) {
      this.c = canvas; this.def = def; this.fps = fps; this.maxPixels = maxPixels;
      this.grid = new Grid(def.cols, def.rows);
      this.r = GLRenderer.create(canvas, def) || new C2DRenderer(canvas, def);
      this.t0 = performance.now(); this.running = false; this.last = 0; this.lastDraw = 0;
      this.input = newInput(); this.state = {};
      this.loop = this.loop.bind(this);
      if (interact) this.bind(interact);
    }
    bind(mode) {
      const c = this.c, I = this.input, { cols, rows } = this.def;
      const pos = (e) => {
        const r = c.getBoundingClientRect();
        I.x = ((e.clientX - r.left) / r.width) * cols; I.y = ((e.clientY - r.top) / r.height) * rows;
        I.nx = I.x / cols; I.ny = I.y / rows;
      };
      const on = (type, fn) => { c.addEventListener(type, fn); (this.off ||= []).push(() => c.removeEventListener(type, fn)); };
      on('pointermove', (e) => {
        if (mode === 'hover' && e.pointerType !== 'mouse') return;
        const px = I.x, py = I.y; pos(e);
        if (I.down && px >= 0) { I.dx += I.x - px; I.dy += I.y - py; }
        I.over = true; I.lastMove = performance.now();
        if (!this.running) this.draw();
      });
      on('pointerleave', () => { I.over = false; if (mode === 'hover') I.down = false; });
      if (mode !== 'full') return;
      on('pointerdown', (e) => {
        pos(e); I.down = true; I.over = true; I.lastMove = performance.now();
        this.downAt = { x: I.x, y: I.y, t: performance.now() };
        try { c.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      });
      on('pointerup', (e) => {
        pos(e); I.down = false;
        const d = this.downAt; this.downAt = null;
        if (d && Math.hypot(I.x - d.x, (I.y - d.y) * 2) < 3 && performance.now() - d.t < 450) I.taps.push({ x: I.x, y: I.y });
        if (e.pointerType !== 'mouse') I.over = false;
      });
      on('pointercancel', () => { I.down = false; this.downAt = null; });
    }
    resize(maxW, maxH) {
      const { cols, rows } = this.def, lh = this.def.lineHeight || 1, a = this.r.aspect;
      const cellW = Math.max(0.5, Math.min(maxW / cols, (maxH * a) / (rows * lh)));
      const w = cols * cellW, h = (rows * lh * cellW) / a;
      this.c.style.width = `${w}px`; this.c.style.height = `${h}px`;
      // render toward a 4K-class backing store: fill the pixel budget (up to 4x), never below the display
      const budget = Math.sqrt(this.maxPixels / (w * h));
      let dpr = Math.min(4, budget);
      dpr = Math.max(dpr, Math.min(4, devicePixelRatio || 1));
      dpr = Math.min(dpr, budget, 4);
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      if (W !== this.c.width || H !== this.c.height || !this.sized) {
        this.c.width = W; this.c.height = H; this.r.resize(W, H); this.sized = true;
      }
      this.draw();
    }
    get t() {
      const t = reduced ? (this.def.still ?? 0) : (performance.now() - this.t0) / 1000 * 0.72;  // calmer pace
      return this.def.loop ? t % this.def.loop : t;
    }
    restart() { this.t0 = performance.now(); this.state = {}; this.draw(); }
    start() { if (reduced) { this.draw(); return; } if (this.running) return; this.running = true; requestAnimationFrame(this.loop); }
    stop() { this.running = false; }
    dispose() {
      this.stop(); (this.off || []).forEach((f) => f());
      const gl = this.r.gl; if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    }
    loop(now) {
      if (!this.running) return;
      if (now - this.last >= 1000 / this.fps - 3) { this.last = now; this.draw(); }
      requestAnimationFrame(this.loop);
    }
    draw() {
      if (!this.sized) return;
      const now = performance.now(), I = this.input;
      I.dt = (this.lastDraw ? Math.min(0.1, Math.max(0.001, (now - this.lastDraw) / 1000)) : 1 / 30) * 0.72;  // calmer pace
      this.lastDraw = now;
      I.idle = (now - I.lastMove) / 1000;
      this.grid.clear();
      this.def.frame(this.t, this.grid, I, this.state);
      I.taps.length = 0; I.dx = 0; I.dy = 0;
      this.r.render(this.grid);
    }
  }

  /* text still of a piece; simulations are stepped up to t so they look settled */
  function snapshot(def, t = def.still ?? 0) {
    const g = new Grid(def.cols, def.rows), I = newInput(), S = {};
    if (def.sim) {
      I.dt = 1 / 30;
      for (let k = 0, n = Math.round(t * 30); k < n; k++) { g.clear(); def.frame(k / 30, g, I, S); }
    }
    g.clear(); def.frame(t, g, I, S);
    return g.text();
  }

  /* ---------- registry ---------- */
  const defs = {}, pending = {};
  function register(slug, def) { defs[slug] = def; }
  function load(slug, src) {
    if (defs[slug]) return Promise.resolve(defs[slug]);
    return pending[slug] ||= new Promise((ok, fail) => {
      const s = document.createElement('script');
      const safe = globalThis.wrSafe;   // page guard: checks the URL and wraps it for Trusted Types
      if (safe && !safe.slug(slug)) { fail(new Error(`bad piece slug "${String(slug).slice(0, 64)}"`)); return; }
      try { s.src = safe ? safe.scriptURL(src) : src; } catch (e) { fail(e); return; }
      s.async = true;
      s.onload = () => defs[slug] ? ok(defs[slug]) : fail(new Error(`${src} did not register "${slug}"`));
      s.onerror = () => fail(new Error(`failed to load ${src}`));
      document.head.appendChild(s);
    });
  }

  /* ---------- helpers for pieces ---------- */
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (n) => { n |= 0; n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); return (n ^ (n >>> 16)) >>> 0; };
  const hash2 = (x, y) => hash(Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263));
  const h01 = (x, y) => hash2(x, y) / 4294967296;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const ease = (p) => 1 - Math.pow(1 - clamp(p), 3);
  const easeInOut = (p) => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  /* smooth value noise + fbm */
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = h01(xi, yi), b = h01(xi + 1, yi), c = h01(xi, yi + 1), d = h01(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct = 4) {
    let s = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; }
    return s / n;
  }
  const b64 = (s) => {
    if (typeof atob === 'function') { const bin = atob(s); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
    return Uint8Array.from(Buffer.from(s, 'base64'));
  };

  /* ---------- video pieces: lazy-loaded palette-indexed ASCII frames ----------
     src is a .bin: u8 ver, u8 fps, u16 cols, u16 rows, u16 nframes, u16 palSize,
     then palSize*3 palette bytes, then nframes*cols*rows index bytes. Glyph per cell
     comes from the palette entry's luminance; colour is the palette RGB.

     Clip data is shared per src: every Player showing a clip (gallery card, viewer,
     Replay) uses ONE download and ONE buffer. Frames stream in and play as they arrive,
     a failed download retries with backoff instead of sticking on the loading screen,
     and clips that haven't been drawn for a few seconds are evicted when the cache is
     over its memory budget (kept tight on touch devices). */
  const VCACHE = new Map();
  const vNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const VBUDGET = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 160 : 640) * 1048576;
  const vCat = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  function vEvict(keep) {
    let total = 0; for (const e of VCACHE.values()) total += e.bytes;
    if (total <= VBUDGET) return;
    const now = vNow();
    const idle = [...VCACHE.values()].filter((e) => e !== keep && now - e.used > 4000).sort((a, b) => a.used - b.used);
    for (const e of idle) { if (total <= VBUDGET) break; total -= e.bytes; VCACHE.delete(e.src); if (e.ctl) e.ctl.abort(); }
  }
  function vClip(src) {
    let e = VCACHE.get(src);
    if (!e) {
      e = { src, C: 0, R: 0, NF: 0, pal: null, lut: null, idx: null, loaded: 0, prog: 0, done: false, bytes: 0, used: 0, tries: 0, busy: false, retryAt: 0, ctl: null };
      VCACHE.set(src, e);
    }
    e.used = vNow();
    if (!e.done && !e.busy && e.used >= e.retryAt) vFetch(e);
    return e;
  }
  // append one streamed chunk: parse header + palette once, then copy frame bytes in place
  function vTake(e, st, chunk) {
    if (st.head !== true) {
      const h = st.head ? vCat(st.head, chunk) : chunk;
      if (h.length < 10) { st.head = h; return; }
      const dv = new DataView(h.buffer, h.byteOffset, h.byteLength);
      const C = dv.getUint16(2, true), R = dv.getUint16(4, true), NF = dv.getUint16(6, true), PS = dv.getUint16(8, true);
      const H = 10 + PS * 3;
      if (h.length < H) { st.head = h; return; }
      if (!e.idx || e.C !== C || e.R !== R || e.idx.length !== NF * C * R) {   // a retry reuses the same buffer
        e.C = C; e.R = R; e.NF = NF; e.pal = h.slice(10, H); e.lut = new Uint8Array(PS);
        for (let k = 0; k < PS; k++) { const L = (0.299 * e.pal[k * 3] + 0.587 * e.pal[k * 3 + 1] + 0.114 * e.pal[k * 3 + 2]) / 255; e.lut[k] = ramp(Math.pow(L, 0.82)); }
        e.idx = new Uint8Array(NF * C * R); e.bytes = e.idx.length; e.loaded = 0; e.prog = 0;
        vEvict(e);
      }
      st.head = true; chunk = h.subarray(H);
    }
    const n = Math.min(chunk.length, e.idx.length - st.w);
    if (n > 0) { e.idx.set(n === chunk.length ? chunk : chunk.subarray(0, n), st.w); st.w += n; }
    const F = e.C * e.R, lf = F ? Math.floor(st.w / F) : 0;
    if (e.idx.length) e.prog = Math.max(e.prog, st.w / e.idx.length);
    if (lf > e.loaded) e.loaded = lf;     // a retry rewrites identical bytes, so frames already shown stay valid
  }
  async function vFetch(e) {
    if (typeof fetch !== 'function') { e.done = true; return; }
    e.busy = true; e.tries++;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null; e.ctl = ctl;
    const st = { head: null, w: 0 };
    try {
      const r = await fetch(e.src, ctl ? { signal: ctl.signal } : undefined);
      if (!r.ok) throw new Error(`${r.status} ${e.src}`);
      const rd = r.body && r.body.getReader ? r.body.getReader() : null;
      if (rd) for (;;) { const { done, value } = await rd.read(); if (done) break; vTake(e, st, value); }
      else vTake(e, st, new Uint8Array(await r.arrayBuffer()));
      if (!e.idx) throw new Error(`no frames in ${e.src}`);
      if (e.loaded < e.NF) e.NF = Math.max(1, e.loaded);     // short file: play what's there
      e.done = true; e.prog = 1;
    } catch (err) {
      if (VCACHE.get(e.src) !== e) return;                   // evicted while loading
      e.retryAt = vNow() + Math.min(30000, 1500 * 2 ** Math.min(5, e.tries - 1));
    } finally { e.busy = false; e.ctl = null; }
  }
  // thin progress rule along the bottom row while a clip is still arriving
  function vBar(g, cols, rows, p) {
    if (!(p > 0)) return;
    const n = Math.round(cols * Math.min(1, p)), y = rows - 1;
    for (let x = 0; x < cols; x++) {
      if (x < n) g.set(x, y, ramp(0.5), 134, 207, 174, 3); else g.set(x, y, ramp(0.14), 34, 48, 44, 3);
    }
  }
  function videoDef(o) {
    // touch phones get the lighter rendition when a piece ships one (same clip + timing)
    const phone = !!o.mobile && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
      && typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600;
    const v = phone ? Object.assign({}, o, o.mobile) : o;
    const { cols, rows, fps, nframes, src } = v;
    const loopT = (nframes / Math.max(1, fps)) * 0.72;
    function frame(t, g, I = newInput()) {
      const V = vClip(src);
      if (!V.loaded) {
        for (let x = 0; x < cols; x++) { const yy = ((t * 10) % rows) | 0; g.set(x, yy, ramp(0.3), 50, 110, 150, 1); }
        for (let y = 0; y < rows; y += 2) for (let x = 0; x < cols; x += 3) g.set(x, y, ramp(0.16), 30, 50, 66, 0);
        vBar(g, cols, rows, V.prog);
        return;
      }
      const W = V.C, H = V.R, NF = V.NF, pal = V.pal, idx = V.idx, lut = V.lut;
      let fi = Math.floor((((t % loopT) + loopT) % loopT) / loopT * NF);
      if (I.down && I.over) fi = Math.min(NF - 1, Math.max(0, Math.floor(I.nx * NF)));
      if (fi < 0) fi = 0; else if (fi >= NF) fi = NF - 1;
      const buffering = fi >= V.loaded;
      if (buffering) fi = V.loaded - 1;                        // hold the newest frame until more arrives
      const base = fi * W * H;
      for (let y = 0; y < H; y++) { const row = base + y * W; for (let x = 0; x < W; x++) { const id = idx[row + x]; const gl = lut[id]; if (gl === 0) continue; const k = id * 3; g.set(x, y, gl, pal[k], pal[k + 1], pal[k + 2], 0); } }
      if (buffering && !V.done) vBar(g, cols, rows, V.prog);
    }
    return {
      cols, rows, loop: loopT, still: o.still != null ? o.still : loopT * 0.3, frame, weight: o.weight || 'bold', wide: o.wide, src,
      hint: o.hint || 'drag to scrub the clip',
      bloom: o.bloom || { strength: 0.85, knee: 0.5, weights: [0.5, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.0 },
    };
  }

  root.ASCII = {
    register, load, defs, Grid, Player, snapshot, newInput, GLYPHS, KANA, gi, idx, ramp, RAMP, videoDef,
    // read-only view of the shared clip cache (handy in the console when a clip won't load)
    videoStats: () => [...VCACHE.values()].map((e) => ({ src: e.src, frames: `${e.loaded}/${e.NF}`, done: e.done, tries: e.tries, MB: +(e.bytes / 1048576).toFixed(1) })),
    // buffer state for one clip, or null if not yet seen — lets callers slave to the frame actually on screen
    clipInfo: (src) => { const e = VCACHE.get(src); return e && e.NF ? { loaded: e.loaded | 0, NF: e.NF | 0, done: !!e.done } : null; },
    util: { rng, hash, hash2, h01, clamp, mix, smooth, ease, easeInOut, noise, fbm, b64 },
  };
  if (typeof module !== 'undefined') module.exports = root.ASCII;
})(typeof window !== 'undefined' ? window : globalThis);
