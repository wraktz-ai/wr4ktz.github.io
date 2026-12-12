/* "Ferris Wheel" — a lit wheel turning slowly against a dusk sky, gondolas swinging at the rim,
   bulbs chasing round the spokes, lights mirrored in the fairground below. Drag to spin it; tap to twinkle. */
ASCII.register('ferris-wheel', (() => {
  const { clamp, mix, h01 } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 104, ROWS = 56, CX = COLS / 2, CY = ROWS * 0.42, R = 21, CARS = 12;
  const HUES = [[255, 90, 120], [120, 200, 255], [255, 210, 110], [150, 255, 170], [220, 140, 255]];

  function init(S) { S.t = 0; S.ang = 0; S.vel = 0.5; S.lastx = null; S.spark = 0; }
  const plot = (g, x, y, ch, r, gg, b, z) => g.set(CX + x * 2, CY + y, ch, r, gg, b, z);

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    if (I.down && S.lastx != null) S.vel = mix(S.vel, (I.x - S.lastx) * 0.05 / Math.max(dt, 0.001), clamp(dt * 6));
    else S.vel = mix(S.vel, 0.5, clamp(dt * 1.5));
    S.lastx = I.down ? I.x : null;
    S.ang += S.vel * dt;
    if (I.taps.length) S.spark = 1;
    S.spark = Math.max(0, S.spark - dt * 1.5);
    const A = S.ang;

    // dusk sky gradient + a few stars
    for (let y = 0; y < ROWS - 6; y++) for (let x = 0; x < COLS; x++) {
      if (h01(x * 3 + 1, y * 5) > 0.994) g.set(x, y, '.', 180, 180, 210, 0);
    }

    // tower legs
    for (let k = -1; k <= 1; k += 2) {
      const bx = CX + k * R * 0.7 * 2, by = ROWS - 6;
      const steps = 20;
      for (let i = 0; i <= steps; i++) { const kk = i / steps; g.set(mix(CX, bx, kk), mix(CY, by, kk), '=', 120, 120, 140, 3); }
    }

    // spokes + rim
    for (let s = 0; s < CARS; s++) {
      const a = A + s / CARS * Math.PI * 2;
      const ex = Math.cos(a) * R, ey = Math.sin(a) * R;
      for (let i = 0; i <= 22; i++) { const k = i / 22; plot(g, ex * k, ey * k, '.', 90, 100, 130, 2); }
    }
    // rim bulbs chasing
    for (let i = 0; i < 96; i++) {
      const a = i / 96 * Math.PI * 2 + A;
      const chase = 0.4 + 0.6 * Math.max(0, Math.sin(i * 0.5 - T * 6));
      const tw = S.spark ? 1 : chase;
      plot(g, Math.cos(a) * R, Math.sin(a) * R, tw > 0.75 ? '*' : 'o', 255 * tw, 220 * tw + 20, 120 + 120 * tw, 6);
    }
    // hub
    plot(g, 0, 0, '@', 220, 220, 240, 7);

    // gondolas hang from the rim (swing with gravity)
    for (let s = 0; s < CARS; s++) {
      const a = A + s / CARS * Math.PI * 2;
      const rx = Math.cos(a) * R, ry = Math.sin(a) * R;
      const swing = Math.sin(T * 1.3 + s) * 0.25;
      const gx = rx + Math.sin(swing) * 2.2, gy = ry + 2.2;
      const hue = HUES[s % HUES.length];
      plot(g, gx, gy, '#', hue[0], hue[1], hue[2], 6);
      plot(g, gx - 0.5, gy, '[', hue[0] * 0.8, hue[1] * 0.8, hue[2] * 0.8, 6);
      plot(g, gx + 0.5, gy, ']', hue[0] * 0.8, hue[1] * 0.8, hue[2] * 0.8, 6);
      // thin hanger line to the rim
      plot(g, (rx + gx) / 2, (ry + gy) / 2, '|', 120, 120, 140, 3);
    }

    // ground + mirrored glow
    for (let x = 0; x < COLS; x++) {
      g.set(x, ROWS - 5, '_', 70, 74, 90, 2);
      for (let y = ROWS - 4; y < ROWS; y++) {
        const shimmer = 0.3 + 0.3 * Math.sin(x * 0.3 + T * 3);
        if (h01(x, y * 2) > 0.7) g.set(x, y, '.', 120 * shimmer + 20, 90 * shimmer + 20, 150 * shimmer + 20, 1);
      }
    }
  }

  return { cols: COLS, rows: ROWS, still: 2.4, sim: true, frame, weight: 'bold',
    hint: 'drag to spin the wheel · tap to twinkle',
    bloom: { strength: 1.5, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.6], exposure: 1.12, spread: 1.3 } };
})());
