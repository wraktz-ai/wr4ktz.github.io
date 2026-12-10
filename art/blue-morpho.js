/* "Blue Morpho" — an iridescent butterfly of shimmering particles: veined wings with eyespots and
   a pale outer band, opening and closing with the tips trailing the body. Move the pointer to hurry
   its flutter; tap to startle it. */
ASCII.register('blue-morpho', (() => {
  const { clamp, rng } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 182, ROWS = 128;
  const CX = COLS / 2, CY = ROWS * 0.5;
  const N = 4200;
  const r = rng(72);

  const FORE = { cx: 31, cy: -14, ax: 32, ay: 22, rot: -0.38 };
  const HIND = { cx: 20, cy: 22, ax: 23, ay: 20, rot: 0.26 };
  const EYES = [{ x: 24, y: 24, r: 4.2 }, { x: 15, y: 31, r: 3.3 }];   // hindwing ocelli
  function inLobe(L, x, y) {
    const dx = x - L.cx, dy = y - L.cy, cs = Math.cos(L.rot), sn = Math.sin(L.rot);
    const u = (dx * cs + dy * sn) / L.ax, v = (-dx * sn + dy * cs) / L.ay;
    return u * u + v * v <= 1;
  }
  const pts = [];
  const BX = 68, BY = 50;
  function sampleSide(side) {
    let got = 0, guard = 0;
    while (got < N / 2 && guard < N * 48) {
      guard++;
      const lx = r() * BX, ly = (r() - 0.5) * 2 * BY;
      const fore = inLobe(FORE, lx, ly), hind = !fore && inLobe(HIND, lx, ly);
      if (!fore && !hind) continue;
      const edge = clamp(Math.hypot(lx - 8, ly) / 58);
      const ring = fore ? Math.hypot((lx - FORE.cx) / FORE.ax, (ly - FORE.cy) / FORE.ay)
                        : Math.hypot((lx - HIND.cx) / HIND.ax, (ly - HIND.cy) / HIND.ay);
      // eyespot test (hindwing)
      let eye = -1, eyeR = 0;
      if (hind) for (let e = 0; e < EYES.length; e++) { const d = Math.hypot(lx - EYES[e].x, ly - EYES[e].y); if (d < EYES[e].r) { eye = e; eyeR = d / EYES[e].r; break; } }
      const band = ring > 0.82;                           // pale outer band
      pts.push({ lx: lx * side, ly, side, fore, edge, ring, eye, eyeR, band, lag: clamp(lx / 60), seed: r(), ph: r() * 6.2832, spark: r() < 0.09 });
      got++;
    }
  }
  sampleSide(1); sampleSide(-1);
  const body = [];
  for (let k = 0; k < 170; k++) body.push({ y: -26 + 54 * (k / 170), seed: r() });

  function wingColor(edge, tw) {
    const f = clamp(edge * 1.1);
    return [52 + f * 130 + tw * 36, 158 + f * 78 + tw * 32, 240 + f * 15];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.ex == null) S.ex = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.ex = 1;
    S.ex = Math.max(0, S.ex - dt * 0.6);
    const speed = 1.7 + 2.2 * S.ex + (I.over ? 1.2 : 0);
    S.ph = (S.ph || 0) + dt * speed;

    for (const p of pts) {
      const localFlap = S.ph - p.lag * 0.7;                // tips trail the base
      const open = 0.5 - 0.5 * Math.cos(localFlap);
      const openAmt = 0.32 + 0.68 * open;
      const bob = Math.sin(S.ph) * 1.7;
      const arch = (1 - open) * 0.09;                      // wings cup when folding
      let x = CX + p.lx * openAmt;
      let y = CY + p.ly + bob - Math.abs(p.lx) * arch;
      x += Math.sin(t * 2.2 + p.ph) * 0.4;
      y += Math.cos(t * 1.9 + p.ph) * 0.4;
      const tw = 0.5 + 0.5 * Math.sin(t * 5 + p.ph);
      let col = wingColor(p.edge, tw);
      let b = (0.78 + 0.22 * tw) * (0.82 + 0.18 * (1 - p.edge));
      let ch = ramp(0.4 + 0.5 * (1 - p.edge) + tw * 0.08);
      let z = p.fore ? 2 : 1;
      // vein darkening
      const vein = Math.abs(Math.sin(p.ring * 8 + (p.fore ? 0 : 1.4)));
      if (vein < 0.12) b *= 0.55;
      // pale outer band + white margin dots
      if (p.band) { col = [168 + tw * 40, 206 + tw * 30, 255]; b *= 0.95; }
      // eyespots
      if (p.eye >= 0) {
        if (p.eyeR > 0.72) { col = [240, 232, 150]; b = 0.9; }        // gold rim
        else if (p.eyeR > 0.4) { col = [12, 14, 26]; b = 0.95; ch = '█'; }  // dark ring
        else { col = [220, 240, 255]; b = 1.0; ch = '●'; }        // bright pupil
        z = 2;
      }
      // sparkle
      if (p.spark && tw > 0.5) { col = [238, 248, 255]; b = 0.95 * (0.6 + 0.4 * tw); ch = '*'; }
      g.set(x, y, ch, col[0] * b, col[1] * b, col[2] * b, z);
    }
    // slim body
    for (const bp of body) {
      const tw = 0.6 + 0.4 * Math.sin(t * 4 + bp.seed * 6), bb = 0.72 + 0.28 * tw;
      const yy = CY + bp.y + Math.sin(S.ph) * 1.0;
      const head = bp.y < -18, thorax = bp.y >= -18 && bp.y < -2;
      const col = head ? [150, 180, 255] : [206, 168, 86];
      g.set(CX, yy, '█', col[0] * bb, col[1] * bb, col[2] * bb, 5);
      if (thorax) { g.set(CX - 1, yy, ramp(0.55), col[0] * bb * 0.5, col[1] * bb * 0.5, col[2] * bb * 0.5, 4); g.set(CX + 1, yy, ramp(0.55), col[0] * bb * 0.5, col[1] * bb * 0.5, col[2] * bb * 0.5, 4); }
    }
    // antennae with club tips
    for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 11; k++) {
      const a = k / 11, cx = CX + s * (2 + a * 7 + Math.sin(S.ph) * 1.4), cy = CY - 27 - a * 9;
      g.set(cx, cy, k === 10 ? '●' : '·', 235, 205, 125, 4);
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 1.4, sim: true, frame, weight: 'bold', wide: true,
    hint: 'move to hurry the flutter · tap to startle it',
    bloom: { strength: 1.0, knee: 0.42, weights: [0.5, 0.85, 0.7, 0.5], exposure: 1.05, spread: 1.1 },
  };
})());
