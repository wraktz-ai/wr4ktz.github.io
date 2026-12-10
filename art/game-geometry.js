/* "Geometry Dash" — a neon obstacle run, a glowing boss face and spikes strobing past, cropped to the
   gameplay and rebuilt frame by frame in true-colour ASCII. Drag across the clip to scrub the level. */
ASCII.register('game-geometry', ASCII.videoDef({
  cols: 190, rows: 76, fps: 10, nframes: 80, src: 'art/game-geometry.bin', wide: true, still: 3.0,
  hint: 'drag to scrub the run',
  bloom: { strength: 1.12, knee: 0.42, weights: [0.5, 0.85, 0.8, 0.6], exposure: 1.1, spread: 1.18 },
}));
