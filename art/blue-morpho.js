/* "Blue Morpho" — an iridescent butterfly drawn in light, its wings opening and closing while
   particles shimmer across them. Move the pointer to hurry its flutter; tap to startle it. */
ASCII.register('blue-morpho', (() => {
  const { clamp, rng, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 150, ROWS = 106;
  const CX = COLS / 2, CY = ROWS * 0.5;
  const N = 3100;
  const r = rng(72);

  // right-wing silhouette: a forewing lobe (swept up-out) + a hindwing lobe (down).
  const FORE = { cx: 24, cy: -11, ax: 25, ay: 17, rot: -0.38 };
  const HIND = { cx: 15, cy: 17, ax: 18, ay: 16, rot: 0.26 };
  function inLobe(L, x, y) {
    const dx = x - L.cx, dy = y - L.cy, cs = Math.cos(L.rot), sn = Math.sin(L.rot);
    const u = (dx * cs + dy * sn) / L.ax, v = (-dx * sn + dy * cs) / L.ay;
    return u * u + v * v <= 1;
  }
  // sample points inside the right wings by rejection, mirror for the left
  const pts = [];
  const BX = 54, BY = 40;
  function sampleSide(side) {
    let got = 0, guard = 0;
    while (got < N / 2 && guard < N * 40) {
      guard++;
      const lx = r() * BX, ly = (r() - 0.5) * 2 * BY;
      const fore = inLobe(FORE, lx, ly), hind = !fore && inLobe(HIND, lx, ly);
      if (!fore && !hind) continue;
      const edge = clamp(Math.hypot(lx - 7, ly) / 46);      // 0 near body .. 1 at rim
      const ring = fore ? Math.hypot((lx - FORE.cx) / FORE.ax, (ly - FORE.cy) / FORE.ay)
                        : Math.hypot((lx - HIND.cx) / HIND.ax, (ly - HIND.cy) / HIND.ay);
      pts.push({ lx: lx * side, ly, side, fore, edge, ring, seed: r(), ph: r() * 6.2832, spark: r() < 0.10 });
      got++;
    }
  }
  sampleSide(1); sampleSide(-1);
  // slim body (head + thorax + tapering abdomen)
  const body = [];
  for (let k = 0; k < 150; k++) body.push({ y: -24 + 50 * (k / 150), seed: r() });

  function wingColor(edge, ring, tw) {
    // bright morpho blue: luminous cobalt core -> electric blue -> pale cyan rim
    const f = clamp(edge * 1.1);
    return [52 + f * 130 + tw * 38, 158 + f * 78 + tw * 34, 240 + f * 15];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.ex == null) S.ex = 0;
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    for (const _ of I.taps) S.ex = 1;
    S.ex = Math.max(0, S.ex - dt * 0.6);
    const speed = 1.9 + 2.4 * S.ex + (I.over ? 1.4 : 0);
    S.ph = (S.ph || 0) + dt * speed;
    const flap = S.ph;
    const open = 0.5 + 0.5 * (0.5 - 0.5 * Math.cos(flap));     // 0=folded .. 1=open, eased
    const openAmt = 0.34 + 0.66 * open;
    const bob = Math.sin(flap) * 1.6;
    const tilt = (1 - open) * 0.5;                              // wings rise when folding

    for (const p of pts) {
      const fold = openAmt;
      let x = CX + p.lx * fold;
      let y = CY + p.ly + bob - Math.abs(p.lx) * tilt * 0.08;
      // shimmer drift
      x += Math.sin(t * 2.4 + p.ph) * 0.4;
      y += Math.cos(t * 2.0 + p.ph) * 0.4;
      const tw = 0.5 + 0.5 * Math.sin(t * 5 + p.ph);
      let b = (0.8 + 0.2 * tw) * (0.84 + 0.16 * (1 - p.edge));
      // dark veins: thin radial bands
      const vein = Math.abs(Math.sin((p.ring) * 7.5 + (p.fore ? 0 : 1.5)));
      if (vein < 0.13) b *= 0.55;
      let col = wingColor(p.edge, p.ring, tw);
      let ch = ramp(0.4 + 0.5 * (1 - p.edge) + tw * 0.08);
      const hot = p.spark && tw > 0.5;
      if (hot) { col = [235, 245, 255]; b = 0.95 * (0.6 + 0.4 * tw); }
      g.set(x, y, hot ? '*' : ch, col[0] * b, col[1] * b, col[2] * b, p.fore ? 2 : 1);
    }
    // slim body: blue head, gold thorax/abdomen tapering to a point
    for (const bp of body) {
      const tw = 0.6 + 0.4 * Math.sin(t * 4 + bp.seed * 6);
      const bb = 0.72 + 0.28 * tw;
      const yy = CY + bp.y + bob * 0.6;
      const head = bp.y < -17, thorax = bp.y >= -17 && bp.y < -2;
      const col = head ? [150, 180, 255] : [206, 168, 86];
      g.set(CX, yy, '█', col[0] * bb, col[1] * bb, col[2] * bb, 5);
      if (thorax) { g.set(CX - 1, yy, ramp(0.55), col[0] * bb * 0.5, col[1] * bb * 0.5, col[2] * bb * 0.5, 4); g.set(CX + 1, yy, ramp(0.55), col[0] * bb * 0.5, col[1] * bb * 0.5, col[2] * bb * 0.5, 4); }
    }
    // antennae
    for (let k = 0; k < 10; k++) { const a = k / 10; g.set(CX - 2 - a * 6 - Math.sin(flap) * 1.5, CY - 26 - a * 8, '·', 230, 200, 120, 4); g.set(CX + 2 + a * 6 + Math.sin(flap) * 1.5, CY - 26 - a * 8, '·', 230, 200, 120, 4); }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 1.2, sim: true, frame, weight: 'bold', wide: true,
    hint: 'move to hurry the flutter · tap to startle it',
    bloom: { strength: 1.0, knee: 0.42, weights: [0.5, 0.85, 0.7, 0.5], exposure: 1.05, spread: 1.1 },
  };
})());
