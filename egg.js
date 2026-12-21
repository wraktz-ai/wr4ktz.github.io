/* Easter egg. A secret red button sits under the 3D collection. Press it and a huge ASCII
   spider crawls up out of the bottom of the screen, knocking the page about and leaving silk
   behind. Once it has gone, a reset button puts everything back. */
(() => {
  'use strict';
  const btn = document.getElementById('egg-btn');
  if (!btn) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const hash = (x, y) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const lineCh = (dx, dy) => {                 // glyph that best follows a stroke direction (y points down)
    let a = Math.atan2(dy, dx) * 57.29578; if (a < 0) a += 180;
    return a < 22.5 || a >= 157.5 ? '-' : a < 67.5 ? '\\' : a < 112.5 ? '|' : '/';
  };
  const RAMP = ' .:-=+*#%@';
  const grey = (v) => { const q = Math.round(clamp(v, 0, 1) * 14) / 14; return `rgb(${(38 + 196 * q) | 0},${(33 + 172 * q) | 0},${(37 + 178 * q) | 0})`; };
  const red = (v) => { const q = Math.round(clamp(v, 0, 1) * 8) / 8; return `rgb(${(130 + 125 * q) | 0},${(8 + 70 * q) | 0},${(12 + 60 * q) | 0})`; };

  // what the spider can knock over, which bits get their text scrambled, and which fall off
  const SEL = '.card,.tagline,.lede,.banner,.eyebrow,.btn,.stats>div,.chip,.section-head h2,.search,#sort,.meta h3,.tag,.about h2,.about p,.brand,.nav-links a,.deco-baubles,.deco-globe,.deco-candles,.foot>span,.live,.badge';
  const TEXT = '.tagline,.lede,.eyebrow,.section-head h2,.meta h3,.about h2,.about p,.banner';
  const FALL = '.tag,.chip,.badge,.live,.foot>span,.nav-links a';
  const JUNK = '░▒▓█#%&@*$?!/\\|';

  let active = false;
  btn.addEventListener('click', () => { if (!active) run(); });

  function run() {
    active = true;
    document.body.classList.add('egg-active');
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    const F = clamp(Math.round(Math.min(W, H) / 70), 10, 16), CW = F * 0.6, CH = F;
    const COLS = Math.ceil(W / CW) + 1, ROWS = Math.ceil(H / CH) + 1;
    const S = clamp(Math.min(W, H) / 720, 0.5, 1.6);            // spider scale: big on every screen
    const FONT = `700 ${F}px "JetBrains Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace`;

    const layer = (cls) => {
      const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true');
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); document.body.appendChild(c);
      const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.font = FONT; x.textBaseline = 'top';
      return [c, x];
    };
    const [webC, wx] = layer('egg-web');
    const [spC, sx] = layer('egg-spider');
    const vig = document.createElement('div'); vig.className = 'egg-vignette'; document.body.appendChild(vig);

    // hold the page still while it crawls (without hiding the scrollbar, so nothing reflows)
    const block = (e) => e.preventDefault();
    const keyBlock = (e) => { if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
    addEventListener('wheel', block, { passive: false }); addEventListener('touchmove', block, { passive: false }); addEventListener('keydown', keyBlock);
    const unlock = () => { removeEventListener('wheel', block); removeEventListener('touchmove', block); removeEventListener('keydown', keyBlock); };

    const main = document.querySelector('main');
    const shake = () => { if (reduced || !main) return; main.classList.remove('egg-shake'); void main.offsetWidth; main.classList.add('egg-shake'); };
    if (!reduced) { const fl = document.createElement('div'); fl.className = 'egg-flash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 600); }
    shake();
    requestAnimationFrame(() => vig.classList.add('on'));

    /* ----- the page it wrecks ----- */
    const targets = [...document.querySelectorAll(SEL)].map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width && r.height && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W);
    const saved = new Map();
    function scramble(el) {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
      while (tw.nextNode()) nodes.push(tw.currentNode);
      for (const n of nodes) n.nodeValue = n.nodeValue.replace(/\S/g, (c) => (Math.random() < 0.42 ? JUNK[(Math.random() * JUNK.length) | 0] : c));
    }
    function mess({ el, r }, ox, oy) {
      if (saved.has(el)) return;
      const isText = el.matches(TEXT);
      saved.set(el, { css: el.getAttribute('style'), tf: el.style.transform, fi: el.style.filter, html: isText ? el.innerHTML : null });
      if (isText) scramble(el);
      let dx = r.left + r.width / 2 - ox, dy = r.top + r.height / 2 - oy; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const fall = el.matches(FALL) && Math.random() < 0.75, big = el.matches('.card');
      const mag = big ? rand(14, 38) : rand(18, 60);
      const tx = dx * mag + rand(-12, 12), ty = fall ? rand(70, 190) : dy * mag + rand(-12, 12);
      const rot = fall ? rand(-75, 75) : (Math.random() < 0.5 ? -1 : 1) * (big ? rand(3, 9) : rand(4, 16));
      const base = el.style.transform && el.style.transform !== 'none' ? el.style.transform + ' ' : '';
      el.style.transition = `transform ${rand(0.45, 0.8).toFixed(2)}s cubic-bezier(.2,1.45,.35,1), filter .5s`;
      el.style.transform = `${base}translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
      if (big) el.style.filter = 'saturate(.45) brightness(.72) contrast(1.15)';
    }
    function hitTest(pts, cx, cy, rad) {
      for (const t of targets) {
        if (saved.has(t.el)) continue;
        const r = t.r;
        let hit = false;
        for (const p of pts) if (p.x > r.left - 4 && p.x < r.right + 4 && p.y > r.top - 4 && p.y < r.bottom + 4) { hit = true; break; }
        if (!hit) hit = Math.hypot(clamp(cx, r.left, r.right) - cx, clamp(cy, r.top, r.bottom) - cy) < rad;
        if (hit) mess(t, cx, cy);
      }
    }

    /* ----- silk: drag-line and corner cobwebs, revealed over time on the web layer ----- */
    const wq = []; let clock = 0;
    function silk(ax, ay, bx, by, alpha, t0, dur) {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 1) return;
      const ch = lineCh(dx, dy), step = Math.min(CW, CH) * 0.8;
      for (let s = 0; s <= L; s += step) wq.push({ x: ax + dx * s / L, y: ay + dy * s / L, ch, a: alpha * rand(0.7, 1), t: t0 + dur * s / L });
    }
    function cobweb(cx, cy, R, a0, a1, t0) {
      const n = 6 + ((Math.random() * 3) | 0), rings = 5, spokes = [];
      for (let k = 0; k < n; k++) {
        const ang = a0 + (a1 - a0) * (k / (n - 1)) + rand(-0.05, 0.05), len = R * rand(0.86, 1.06);
        spokes.push({ ang, len });
        silk(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len, 0.5, t0 + k * 0.05, 0.35);
      }
      for (let j = 1; j <= rings; j++) {
        const f = 0.28 + 0.72 * (j / rings);                       // rings start away from the hub so it doesn't clot
        for (let k = 0; k < n - 1; k++) {
          const A = spokes[k], B = spokes[k + 1];
          const ax = cx + Math.cos(A.ang) * A.len * f, ay = cy + Math.sin(A.ang) * A.len * f;
          const bx = cx + Math.cos(B.ang) * B.len * f, by = cy + Math.sin(B.ang) * B.len * f;
          const mx = (ax + bx) / 2, my = (ay + by) / 2, mx2 = mx + (cx - mx) * 0.1, my2 = my + (cy - my) * 0.1;   // a little sag
          const tt = t0 + 0.4 + j * 0.09 + k * 0.012;
          silk(ax, ay, mx2, my2, 0.3, tt, 0.08); silk(mx2, my2, bx, by, 0.3, tt + 0.04, 0.08);
        }
      }
    }
    function drawWeb(all) {
      for (let k = wq.length - 1; k >= 0; k--) {
        const e = wq[k]; if (!all && e.t > clock) continue;
        wx.fillStyle = `rgba(226,231,240,${e.a.toFixed(2)})`; wx.fillText(e.ch, e.x - CW * 0.5, e.y - CH * 0.5);
        wq[k] = wq[wq.length - 1]; wq.pop();
      }
    }

    /* ----- character buffer the spider is rasterised into each frame ----- */
    const N = COLS * ROWS, cch = new Array(N), ccol = new Array(N), cz = new Float32Array(N).fill(-1);
    let touched = [];
    function putCell(gx, gy, ch, col, z) {
      if (gx < 0 || gy < 0 || gx >= COLS || gy >= ROWS) return;
      const i = gy * COLS + gx;
      if (cz[i] < 0) touched.push(i); else if (z < cz[i]) return;
      cz[i] = z; cch[i] = ch; ccol[i] = col;
    }
    const put = (px, py, ch, col, z) => putCell(Math.floor(px / CW), Math.floor(py / CH), ch, col, z);
    function flush() {
      sx.clearRect(0, 0, W, H);
      sx.fillStyle = 'rgba(5,5,7,.9)';                      // dark backing so it reads as a solid shape over the page
      for (const i of touched) sx.fillRect((i % COLS) * CW - 0.5, ((i / COLS) | 0) * CH - 0.5, CW + 1, CH + 1);
      const by = new Map();
      for (const i of touched) { let a = by.get(ccol[i]); if (!a) by.set(ccol[i], (a = [])); a.push(i); }
      for (const [c, a] of by) { sx.fillStyle = c; for (const i of a) sx.fillText(cch[i], (i % COLS) * CW, ((i / COLS) | 0) * CH); }
      for (const i of touched) cz[i] = -1;
      touched = [];
    }
    // a limb: a stroke of direction glyphs, thickened with parallel strokes, plus a few bristles
    function seg(ax, ay, bx, by, w0, w1, v0, v1, z, col, hair) {
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ch = lineCh(dx, dy);
      const step = Math.min(CW, CH) * 0.42, hw = CH * 0.42;
      let hk = 0, side = 1;
      for (let s = 0; s <= L; s += step) {
        const t = s / L, x = ax + dx * t, y = ay + dy * t, w = w0 + (w1 - w0) * t, v = v0 + (v1 - v0) * t;
        put(x, y, ch, col(v), z);
        for (let o = hw; o <= w; o += hw) { put(x + nx * o, y + ny * o, ch, col(v * 0.8), z - 0.02); put(x - nx * o, y - ny * o, ch, col(v * 0.6), z - 0.02); }
        if (hair && (hk += step) > 22 * S) { hk = 0; side = -side; const o = w + CW; put(x + nx * o * side, y + ny * o * side, side > 0 ? '\'' : ',', col(v * 0.55), z - 0.03); }
      }
    }
    function blob(cx, cy, fx, fy, rl, rw, shade) {
      const R = Math.max(rl, rw) + 2;
      const x0 = Math.floor((cx - R) / CW), x1 = Math.ceil((cx + R) / CW), y0 = Math.floor((cy - R) / CH), y1 = Math.ceil((cy + R) / CH);
      for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) {
        const ddx = (gx + 0.5) * CW - cx, ddy = (gy + 0.5) * CH - cy;
        const u = (ddx * fx + ddy * fy) / rl, v = (-ddx * fy + ddy * fx) / rw, n = u * u + v * v;
        if (n <= 1) shade(gx, gy, u, v, n);
      }
    }
    const lit = (u, v, n, fx, fy) => Math.max(0, (u * fx - v * fy) * -0.42 + (u * fy + v * fx) * -0.58 + Math.sqrt(1 - n) * 0.7);

    /* ----- body plan ----- */
    const RC = [72 * S, 62 * S], RA = [138 * S, 108 * S];      // cephalothorax / abdomen radii (long, wide)
    const HIP = [40, 75, 105, 140], REST = [30, 68, 110, 150], REACH = [370, 330, 320, 360];
    const LEGS = [];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const reach = REACH[i] * S;
      LEGS.push({ s, i, phi: HIP[i] * Math.PI / 180, psi: REST[i] * Math.PI / 180, reach, L1: reach * 0.56, L2: reach * 0.62, fx: 0, fy: 0, sx: 0, sy: 0, tx: 0, ty: 0, t: -1 });
    }
    const busy = (L) => LEGS.some((o) => o !== L && o.t >= 0 && ((o.s === L.s && Math.abs(o.i - L.i) === 1) || (o.s !== L.s && o.i === L.i)));
    const EYES = [[0.84, 0.1, 'o', 0.8], [0.84, -0.1, 'o', 0.8], [0.68, 0.25, 'O', 1], [0.68, -0.25, 'O', 1], [0.55, 0.45, 'o', 0.7], [0.55, -0.45, 'o', 0.7], [0.42, 0.2, '°', 0.55], [0.42, -0.2, '°', 0.55]];

    /* ----- route: out of the bottom near the button, three stops, gone off the top right ----- */
    const br = btn.getBoundingClientRect();
    const bx = clamp(br.left + br.width / 2, W * 0.2, W * 0.8), span = 380 * S;
    const P0 = { x: bx, y: H + span * 1.05 };
    const way = [
      { x: clamp(bx + rand(-0.12, 0.12) * W, W * 0.28, W * 0.72), y: H * rand(0.58, 0.66), pause: 0.8 },
      { x: W * rand(0.22, 0.33), y: H * rand(0.3, 0.4), pause: 0.95 },
      { x: W * rand(0.64, 0.76), y: H * rand(0.26, 0.38), pause: 0.7 },
      { x: W + span * 1.3, y: -span * 0.95, pause: 0 },
    ];
    const SPD = 560 * S;
    let prev = P0;
    const segs = way.map((w) => {
      const dx = w.x - prev.x, dy = w.y - prev.y, d = Math.hypot(dx, dy), k = rand(-0.28, 0.28);
      const s = { a: prev, b: w, c: { x: (prev.x + w.x) / 2 - dy * k, y: (prev.y + w.y) / 2 + dx * k }, dur: (d / SPD) * rand(0.9, 1.1), pause: w.pause };
      prev = w; return s;
    });
    const R = Math.min(W, H);
    const onStop = (i) => {                                     // stomp, and spin something at each stop
      shake();
      if (i === 0) cobweb(0, H, R * rand(0.2, 0.26), -Math.PI / 2, 0, clock);
      if (i === 1) cobweb(0, 0, R * rand(0.24, 0.3), 0, Math.PI / 2, clock);
      if (i === 2) cobweb(W, 0, R * rand(0.22, 0.28), Math.PI / 2, Math.PI, clock);
    };

    let si = 0, ph = 'move', tl = 0, px = P0.x, py = P0.y, lpx = px, lpy = py, travel = 0;
    let th = Math.atan2(segs[0].c.y - P0.y, segs[0].c.x - P0.x), tha = th;
    function advance(dt) {
      const s = segs[si];
      if (ph === 'move') {
        tl += dt / s.dur;
        const u = Math.min(1, tl), e = easeIO(u), q = 1 - e;
        px = q * q * s.a.x + 2 * q * e * s.c.x + e * e * s.b.x;
        py = q * q * s.a.y + 2 * q * e * s.c.y + e * e * s.b.y;
        const tx = 2 * q * (s.c.x - s.a.x) + 2 * e * (s.b.x - s.c.x), ty = 2 * q * (s.c.y - s.a.y) + 2 * e * (s.b.y - s.c.y);
        if (Math.hypot(tx, ty) > 1e-3) th += angDiff(th, Math.atan2(ty, tx)) * Math.min(1, dt * 9);
        if (u >= 1) { tl = 0; if (s.pause > 0) { ph = 'pause'; onStop(si); } else si++; }
      } else {
        tl += dt;
        const nx = segs[si + 1];                                  // turn to face the next leg of the route
        if (nx && tl > s.pause * 0.5) th += angDiff(th, Math.atan2(nx.c.y - py, nx.c.x - px)) * Math.min(1, dt * 4);
        if (tl >= s.pause) { tl = 0; ph = 'move'; si++; }
      }
      return si >= segs.length;
    }

    let silkX = null, silkY = null, first = true;
    function pose(dt) {
      const vx = (px - lpx) / Math.max(dt, 1e-3), vy = (py - lpy) / Math.max(dt, 1e-3), spd = Math.hypot(vx, vy);
      travel += Math.hypot(px - lpx, py - lpy); lpx = px; lpy = py;
      tha += angDiff(tha, th) * Math.min(1, dt * 4);
      const fx = Math.cos(th), fy = Math.sin(th), rx = -fy, ry = fx;
      const fax = Math.cos(tha), fay = Math.sin(tha);
      const bob = Math.sin(travel * 0.05 / S) * 2.5 * S;
      const C = { x: px + rx * bob, y: py + ry * bob };
      const Cc = { x: C.x + fx * 60 * S, y: C.y + fy * 60 * S };
      const Ca = { x: C.x - fax * (RA[0] * 0.92 + 6 * S), y: C.y - fay * (RA[0] * 0.92 + 6 * S) };

      // legs: plant feet, step when a foot falls too far behind, never two neighbours at once
      const stepDur = 0.15;
      for (const L of LEGS) {
        const c = Math.cos(L.psi), sn = Math.sin(L.psi);
        const restX = Cc.x + fx * L.reach * c + rx * L.s * L.reach * sn, restY = Cc.y + fy * L.reach * c + ry * L.s * L.reach * sn;
        const tgx = restX + vx * 0.16, tgy = restY + vy * 0.16;
        if (first) { L.fx = restX; L.fy = restY; continue; }
        if (L.t < 0) {
          const d = Math.hypot(L.fx - tgx, L.fy - tgy);
          if ((d > L.reach * 0.26 && !busy(L)) || d > L.reach * 0.75) { L.sx = L.fx; L.sy = L.fy; L.tx = tgx + vx * 0.1; L.ty = tgy + vy * 0.1; L.t = 0; }
        }
        if (L.t >= 0) {
          L.t += dt / stepDur;
          const k = easeIO(Math.min(1, L.t));
          L.fx = L.sx + (L.tx - L.sx) * k; L.fy = L.sy + (L.ty - L.sy) * k;
          if (L.t >= 1) L.t = -1;
        }
      }
      first = false;

      // draw legs (behind the body)
      const feet = [];
      for (const L of LEGS) {
        const c = Math.cos(L.phi), sn = Math.sin(L.phi);
        const hx = Cc.x + fx * RC[0] * 0.82 * c + rx * L.s * RC[1] * 0.82 * sn, hy = Cc.y + fy * RC[0] * 0.82 * c + ry * L.s * RC[1] * 0.82 * sn;
        let ftx = L.fx, fty = L.fy;
        if (L.i === 0 && spd < 40) { const w = Math.sin(clock * 7 + L.s) * 7 * S; ftx += fx * w; fty += fy * w; }   // front legs feel about when still
        const lift = L.t >= 0 ? Math.sin(Math.PI * Math.min(1, L.t)) : 0;
        let dx = ftx - hx, dy = fty - hy, d = Math.hypot(dx, dy) || 1;
        const reach = (L.L1 + L.L2) * 0.995;
        if (d > reach) { ftx = hx + dx / d * reach; fty = hy + dy / d * reach; dx = ftx - hx; dy = fty - hy; d = reach; }
        const a = (L.L1 * L.L1 - L.L2 * L.L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.L1 * L.L1 - a * a));
        const ux = dx / d, uy = dy / d, mx = hx + ux * a, my = hy + uy * a;
        let nx = -uy, ny = ux;
        if ((mx + nx * h - Cc.x) ** 2 + (my + ny * h - Cc.y) ** 2 < (mx - nx * h - Cc.x) ** 2 + (my - ny * h - Cc.y) ** 2) { nx = -nx; ny = -ny; }
        const kx = mx + nx * h, ky = my + ny * h;
        ftx += nx * lift * 14 * S; fty += ny * lift * 14 * S;      // a lifted foot swings outward
        const mdx = kx + (ftx - kx) * 0.55 + nx * 0.05 * L.L2, mdy = ky + (fty - ky) * 0.55 + ny * 0.05 * L.L2;
        const lv = lift * 0.15;
        seg(hx, hy, kx, ky, 8 * S, 6 * S, 0.42 + lv, 0.6 + lv, 1, grey, true);
        seg(kx, ky, mdx, mdy, 5 * S, 4 * S, 0.6 + lv, 0.5 + lv, 1.1, grey, true);
        seg(mdx, mdy, ftx, fty, 3 * S, 1 * S, 0.5 + lv, 0.38 + lv, 1.2, grey, false);
        put(kx, ky, 'O', grey(0.78 + lv), 1.5); put(mdx, mdy, '+', grey(0.66 + lv), 1.5); put(ftx, fty, '*', grey(0.7 + lv), 1.5);
        if (L.t < 0) feet.push({ x: ftx, y: fty });
      }

      // abdomen: lit, bristly rim, red hourglass
      blob(Ca.x, Ca.y, fax, fay, RA[0], RA[1], (gx, gy, u, v, n) => {
        const d = lit(u, v, n, fax, fay), hh = hash(Math.round(u * 20), Math.round(v * 14));
        const val = 0.1 + d * 0.72 + (hh - 0.5) * 0.1, uu = Math.abs(u + 0.05);
        if (Math.abs(v) < 0.08 + 0.34 * uu && uu < 0.5) { putCell(gx, gy, hh < 0.5 ? '#' : '%', red(0.55 + d * 0.5 + Math.sin(clock * 3) * 0.08), 3.1); return; }
        if (n > 0.8) { putCell(gx, gy, hh < 0.33 ? '\'' : hh < 0.66 ? '"' : ',', grey(val * 0.8), 3); return; }
        putCell(gx, gy, RAMP[clamp(Math.round(val * (RAMP.length - 1)), 1, RAMP.length - 1)], grey(val), 3);
      });
      // cephalothorax
      blob(Cc.x, Cc.y, fx, fy, RC[0], RC[1], (gx, gy, u, v, n) => {
        const d = lit(u, v, n, fx, fy), hh = hash(Math.round(u * 14), Math.round(v * 12));
        let val = 0.14 + d * 0.7 + (hh - 0.5) * 0.08;
        if (Math.abs(v) < 0.07 && u < 0.35) val *= 0.55;           // the groove down its back
        putCell(gx, gy, n > 0.84 ? ':' : RAMP[clamp(Math.round(val * (RAMP.length - 1)), 1, RAMP.length - 1)], grey(val), 4);
      });
      // fangs and pedipalps
      for (const s of [-1, 1]) {
        const b1x = Cc.x + fx * RC[0] * 0.9 + rx * s * RC[1] * 0.2, b1y = Cc.y + fy * RC[0] * 0.9 + ry * s * RC[1] * 0.2;
        const m1x = b1x + fx * 16 * S + rx * s * 5 * S, m1y = b1y + fy * 16 * S + ry * s * 5 * S;
        seg(b1x, b1y, m1x, m1y, 4 * S, 3 * S, 0.5, 0.7, 4.5, red, false);
        seg(m1x, m1y, m1x + fx * 14 * S - rx * s * 9 * S, m1y + fy * 14 * S - ry * s * 9 * S, 2 * S, 0.5 * S, 0.7, 1, 4.5, red, false);
        const wig = Math.sin(clock * 5 + s * 1.7) * 6 * S;
        const p0x = Cc.x + fx * RC[0] * 0.8 + rx * s * RC[1] * 0.5, p0y = Cc.y + fy * RC[0] * 0.8 + ry * s * RC[1] * 0.5;
        const p1x = p0x + fx * 40 * S + rx * s * (26 * S + wig), p1y = p0y + fy * 40 * S + ry * s * (26 * S + wig);
        const p2x = p1x + fx * 30 * S - rx * s * 6 * S, p2y = p1y + fy * 30 * S - ry * s * 6 * S;
        seg(p0x, p0y, p1x, p1y, 5 * S, 3 * S, 0.45, 0.6, 3.5, grey, true);
        seg(p1x, p1y, p2x, p2y, 3 * S, 2 * S, 0.6, 0.55, 3.5, grey, false);
        put(p2x, p2y, '@', grey(0.75), 3.6);
      }
      flush();
      // eight red eyes, slowly pulsing and glowing (drawn on top, so only 8 blurred glyphs)
      const glow = 0.85 + Math.sin(clock * 3.2) * 0.15;
      const eyes = EYES.map(([u, v, ch, b]) => [Math.floor((Cc.x + fx * u * RC[0] + rx * v * RC[1]) / CW) * CW, Math.floor((Cc.y + fy * u * RC[0] + ry * v * RC[1]) / CH) * CH, ch, b]);
      sx.fillStyle = '#050507';
      for (const [x, y] of eyes) sx.fillRect(x - 0.5, y - 0.5, CW + 1, CH + 1);
      sx.save(); sx.shadowColor = 'rgba(255,40,40,.9)'; sx.shadowBlur = 10 * S * glow;
      for (const [x, y, ch, b] of eyes) { sx.fillStyle = red(b * glow); sx.fillText(ch, x, y); }
      sx.restore();

      // silk from the spinnerets, and wreck whatever it touched
      const spx = Ca.x - fax * RA[0] * 0.98, spy = Ca.y - fay * RA[0] * 0.98;
      if (silkX === null) { silkX = spx; silkY = spy; }
      else if (Math.hypot(spx - silkX, spy - silkY) > CW * 0.9) { wq.push({ x: spx, y: spy, ch: lineCh(spx - silkX, spy - silkY), a: 0.3, t: clock }); silkX = spx; silkY = spy; }
      hitTest(feet, Cc.x, Cc.y, RC[1] * 0.9);
      hitTest([], Ca.x, Ca.y, RA[1] * 0.85);
    }

    /* ----- run, then offer the reset ----- */
    let last = 0, raf = 0;
    function frame(now) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now; clock += dt;   // real time down to 10fps
      const done = advance(dt);
      pose(dt);
      drawWeb(false);
      if (done) return finish();
      raf = requestAnimationFrame(frame);
    }
    setTimeout(() => { raf = requestAnimationFrame(frame); }, 280);

    function finish() {
      cancelAnimationFrame(raf);
      drawWeb(true);
      spC.remove();
      vig.classList.remove('on'); setTimeout(() => vig.remove(), 900);
      unlock();
      const rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'egg-reset'; { const ic = document.createElement('span'); ic.setAttribute('aria-hidden', 'true'); ic.textContent = '↺'; rb.replaceChildren(ic, ' Reset page'); }
      document.body.appendChild(rb);
      requestAnimationFrame(() => requestAnimationFrame(() => rb.classList.add('show')));
      rb.focus({ preventScroll: true });
      rb.addEventListener('click', () => {
        for (const [el, s] of saved) {
          if (!el.isConnected) continue;
          el.style.transition = 'transform .7s cubic-bezier(.3,1.25,.4,1), filter .6s';
          el.style.transform = s.tf; el.style.filter = s.fi;
          if (s.html !== null) window.wrSafe ? window.wrSafe.html(el, s.html) : (el.innerHTML = s.html);
        }
        webC.style.opacity = '0';
        rb.classList.remove('show');
        setTimeout(() => {
          for (const [el, s] of saved) { if (el.isConnected) s.css === null ? el.removeAttribute('style') : (el.style.cssText = s.css); }
          saved.clear(); webC.remove(); rb.remove();
          document.body.classList.remove('egg-active');
          active = false;
        }, 760);
      }, { once: true });
    }
  }
})();
