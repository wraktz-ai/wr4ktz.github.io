/* wr4ktz FX — the micro-interaction layer.
   Calm by default, compositor-friendly, and every effect collapses to an instant change under
   prefers-reduced-motion. Exposes window.FX for app.js. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';          // gentle overshoot
  const MONO = '"JetBrains Mono","Cascadia Mono","SF Mono",ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace';
  const can = (el) => !reduced && !!el && typeof el.animate === 'function';
  // modal dialogs live in the top layer: anything that must float above one has to be inside it
  const layer = () => document.querySelector('dialog[open]') || document.body;

  /* 2 · Number pop-in — digits rise in one after another; on updates only the changed digits move */
  function popNumber(el, value, { stagger = 55, delay = 0 } = {}) {
    if (!el) return;
    const str = typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
    const prev = el._num;
    if (prev === str) return;
    el._num = str;
    el.setAttribute('aria-label', str);
    if (!can(el)) { el.textContent = str; return; }
    const off = prev == null ? 0 : str.length - prev.length;   // right-align old vs new
    const wrap = document.createElement('span');
    wrap.className = 'num'; wrap.setAttribute('aria-hidden', 'true');
    let k = 0;
    [...str].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = /\d/.test(ch) ? 'dg' : 'dg sep';
      s.textContent = ch;
      wrap.appendChild(s);
      if (prev != null && prev[i - off] === ch) return;
      s.animate([{ opacity: 0, transform: 'translateY(.6em) scale(.9)', filter: 'blur(5px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 640, delay: delay + k++ * stagger, easing: SPRING, fill: 'backwards' });
    });
    el.replaceChildren(wrap);
  }

  /* 3 · Text state swap — the old label blurs away, the new one blurs in, the box eases to its new width */
  function swapText(el, text) {
    if (!el) return;
    text = String(text);
    if (el._swap === text || (el._swap == null && el.textContent === text)) return;
    el._swap = text;
    if (!can(el) || !el.isConnected || el.offsetParent === null) { el.textContent = text; return; }
    const w0 = el.getBoundingClientRect().width;
    const out = el.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(5px)', transform: 'translateY(-35%)' }],
      { duration: 130, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => {
      if (el._swap !== text) { out.cancel(); return; }       // superseded by a newer swap
      el.textContent = text;
      const w1 = el.getBoundingClientRect().width;
      out.cancel();
      el.animate([{ opacity: 0, filter: 'blur(5px)', transform: 'translateY(35%)', width: `${w0}px` },
                  { opacity: 1, filter: 'blur(0)', transform: 'none', width: `${w1}px` }], { duration: 320, easing: EASE });
    };
  }

  /* 6 · Icon swap — a heavy blur carries one glyph into the next */
  function swapIcon(target, id) {
    if (!target) return;
    const svg = target.tagName?.toLowerCase() === 'svg' ? target : target.querySelector('svg.ic') || target.querySelector('svg');
    const use = svg?.querySelector('use');
    if (!use) return;
    const href = `#i-${id}`;
    if ((svg._icon ?? use.getAttribute('href')) === href) return;
    svg._icon = href;
    if (!can(svg)) { use.setAttribute('href', href); return; }
    const out = svg.animate([{ opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }, { opacity: 0, filter: 'blur(7px)', transform: 'scale(.5)' }],
      { duration: 150, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = () => {
      if (svg._icon !== href) { out.cancel(); return; }
      use.setAttribute('href', href); out.cancel();
      svg.animate([{ opacity: 0, filter: 'blur(7px)', transform: 'scale(.5)' }, { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' }],
        { duration: 360, easing: SPRING });
    };
  }

  /* 7 + 17 · Toast — a self-drawing success check; arrives on a spring, leaves faster than it came */
  const TOAST_ICONS = {
    check: '<span class="t-ic ok"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.4 12.6l3.1 3.1 6.2-6.6"/></svg></span>',
    heart: '<span class="t-ic love"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-heart"/></svg></span>',
    info: '<span class="t-ic info"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5v.01"/></svg></span>',
    error: '<span class="t-ic bad"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/></svg></span>',
  };
  function toastHost() {
    let host = document.getElementById('toasts');
    if (!host) { host = document.createElement('div'); host.id = 'toasts'; host.className = 'toasts'; host.setAttribute('aria-live', 'polite'); }
    const want = layer();
    if (host.parentNode !== want) want.appendChild(host);
    return host;
  }
  function leaveToast(t) {
    if (!t || t.classList.contains('leaving')) return;
    t.classList.add('leaving'); clearTimeout(t._timer);
    if (!can(t)) { t.remove(); return; }
    t.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(10px) scale(.96)', filter: 'blur(3px)' }],
      { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }).onfinish = () => t.remove();
  }
  function toast(text, { icon = 'check', ms = 2200 } = {}) {
    const host = toastHost();
    host.querySelectorAll('.toast:not(.leaving)').forEach(leaveToast);
    const t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status');
    const tHTML = `${TOAST_ICONS[icon] || ''}<span class="t-txt"></span>`;
    window.wrSafe ? window.wrSafe.html(t, tHTML) : (t.innerHTML = tHTML);
    t.querySelector('.t-txt').textContent = text;
    host.appendChild(t);
    if (can(t)) t.animate([{ opacity: 0, transform: 'translateY(18px) scale(.94)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration: 520, easing: 'cubic-bezier(.2,1.3,.35,1)' });
    t._timer = setTimeout(() => leaveToast(t), ms);
    t.addEventListener('click', () => leaveToast(t));
    return t;
  }

  /* 4 · Confetti — glyph confetti bursts off a button, then falls back and lands on it */
  const CONF_COLORS = ['#e9f0ff', '#b7cbee', '#8aa6dd', '#9ad3ff', '#ffffff', '#c7d6f5'];
  const CONF_GLYPHS = ['*', '+', '✦', '◆', '•', '#', '@', '%', '&', '~'];
  function confetti(btn, { count = 54 } = {}) {
    if (reduced || !btn || !btn.isConnected) return;
    const r = btn.getBoundingClientRect();
    if (!r.width) return;
    const W = Math.round(Math.max(420, r.width + 300)), UP = 300, DOWN = 140, H = UP + r.height + DOWN;
    const left = r.left + r.width / 2 - W / 2, top = r.top - UP;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const cv = document.createElement('canvas');
    cv.className = 'fx-canvas'; cv.setAttribute('aria-hidden', 'true');
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = `left:${left}px;top:${top}px;width:${W}px;height:${H}px`;
    layer().appendChild(cv);
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    const bx0 = W / 2 - r.width / 2 + 6, bx1 = W / 2 + r.width / 2 - 6, by = UP;   // the button's top edge, canvas space
    const P = [];
    for (let i = 0; i < count; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
      const sp = 380 + Math.random() * 360;
      P.push({
        x: W / 2 + (Math.random() - 0.5) * r.width * 0.6, y: by + r.height * 0.3,
        vx: Math.cos(a) * sp * 0.75, vy: Math.sin(a) * sp, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14,
        glyph: Math.random() < 0.55 ? CONF_GLYPHS[(Math.random() * CONF_GLYPHS.length) | 0] : null,
        w: 4 + Math.random() * 4, h: 2 + Math.random() * 2.5, size: 10 + Math.random() * 6,
        c: CONF_COLORS[(Math.random() * CONF_COLORS.length) | 0], landed: 0, life: 0, alpha: 1,
      });
    }
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      x.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of P) {
        p.life += dt;
        if (p.landed) {
          p.landed += dt;
          if (p.landed > 0.55) p.alpha = Math.max(0, 1 - (p.landed - 0.55) / 0.4);
        } else {
          p.vy += 1500 * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 0.35 * dt;
          const py = p.y; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
          if (p.vy > 0 && py <= by && p.y >= by && p.x > bx0 && p.x < bx1) {   // touched down on the button
            p.y = by - (p.glyph ? p.size * 0.32 : p.h / 2); p.landed = 0.0001; p.vr = 0;
            p.rot = p.glyph ? (Math.random() - 0.5) * 0.5 : (Math.random() < 0.5 ? 0 : Math.PI);
          }
          if (p.y > H - 10) p.alpha = Math.max(0, p.alpha - dt * 5);
          if (p.life > 1.8) p.alpha = Math.max(0, p.alpha - dt * 3);
        }
        if (p.alpha <= 0) continue;
        alive++;
        x.save(); x.globalAlpha = p.alpha; x.translate(p.x, p.y); x.rotate(p.rot); x.fillStyle = p.c;
        if (p.glyph) { x.font = `700 ${p.size}px ${MONO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p.glyph, 0, 0); }
        else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        x.restore();
      }
      if (alive) requestAnimationFrame(step); else cv.remove();
    };
    requestAnimationFrame(step);
  }

  /* 18 · Like — the heart squashes, pops, and throws a ring of scattered particles */
  const LIKE_COLORS = ['#ff6b8b', '#ffb36b', '#e3c583', '#ff8fa8', '#d892a0'];
  function likeBurst(btn) {
    if (!btn) return;
    const svg = btn.querySelector('svg');
    if (can(svg)) svg.animate([{ transform: 'scale(1)' }, { transform: 'scale(.72)', offset: 0.25 }, { transform: 'scale(1.24)', offset: 0.6 }, { transform: 'scale(1)' }],
      { duration: 560, easing: 'ease-out' });
    if (reduced) return;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'lk-p';
      const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.45, d = 15 + Math.random() * 15, s = 2.5 + Math.random() * 3.5;
      p.style.cssText = `width:${s}px;height:${s}px;background:${LIKE_COLORS[i % LIKE_COLORS.length]}`;
      btn.appendChild(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
                 { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * d).toFixed(1)}px)) scale(.2)`, opacity: 0 }],
        { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.12,.75,.3,1)' }).onfinish = () => p.remove();
    }
  }

  /* 10 · Error shake — each swing a little smaller than the last */
  function shake(el) {
    if (!can(el)) return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-6px)' },
                { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 480, easing: 'ease-out' });
  }

  /* 11 · Input clear — the words lift off one after another, blurring, each casting a soft shadow */
  function dissolveInput(input, done) {
    const text = input.value;
    const finish = () => { input.classList.remove('clearing'); done?.(); };
    if (!text.trim() || !can(input)) { input.value = ''; finish(); return; }
    const cs = getComputedStyle(input), host = input.parentElement;
    const ov = document.createElement('span');
    ov.className = 'dissolve'; ov.setAttribute('aria-hidden', 'true');
    Object.assign(ov.style, {
      left: `${input.offsetLeft + parseFloat(cs.paddingLeft)}px`, top: `${input.offsetTop}px`, height: `${input.offsetHeight}px`,
      width: `${input.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)}px`,
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontStyle: cs.fontStyle, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing,
    });
    const inner = document.createElement('span');
    inner.style.transform = `translateX(${-input.scrollLeft}px)`;
    const words = [];
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { inner.appendChild(document.createTextNode(part)); return; }
      const w = document.createElement('span'); w.className = 'dw'; w.textContent = part; inner.appendChild(w); words.push(w);
    });
    ov.appendChild(inner); host.appendChild(ov);
    input.classList.add('clearing'); input.value = '';
    let left = words.length;
    words.forEach((w, i) => {
      w.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)', textShadow: '0 0 0 rgba(0,0,0,0)' },
                 { opacity: 0, transform: 'translateY(-9px) scale(1.06)', filter: 'blur(5px)', textShadow: '0 7px 9px rgba(0,0,0,.75)' }],
        { duration: 420, delay: i * 55, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).onfinish = () => { if (--left === 0) { ov.remove(); finish(); } };
    });
  }

  /* 13 · Text reveal — words rise out of a soft blur; a second line trails the first */
  function splitWords(el) {
    if (el._words) return el._words;
    const words = [];
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'w'; w.textContent = part; frag.appendChild(w); words.push(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          // gradient text keeps its own background clip, so it moves as one unit
          if (n.classList.contains('grad') || n.hasAttribute('data-unit')) { n.classList.add('w'); words.push(n); }
          else walk(n);
        }
      });
    };
    walk(el);
    el._words = words;
    return words;
  }
  function reveal(el, { delay = 0, stagger = 55, duration = 820 } = {}) {
    if (!el) return 0;
    const words = splitWords(el);
    el.classList.add('revealed');
    if (!can(el)) return 0;
    words.forEach((w, i) => w.animate([{ opacity: 0, transform: 'translateY(.5em)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration, delay: delay + i * stagger, easing: EASE, fill: 'backwards' }));
    return delay + Math.max(0, words.length - 1) * stagger + duration;
  }

  /* 16 · Dropdown morph — the menu grows out of the button that opened it */
  function insetOf(menu, btn) {
    const m = menu.getBoundingClientRect(), b = btn.getBoundingClientRect();
    const t = Math.max(0, b.top - m.top), l = Math.max(0, b.left - m.left), rr = Math.max(0, m.right - b.right), bb = Math.max(0, m.bottom - b.bottom);
    return `inset(${t}px ${rr}px ${bb}px ${l}px round 10px)`;
  }
  function morphOpen(menu, btn) {
    menu.hidden = false;
    menu.getAnimations().forEach((a) => a.cancel());
    if (!can(menu)) return;
    menu.animate([{ clipPath: insetOf(menu, btn), opacity: 0.5 }, { clipPath: 'inset(0px 0px 0px 0px round 14px)', opacity: 1 }],
      { duration: 360, easing: 'cubic-bezier(.2,.9,.25,1)' });
    [...menu.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(-4px)', filter: 'blur(3px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration: 280, delay: 60 + i * 38, easing: EASE, fill: 'backwards' }));
  }
  function morphClose(menu, btn) {
    if (menu.hidden || menu._closing) return;
    if (!can(menu)) { menu.hidden = true; return; }
    menu._closing = true;
    const a = menu.animate([{ clipPath: 'inset(0px 0px 0px 0px round 14px)', opacity: 1 }, { clipPath: insetOf(menu, btn), opacity: 0 }],
      { duration: 190, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    a.onfinish = a.oncancel = () => { menu.hidden = true; menu._closing = false; a.cancel(); };
  }

  /* ASCII thumbnails — run a piece to its still frame and paint its glyphs (or a colour mosaic) */
  const thumbGrids = new WeakMap();
  function gridFor(def) {
    if (!def || def.src || !window.ASCII) return null;           // streamed video pieces have no colours until loaded
    let g = thumbGrids.get(def);
    if (g) return g;
    const A = window.ASCII, I = A.newInput(), S = {};
    g = new A.Grid(def.cols, def.rows);
    const t = def.still ?? 0;
    try {
      if (def.sim) { I.dt = 1 / 30; for (let k = 0, n = Math.min(240, Math.round(t * 30)); k < n; k++) { g.clear(); def.frame(k / 30, g, I, S); } }
      g.clear(); def.frame(t, g, I, S);
    } catch (e) { console.error(e); return null; }
    thumbGrids.set(def, g);
    return g;
  }
  let densityLUT = null;
  function density(gi) {
    if (!densityLUT) {
      const A = window.ASCII; densityLUT = new Float32Array(256).fill(0.6);
      const R = [...A.RAMP]; R.forEach((c, i) => { densityLUT[A.gi(c)] = i / (R.length - 1); });
      densityLUT[0] = 0;
    }
    return densityLUT[gi];
  }
  /* paint `piece` into canvas `cv` (CSS size w×h). mode 'glyph' draws readable characters at `cell` px;
     'mosaic' draws one soft block per cell so tiny thumbnails stay crisp. focus = crop centre (0..1). */
  function paintThumb(cv, piece, { w, h, cell = 6, mode = 'glyph', focus = [0.5, 0.5], fit = false } = {}) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const x = cv.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
    const g = gridFor(piece.def);
    const lines = g ? null : (piece.art || '').split('\n');
    const srcCols = g ? g.cols : Math.max(1, ...lines.map((l) => l.length)), srcRows = g ? g.rows : lines.length;
    if (fit) cell = Math.max(1, Math.min(w / (srcCols * 0.6), h / (srcRows * 1.2)));
    const cw = cell * 0.6, ch = cell * 1.2;
    const cols = Math.ceil(w / cw), rows = Math.ceil(h / ch);
    const c0 = Math.round(srcCols * focus[0] - cols / 2), r0 = Math.round(srcRows * focus[1] - rows / 2);
    const ox = (w - cols * cw) / 2, oy = (h - rows * ch) / 2;
    if (mode === 'glyph') { x.font = `700 ${cell}px ${MONO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; }
    const G = window.ASCII?.GLYPHS;
    for (let r = 0; r < rows; r++) {
      const sr = r0 + r; if (sr < 0 || sr >= srcRows) continue;
      for (let c = 0; c < cols; c++) {
        const sc = c0 + c; if (sc < 0 || sc >= srcCols) continue;
        let glyph, R, Gc, B, d;
        if (g) {
          const i = sr * g.cols + sc, gi = g.ch[i]; if (!gi) continue;
          glyph = G[gi]; R = g.rgb[i * 3]; Gc = g.rgb[i * 3 + 1]; B = g.rgb[i * 3 + 2]; d = density(gi);
        } else {
          glyph = lines[sr][sc]; if (!glyph || glyph === ' ') continue;
          const k = sc / Math.max(1, srcCols - 1);                 // brand gradient across plain text
          R = k < 0.5 ? 134 + (227 - 134) * k * 2 : 227 + (216 - 227) * (k - 0.5) * 2;
          Gc = k < 0.5 ? 207 + (197 - 207) * k * 2 : 197 + (146 - 197) * (k - 0.5) * 2;
          B = k < 0.5 ? 174 + (131 - 174) * k * 2 : 131 + (160 - 131) * (k - 0.5) * 2;
          d = window.ASCII ? density(window.ASCII.gi(glyph)) : 0.6;
        }
        const px = ox + c * cw, py = oy + r * ch;
        if (mode === 'glyph') { x.fillStyle = `rgb(${R | 0},${Gc | 0},${B | 0})`; x.fillText(glyph, px + cw / 2, py + ch / 2); }
        else { x.fillStyle = `rgba(${R | 0},${Gc | 0},${B | 0},${(0.25 + 0.75 * d).toFixed(3)})`; x.fillRect(px, py, cw + 0.35, ch + 0.35); }
      }
    }
  }

  window.FX = { reduced, EASE, SPRING, popNumber, swapText, swapIcon, toast, confetti, likeBurst, shake, dissolveInput, splitWords, reveal, morphOpen, morphClose, paintThumb, gridFor };
})();
