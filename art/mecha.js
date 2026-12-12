/* "Mecha" — the head of a battle machine, visor burning behind a scanning line, vents and antenna
   catching the glow. Move your pointer and the eyes track you; tap for a power surge. */
ASCII.register('mecha', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 100, ROWS = 56, CX = COLS / 2, CY = ROWS / 2;

  function init(S) { S.t = 0; S.gx = 0; S.gy = 0; S.surge = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    const tgx = I.over ? clamp((I.nx - 0.5) * 2, -1, 1) : Math.sin(T * 0.6);
    const tgy = I.over ? clamp((I.ny - 0.5) * 2, -1, 1) : Math.sin(T * 0.4) * 0.5;
    S.gx = mix(S.gx, tgx, clamp(dt * 4)); S.gy = mix(S.gy, tgy, clamp(dt * 4));
    if (I.taps.length) S.surge = 1;
    S.surge = Math.max(0, S.surge - dt * 1.4);
    const glow = 0.7 + 0.3 * Math.sin(T * 3) + S.surge;

    // helmet outline (symmetric). width profile by row.
    const HW = 26, HT = 22;
    const widthAt = (dy) => {                                   // dy from top of head (0) to chin
      const k = dy / HT;
      if (k < 0.12) return HW * (0.5 + k * 3);                  // crown taper
      if (k < 0.72) return HW;                                  // main plates
      return HW * (1 - (k - 0.72) / 0.28 * 0.75);              // jaw narrowing
    };
    const top = CY - HT * 0.55;
    // armour fill with panel shading
    for (let dy = 0; dy <= HT; dy++) {
      const w = widthAt(dy), y = top + dy;
      for (let x = -w; x <= w; x++) {
        const edge = Math.abs(x) > w - 1.5;
        const panel = (Math.floor((x + CX) / 6) + Math.floor(y / 4)) % 2;
        const shade = clamp(0.3 + 0.25 * panel + 0.3 * (1 - Math.abs(x) / w));
        const metal = mix(40, 150, shade);
        g.set(CX + x, y, edge ? '#' : ramp(0.45 + shade * 0.4), metal, metal + 6, metal + 18, edge ? 5 : 2);
      }
    }
    // central crest + antenna
    for (let dy = -4; dy < 2; dy++) g.set(CX, top + dy, '|', 180, 190, 210, 6);
    g.set(CX, top - 4, '*', 120 + 130 * glow, 200 + 55 * glow, 255, 8);

    // the visor: a bright band across the upper face
    const vy = top + HT * 0.42, vw = HW * 0.82;
    for (let x = -vw; x <= vw; x++) {
      for (let dy = -2; dy <= 2; dy++) {
        const d = Math.abs(dy) / 2;
        const v = clamp((1 - d) * glow);
        g.set(CX + x, vy + dy, Math.abs(dy) < 1 ? '=' : ramp(0.3 + v * 0.5), 60 + 40 * v, 180 * v + 40, 255 * v, 6);
      }
    }
    // scanning line sweeping across the visor
    const scanX = Math.sin(T * 2) * vw;
    for (let dy = -2; dy <= 2; dy++) g.set(CX + scanX, vy + dy, '|', 220, 255, 255, 8);
    // the two eyes, tracking the pointer
    for (const side of [-1, 1]) {
      const ex = CX + side * vw * 0.55 + S.gx * 3, ey = vy + S.gy * 1.2;
      for (let dx = -1; dx <= 1; dx++) g.set(ex + dx, ey, dx === 0 ? '@' : '#', 180, 255, 255, 9);
      g.set(ex, ey, '@', 220 + 35 * S.surge, 255, 255, 9);
    }
    // cheek vents
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const y = top + HT * 0.66 + i, x = CX + side * (HW * 0.5);
      for (let k = 0; k < 5; k++) g.set(x + side * k, y, '-', 90, 96, 110, 4);
    }
    // mouth grille
    for (let x = -6; x <= 6; x++) for (let y = 0; y < 3; y++) g.set(CX + x, top + HT * 0.84 + y, x % 2 ? '|' : ' ', 70 + 10 * y, 76, 90, 4);

    // ambient rim glow
    for (let i = 0; i < 60; i++) { const a = h01(i, 3) * 6.28, r = 30 + h01(i, 7) * 6; if (h01(i, (T * 2 | 0)) > 0.5) g.set(CX + Math.cos(a) * r * 1.4, CY + Math.sin(a) * r * 0.7, '.', 40 * glow, 120 * glow, 200 * glow, 1); }
  }

  return { cols: COLS, rows: ROWS, still: 1.2, sim: true, frame, weight: 'bold',
    hint: 'move to make the eyes track you · tap to surge',
    bloom: { strength: 1.45, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.6], exposure: 1.12, spread: 1.25 } };
})());
