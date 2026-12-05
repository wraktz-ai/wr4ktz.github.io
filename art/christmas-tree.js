/* 3D ASCII Christmas tree — remake of the "tree.py" TikTok.
   Snow disc + trunk -> cone grows up out of it -> ornaments pop in -> gold star drops on
   -> everything turns into letters and blows apart -> loop. Rendered with heavy bloom. */
ASCII.register('christmas-tree', (() => {
  const { rng, hash2, h01, clamp, mix, smooth, ease, easeInOut } = ASCII.util;
  const gi = ASCII.gi, idx = ASCII.idx;

  const COLS = 116, ROWS = 54, A = 0.52;            // A = cell width / cell height
  const CX = COLS / 2;
  const APEX = 13, BASE = 53, HT = BASE - APEX;      // final apex row / base row
  const RB = 0.45 * HT;                              // base radius (row units)
  const RIBS = 13, TIERS = 5;
  const LOOP = 10.4;
  const T = { ground: 0, trunk: 0.25, tip: 0.55, grown: 2.3, orn: 2.6, star: 4.5, dissolve: 8.3, end: 9.9 };

  const WORDS = idx('merry christmas ho ho ho happy holidays merry christmas ');
  const SYM = idx('*%x+=o#*x%+=*o');
  const DIM = idx('-:.=-+:');
  const LETTERS = idx('happyholidaysmerrychristmas');
  const SNOW = idx('=-~[]#$=-=');
  const TRUNK = idx('&8$#[]&%');
  const STARF = idx('#%*@$&%#');

  const r = rng(2412);
  const stars = Array.from({ length: 260 }, () => ({ x: (r() * COLS) | 0, y: (r() * ROWS) | 0, p: r() * 6.28, s: 0.4 + r() * 1.8, b: 0.25 + r() * 0.75 }));
  const ORN = [[255, 40, 60], [40, 120, 255], [255, 215, 40], [255, 60, 230], [50, 220, 255], [255, 130, 30], [255, 40, 60], [140, 90, 255]];
  const orns = Array.from({ length: 46 }, (_, i) => ({ h: 0.12 + Math.pow(r(), 0.8) * 0.85, a: r() * 6.2832, c: ORN[i % ORN.length], d: T.orn + r() * 1.6, p: r() * 6.28 }));
  // blocky gold star, drawn with the tree's own glyph style
  const STAR = [
    "      /\\      ",
    "/---.'  '.---\\ ",
    " \\ |#%**%#| / ",
    "  \\#%*@@*%#/  ",
    "   |#%##%#|   ",
    "   /#%/\\%#\\   ",
    "  /.'    '.\\  ",
  ];
  const STAR_W = Math.max(...STAR.map((s) => s.length));

  // per-frame scratch for the dissolve
  const N = COLS * ROWS;
  const bufC = new Uint8Array(N), bufRGB = new Uint8ClampedArray(N * 3);

  function frame(t0, g, I = ASCII.newInput(), S = {}) {
    // --- interaction: drag spins (with momentum), tap blows it apart / finishes the build
    S.rot ??= 0; S.vel ??= 0; S.off ??= 0;
    if (I.down) { const v = I.dx * 0.06; S.rot += v; S.vel = v / I.dt; }
    else { S.rot += S.vel * I.dt; S.vel *= Math.pow(0.12, I.dt); }
    let t = (t0 + S.off) % LOOP;
    for (const _ of I.taps) {
      if (t < T.star + 0.7) S.off += T.star + 0.7 - t;            // still building: finish it
      else if (t < T.dissolve) S.off += T.dissolve - t;           // built: blow it apart
      t = (t0 + S.off) % LOOP;
    }
    const rot = t0 * 0.55 + S.rot;
    const spot = I.over && I.x >= 0;
    const ch = bufC, rgb = bufRGB;
    ch.fill(0);
    const set = (x, y, c, R, G, B) => {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      const i = y * COLS + x; ch[i] = c; rgb[i * 3] = R; rgb[i * 3 + 1] = G; rgb[i * 3 + 2] = B;
    };

    /* ---- growth state ---- */
    const grow = easeInOut((t - T.tip) / (T.grown - T.tip));
    const curHt = HT * (0.12 + 0.88 * grow);
    const apexY = BASE - curHt;
    const fill = t < T.tip ? 0 : clamp((t - T.tip) / (T.grown - T.tip - 0.25) * 1.08);
    const treeOn = t >= T.tip;

    /* ---- snow disc + trunk (intro) ---- */
    const groundA = clamp(t / 0.35) * (1 - smooth(T.tip + 0.3, T.tip + 1.3, t));
    if (groundA > 0.01) {
      const gy = BASE - 1, rx = RB * 1.25 / A * ease(t / 0.45), ry = 2.6;
      for (let y = Math.floor(gy - ry); y <= gy + ry; y++) for (let x = Math.floor(CX - rx); x <= CX + rx; x++) {
        const dx = (x - CX) / rx, dy = (y - gy) / ry, d = dx * dx + dy * dy;
        if (d > 1 || h01(x, y + 7) > groundA * 1.1) continue;
        const v = (0.55 + 0.45 * (1 - d)) * groundA * (0.75 + 0.25 * h01(x, y));
        set(x, y, SNOW[hash2(x, y) % SNOW.length], 190 * v, 205 * v, 235 * v);
      }
    }
    const trunkH = 6 * ease((t - T.trunk) / 0.4);
    if (t > T.trunk && t < T.dissolve) for (let k = 0; k < trunkH; k++) for (let x = -2; x <= 2; x++) {
      const y = BASE - 2 - k;
      const v = 0.7 + 0.3 * h01(x, k);
      set(Math.round(CX + x), y, TRUNK[hash2(x, k) % TRUNK.length], 200 * v, 110 * v, 40 * v);
    }

    /* ---- the cone ---- */
    if (treeOn) {
      const L = [-0.42, -0.35, 0.84]; // light from front, upper-left
      const flick = Math.floor(t * 4);
      for (let y = Math.max(0, Math.ceil(apexY)); y < ROWS; y++) {
        const h = (y - apexY) / curHt;
        if (h < 0 || h > 1) continue;
        if (h > fill + 0.02) continue;
        const front = h > fill - 0.16 && fill < 1;   // growth front glows white
        const tierF = (h * TIERS) % 1;
        const rad = Math.max(0.35, RB * (curHt / HT) * h * (0.93 + 0.07 * tierF));
        const halfC = rad / A;
        const circ = Math.max(6, Math.round(6.2832 * rad / A));
        for (let x = Math.floor(CX - halfC); x <= Math.ceil(CX + halfC); x++) {
          const X = (x + 0.5 - CX) * A;
          if (Math.abs(X) > rad) continue;
          const s = X / rad, phi = Math.asin(s), cphi = Math.cos(phi);
          const th = phi + rot;
          if (front && h01(x * 3 + flick, y) > 0.55 + (fill - h) * 3) continue;
          // shading
          const nx = s, ny = -0.42, nz = cphi;
          const nl = Math.hypot(nx, ny, nz);
          const diff = clamp((nx * L[0] + ny * L[1] + nz * L[2]) / nl);
          const rib = 0.5 + 0.5 * Math.cos(th * RIBS);
          const tierL = smooth(0.25, 1, (h * TIERS + 0.12 * Math.sin(th * RIBS * 0.5)) % 1);
          let lum = (0.25 + 0.75 * diff) * (0.1 + 0.9 * rib * rib) * (0.72 + 0.4 * tierL);
          lum = clamp(lum * 1.45 + 0.04);
          if (spot) { const dx = (x - I.x) * A, dy = y - I.y; lum = clamp(lum + Math.exp(-(dx * dx + dy * dy) / 14) * 0.55); }
          const edge = halfC - Math.abs(x + 0.5 - CX) < 1.1;
          const u = Math.floor((((th / 6.2832) % 1) + 1) % 1 * circ);
          let c, R, G, B;
          if (edge) { c = gi(X < 0 ? '/' : '\\'); lum = Math.max(lum, 0.55); }
          else if (lum > 0.62) c = WORDS[(u + y * 5) % WORDS.length] || SYM[0];
          else if (lum > 0.3) c = SYM[(hash2(u, y) + (h01(u, y + flick) > 0.93 ? flick : 0)) % SYM.length];
          else c = DIM[hash2(u, y) % DIM.length];
          if (c === 0) c = SYM[hash2(u, y) % SYM.length]; // space in the word stream
          const white = front ? 1 : smooth(0.78, 1.0, lum) * 0.8 + (tierL > 0.92 && rib > 0.85 ? 0.6 : 0);
          R = mix(25 + 70 * lum, 225, clamp(white)); G = mix(70 + 185 * lum, 255, clamp(white)); B = mix(30 + 60 * lum, 215, clamp(white));
          if (front) { const f = 0.6 + 0.4 * h01(x, y + flick); R *= f; G *= f; B *= f; }
          set(x, y, c, R, G, B);
        }
      }

      /* ornaments */
      for (const o of orns) {
        if (t < o.d || o.h > fill) continue;
        const phi = ((o.a - rot) % 6.2832 + 9.4248) % 6.2832 - 3.1416;
        const cp = Math.cos(phi);
        if (cp < 0.12) continue;
        const rad = RB * o.h * (curHt / HT);
        const x = Math.round(CX + (rad * Math.sin(phi)) / A), y = Math.round(apexY + o.h * curHt);
        const pop = clamp((t - o.d) / 0.15);
        const tw = 0.75 + 0.25 * Math.sin(t * 5 + o.p);
        const k = (pop < 1 ? 1.4 : 1) * tw * (0.55 + 0.45 * cp);
        const [R, G, B] = o.c;
        const w = cp > 0.55 ? 3 : 2, hgt = cp > 0.45 ? 2 : 1;
        for (let dy = 0; dy < hgt; dy++) for (let dx = 0; dx < w; dx++) {
          const c = STARF[hash2(dx + x, dy + y) % STARF.length];
          set(x + dx - (w >> 1), y + dy, c, R * k + (pop < 1 ? 120 : 0), G * k + (pop < 1 ? 120 : 0), B * k + (pop < 1 ? 120 : 0));
        }
      }
    }

    /* ---- star ---- */
    if (t >= T.star) {
      const p = ease((t - T.star) / 0.65);
      const yOff = Math.round((1 - p) * -12);
      const pulse = 0.85 + 0.15 * Math.sin(t * 3);
      const top = APEX - STAR.length + 1 + yOff;
      STAR.forEach((line, ry) => {
        for (let i = 0; i < line.length; i++) {
          let c = line[i];
          if (c === ' ') continue;
          if (c === '#' || c === '%' || c === '*' || c === '@') c = ASCII.GLYPHS[STARF[(i + ry * 3 + Math.floor(t * 6)) % STARF.length]];
          const core = (c !== '/' && c !== '\\' && c !== '|' && c !== '-' && c !== "'" && c !== '.');
          const v = (core ? 1 : 0.85) * pulse * (0.4 + 0.6 * p);
          set(Math.round(CX - STAR_W / 2 + i), top + ry, gi(c), 255 * v, (core ? 220 : 190) * v, (core ? 70 : 40) * v);
        }
      });
    }

    /* ---- background stars ---- */
    for (const s of stars) {
      const tw = 0.55 + 0.45 * Math.sin(t * s.s + s.p);
      const v = s.b * tw;
      const i = s.y * COLS + s.x;
      if (ch[i]) continue;
      g.set(s.x, s.y, v > 0.88 ? '+' : '.', 150 * v + 30, 155 * v + 30, 170 * v + 35, -10);
    }

    /* ---- compose (with the letter-storm dissolve) ---- */
    if (t < T.dissolve) {
      for (let i = 0; i < N; i++) if (ch[i]) g.setI(i, ch[i], rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]), g.z[i] = 0;
      return;
    }
    const dt = t - T.dissolve, span = T.end - T.dissolve;
    const wave = -14 + dt / (span * 0.55) * (ROWS + 16);     // wave front row, top -> bottom
    const cy = APEX + HT * 0.35;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (!ch[i]) continue;
      let R = rgb[i * 3], G = rgb[i * 3 + 1], B = rgb[i * 3 + 2];
      if (y > wave) { g.set(x, y, ch[i], R, G, B, 0); continue; }
      const age = (wave - y) / (ROWS * 0.55) * span * 0.55 + (wave - y) * 0.004; // seconds since the wave passed
      const isStar = y < APEX + 1;
      const k = h01(x, y);
      if (k < smooth(0.15, 1.1, age) * 1.05) continue;           // particle dropout
      const dx = x - CX, dy = y - cy;
      const spread = isStar ? 7 : 3.2;
      const nx = x + dx * age * 0.35 * spread * 0.2 + (k - 0.5) * age * spread * 2;
      const ny = y + dy * age * 0.25 + (h01(y, x) - 0.5) * age * spread * 1.5 - (isStar ? age * 3 : 0);
      const fade = 1 - smooth(0.1, 1.25, age);
      const gold = isStar ? 1 : 0.35;
      R = mix(R, 255, 0.55 * gold + 0.2) * fade; G = mix(G, 210, 0.55 * gold + 0.15) * fade; B = mix(B, 80, 0.4 * gold) * fade;
      g.set(nx, ny, LETTERS[hash2(x, y) % LETTERS.length], R, G, B, 1);
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 6.4, frame, weight: 'bold', hint: 'drag to spin · tap to blow it apart',
    bloom: { strength: 1.9, knee: 0.0, weights: [1.0, 1.0, 0.95, 0.8], exposure: 1.1, spread: 1.3 } };
})());
