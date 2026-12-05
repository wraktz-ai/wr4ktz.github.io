/* 3D ASCII Christmas tree: a rotating cone of code-glyphs that builds top-down,
   then fills with ornaments, garland lights and a falling gold star. */
ASCII.register('christmas-tree', (() => {
  const { rng, hash, clamp, ease } = ASCII.util;
  const COLS = 72, ROWS = 46, CX = 36;
  const TOP = 9, H = 31, R = 25, TIERS = 6;
  const GLYPHS = '01{}[]<>/\\*+=#%&@$;:ixzkqvXZ';
  const GREENS = Array.from({ length: 14 }, (_, i) => `hsl(${130 - i * 1.6} ${68 + i * 2}% ${20 + i * 4.2}%)`);
  const BUILD = 2.6; // seconds for the tree to draw itself

  const r = rng(1225);
  const stars = Array.from({ length: 110 }, () => ({ x: r() * COLS, y: r() * ROWS, p: r() * 6.28, s: 0.6 + r() * 2.2, c: '.·+*'[(r() * 4) | 0] }));
  const snow = Array.from({ length: 34 }, () => ({ x: r() * COLS, y: r() * ROWS, v: 1.2 + r() * 2.4, p: r() * 6.28 }));
  const ORN = ['#ff3b4e', '#ffd23f', '#3fa9ff', '#ff5ad8', '#ff8a2b', '#f4f4ff', '#9b6bff'];
  const ornaments = Array.from({ length: 34 }, (_, i) => ({ h: 0.16 + r() * 0.8, a: r() * 6.283, c: ORN[i % ORN.length], g: r() < 0.5 ? 'o' : 'O', p: r() * 6.28 }));
  const STAR = ['    *', '   ***', '*********', ' *******', '  *****', ' *** ***', ' *     *'];
  const STAR_W = 9;

  const radiusAt = (h) => { const f = (h * TIERS) % 1; return 1 + R * h * (0.74 + 0.26 * f); };

  function frame(t, g) {
    const rot = t * 0.85;
    const build = clamp(t / BUILD);

    // starfield + snow, far behind the tree
    for (const s of stars) {
      const b = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
      const l = Math.round(25 + b * 60);
      g.put(s.x, s.y, b > 0.85 ? s.c : '.', `hsl(220 30% ${l}%)`, -999);
    }
    for (const f of snow) {
      const y = (f.y + t * f.v) % ROWS, x = (f.x + Math.sin(t * 0.8 + f.p) * 1.5 + COLS) % COLS;
      g.put(x, y, f.v > 2.6 ? '*' : '.', '#cfe6ff', -998);
    }

    // cone surface
    for (let y = 0; y <= H; y++) {
      const h = y / H;
      if (h > build * 1.08) break;
      const edge = build < 1 && h > build * 1.08 - 0.12; // freshly drawn rows glow white
      const rad = radiusAt(h), f = (h * TIERS) % 1;
      const n = Math.max(10, Math.ceil(2 * Math.PI * rad * 1.7));
      for (let k = 0; k < n; k++) {
        const th = (k / n) * 6.2832;
        const a = th + rot, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const front = z / rad;                                  // -1 back .. 1 front
        let light = 0.55 + 0.38 * front + 0.32 * f - 0.18 * (1 - f) + 0.12 * Math.sin(th * 9 + h * 22);
        light += 0.15 * Math.cos(a + 0.9);                     // key light from front-left
        const li = Math.round(clamp(light) * (GREENS.length - 1));
        const flick = Math.floor(t * 3 + (hash(k * 97 + y) % 7));
        const ch = GLYPHS[hash(k * 131 + y * 7919 + flick * 17) % GLYPHS.length];
        g.put(CX + x, TOP + y, ch, edge ? '#eaffe8' : GREENS[li], z);
      }
    }

    // garland: a warm spiral of blinking lights
    if (build >= 1) {
      for (let s = 0.06; s < 0.98; s += 0.012) {
        const th = s * 6.2832 * 4.2, a = th + rot, rad = radiusAt(s) + 0.4;
        const z = Math.sin(a) * rad;
        if (z < 0) continue;
        const on = Math.sin(t * 4 - s * 30) > 0.1;
        g.put(CX + Math.cos(a) * rad, TOP + s * H, on ? '*' : '.', on ? '#ffe9a8' : '#9a7a3a', z + 0.5);
      }
    }

    // ornaments pop in one by one after the build
    ornaments.forEach((o, i) => {
      const appear = BUILD + 0.15 + i * 0.045;
      if (t < appear) return;
      const a = o.a + rot, rad = radiusAt(o.h) + 0.6;
      const z = Math.sin(a) * rad;
      if (z < -rad * 0.2) return;
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + o.p);
      const pop = t - appear < 0.12 ? '#ffffff' : o.c;
      g.put(CX + Math.cos(a) * rad, TOP + o.h * H, tw > 0.35 ? o.g : 'o', pop, z + 1);
    });

    // trunk
    if (build >= 1) {
      for (let y = 1; y <= 3; y++) {
        const s = ']####[';
        for (let i = 0; i < s.length; i++) g.put(CX - 3 + i, TOP + H + y, s[i], y === 1 ? '#6b4423' : '#8b5a2b', 1);
      }
    }

    // gold star drops onto the top
    const starT = BUILD + 1.4;
    if (t >= starT) {
      const p = ease((t - starT) / 0.7);
      const yOff = Math.round((1 - p) * -10);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
      const gold = `hsl(${46 + pulse * 6} 100% ${58 + pulse * 18}%)`;
      STAR.forEach((line, ry) => {
        for (let i = 0; i < line.length; i++) if (line[i] !== ' ') {
          g.put(CX - (STAR_W >> 1) + i, TOP - STAR.length + 1 + ry + yOff, line[i], ry === 2 && i === 4 ? '#fffbe6' : gold, 50);
        }
      });
      if (p >= 1) { // sparkles around the star
        for (let k = 0; k < 6; k++) {
          const ang = k * 1.047 + t * 0.6, d = 6 + 1.5 * Math.sin(t * 3 + k);
          if (Math.sin(t * 5 + k * 2) > 0.2) g.put(CX + Math.cos(ang) * d * 1.6, TOP - 3 + Math.sin(ang) * d * 0.7, k % 2 ? '+' : '·', '#fff2b0', 40);
        }
      }
    }
  }

  return { cols: COLS, rows: ROWS, still: 9.3, frame };
})());
