/* "Twister" — the demoscene favourite: a square column endlessly twisting about its own axis,
   its four faces catching the light in turn. Move to change the twist; tap to recolour. */
ASCII.register('twister', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 96, ROWS = 98, A = 0.5;
  const CX = COLS / 2, R = (COLS * A) * 0.42;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.hoff ??= 0; S.tw ??= 0.13;
    for (const _ of I.taps) S.hoff += 1.4;
    S.tw += (((I.over ? 0.04 + I.ny * 0.22 : 0.13)) - S.tw) * 0.05;
    const base = t * 1.5;
    for (let y = 0; y < ROWS; y++) {
      const a = base + y * S.tw;
      const pulse = R * (0.82 + 0.18 * Math.sin(y * 0.08 - t));
      const faces = [];
      for (let k = 0; k < 4; k++) {
        const a0 = a + k * 1.5708, a1 = a + (k + 1) * 1.5708;
        faces.push({ x0: CX + Math.cos(a0) * pulse, x1: CX + Math.cos(a1) * pulse, z: (Math.sin(a0) + Math.sin(a1)) * 0.5, k });
      }
      faces.sort((p, q) => p.z - q.z);                        // back to front
      for (const f of faces) {
        const xa = Math.max(0, Math.floor(Math.min(f.x0, f.x1))), xb = Math.min(COLS - 1, Math.ceil(Math.max(f.x0, f.x1)));
        const hue = f.k * 1.5 + S.hoff + y * 0.015;
        const shade = 0.35 + clamp(f.z * 0.5 + 0.5) * 0.75;
        const R0 = (0.5 + 0.5 * Math.sin(hue)) * 255 * shade, G0 = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255 * shade, B0 = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255 * shade;
        for (let x = xa; x <= xb; x++) g.set(x, y, ramp(0.3 + shade * 0.6), R0, G0, B0, f.z);
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, frame, weight: 'bold',
    hint: 'move to change the twist · tap to recolour',
    bloom: { strength: 1.15, knee: 0.38, weights: [0.55, 0.85, 0.75, 0.55], exposure: 1.05, spread: 1.15 },
  };
})());
