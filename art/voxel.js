/* "Voxel Terrain" — the Comanche trick: a height-map ray-cast into rolling hills you fly over
   forever, water in the valleys and snow on the peaks. Move to bank left and right; tap to change
   the light. */
ASCII.register('voxel', (() => {
  const { clamp, mix, fbm } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 170, ROWS = 78, A = 0.5, CX = COLS / 2;
  const MW = 256, MH = 256, HSCALE = 44, WATER = 0.30;
  const Hw = new Float32Array(MW * MH), CR = new Float32Array(MW * MH), CG = new Float32Array(MW * MH), CB = new Float32Array(MW * MH);
  (() => {
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      let h = fbm(x * 0.028, y * 0.028, 5); h = Math.pow(clamp(h * 1.15), 1.35);
      const i = y * MW + x;
      let r, gc, b;
      if (h < WATER) { r = 28; gc = 95; b = 180; Hw[i] = WATER; }           // water (flat)
      else { Hw[i] = h;
        if (h < 0.38) { r = 198; gc = 172; b = 110; }                       // sand
        else if (h < 0.62) { const k = (h - 0.38) / 0.24; r = mix(60, 40, k); gc = mix(182, 128, k); b = mix(62, 52, k); } // grass
        else if (h < 0.82) { const k = (h - 0.62) / 0.2; r = mix(128, 104, k); gc = mix(100, 88, k); b = mix(74, 78, k); } // rock
        else { r = 240; gc = 244; b = 255; }                                // snow
      }
      // bake a little diffuse from the slope (x gradient)
      CR[i] = r; CG[i] = gc; CB[i] = b;
    }
  })();
  const SKY = [
    { top: [8, 10, 26], haze: [120, 150, 200], light: 1.0 },   // day
    { top: [40, 14, 30], haze: [230, 130, 70], light: 0.95 },  // sunset
    { top: [2, 3, 10], haze: [30, 40, 70], light: 0.7 },       // night
  ];

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.sky ??= 0; S.bank ??= 0;
    for (const _ of I.taps) S.sky = (S.sky + 1) % SKY.length;
    S.bank += (((I.over ? (I.nx - 0.5) * 2 : 0)) - S.bank) * 0.05;
    const sky = SKY[S.sky], horizon = ROWS * 0.4, camH = 48;
    const camx = 128 + Math.sin(t * 0.07) * 24, camy = t * 16;
    // sky gradient
    for (let y = 0; y < horizon; y++) {
      const k = y / horizon, R = mix(sky.top[0], sky.haze[0], k * k), G = mix(sky.top[1], sky.haze[1], k * k), B = mix(sky.top[2], sky.haze[2], k * k);
      const v = 0.5 + k * 0.5;
      for (let x = 0; x < COLS; x++) g.set(x, y, ramp(0.2 + k * 0.4), R, G, B, -5);
    }
    const ZFAR = 150;
    for (let sx = 0; sx < COLS; sx++) {
      let yBuf = ROWS;
      const dirx = (sx - CX) / CX * 0.55 + S.bank;
      let z = 1, dz = 1;
      while (z < ZFAR && yBuf > horizon) {
        const px = camx + dirx * z, py = camy + z;
        const mi = (((py | 0) % MH + MH) % MH) * MW + (((px | 0) % MW + MW) % MW);
        const projY = (horizon + (camH - Hw[mi] * HSCALE) / z * 120) | 0;
        if (projY < yBuf) {
          const fog = clamp((z - 15) / (ZFAR - 15)), fc = fog * 0.62;
          const li = sky.light;
          const R = mix(CR[mi] * li, sky.haze[0], fc), G = mix(CG[mi] * li, sky.haze[1], fc), B = mix(CB[mi] * li, sky.haze[2], fc);
          const v = clamp(0.58 + (1 - fog) * 0.42);
          const yTop = Math.max(projY, (horizon | 0));
          for (let y = yTop; y < yBuf; y++) g.set(sx, y, ramp(0.35 + v * 0.5), R, G, B, 0);
          yBuf = projY;
        }
        z += dz; dz *= 1.02;
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to bank · tap to change the light',
    bloom: { strength: 0.9, knee: 0.5, weights: [0.4, 0.6, 0.5, 0.4], exposure: 0.98, spread: 1.0 },
  };
})());
