/* "Equalizer" — a spectrum of bars dancing to a track you can't hear, peak caps hanging in the air,
   a glow pooling along the floor. Drag up/down to pump the levels; tap to drop a beat. */
ASCII.register('equalizer', (() => {
  const { clamp, mix, noise } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 120, ROWS = 50, N = 28;                        // bars
  const BW = Math.floor((COLS - 4) / N), FLOOR = ROWS - 4;

  function init(S) { S.t = 0; S.h = new Float32Array(N); S.peak = new Float32Array(N); S.gain = 1; S.beat = 0; }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (S.t == null) init(S);
    const dt = Math.min(I.dt, 0.1); S.t += dt; const T = S.t;
    S.gain = mix(S.gain, I.down ? clamp(1.6 - I.ny * 1.6) * 2.2 : 1, clamp(dt * 4));
    if (I.taps.length) S.beat = 1;
    S.beat = Math.max(0, S.beat - dt * 2.2);

    for (let i = 0; i < N; i++) {
      // layered oscillators per band: lows pulse slow and tall, highs flicker
      const band = i / (N - 1);
      const lo = Math.sin(T * (3 + band * 2) + i * 0.6);
      const hi = noise(i * 0.5, T * (4 + band * 6));
      const beat = S.beat * (1 - band * 0.5);
      let target = clamp((0.1 + 0.42 * Math.abs(lo) * (1 - band * 0.5) + 0.42 * hi * (0.3 + band) + beat) * S.gain);
      // spectrum envelope: lows sit taller, highs taper off
      target *= 0.5 + 0.5 * Math.cos(band * 2.2) ** 2;
      S.h[i] += (target - S.h[i]) * clamp(dt * (target > S.h[i] ? 16 : 6));
      S.peak[i] = Math.max(S.h[i], S.peak[i] - dt * 0.45);
    }

    for (let i = 0; i < N; i++) {
      const x0 = 2 + i * BW, h = S.h[i], top = Math.round(FLOOR - h * (FLOOR - 3));
      const peakY = Math.round(FLOOR - S.peak[i] * (FLOOR - 3));
      for (let y = FLOOR; y >= top; y--) {
        const f = (FLOOR - y) / Math.max(1, FLOOR - top);     // 0 bottom .. 1 top
        // green low → amber mid → red/pink high
        const r = mix(60, 255, clamp(f * 1.4)), gg = mix(255, 80, clamp(f * 1.3)), b = mix(120, 150, f);
        for (let dx = 0; dx < BW - 1; dx++) g.set(x0 + dx, y, f > 0.85 ? '#' : ramp(0.55 + 0.4 * f), r, gg, b, 4);
      }
      // hanging peak cap
      if (peakY < FLOOR) for (let dx = 0; dx < BW - 1; dx++) g.set(x0 + dx, peakY, '=', 220, 230, 255, 7);
      // floor reflection
      for (let dy = 1; dy <= 2; dy++) for (let dx = 0; dx < BW - 1; dx++)
        g.set(x0 + dx, FLOOR + dy, '.', mix(40, 120, h) / dy, mix(60, 100, h) / dy, 110 / dy, 1);
    }
    for (let x = 0; x < COLS; x++) g.set(x, FLOOR + 1, '_', 70, 80, 110, 2);
  }

  return { cols: COLS, rows: ROWS, still: 1.6, sim: true, frame, weight: 'bold',
    hint: 'drag to pump the levels · tap to drop a beat',
    bloom: { strength: 1.45, knee: 0.3, weights: [0.7, 1.0, 0.9, 0.6], exposure: 1.12, spread: 1.25 } };
})());
