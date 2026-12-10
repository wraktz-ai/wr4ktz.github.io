/* "Geometry Rush" — a neon obstacle run, boss faces and gears strobing past, rebuilt frame by frame
   as colour ASCII. Drag down the clip to scrub through the level. */
ASCII.register('game-geometry', ASCII.videoDef({
  cols: 80, rows: 89, fps: 8, nframes: 72, src: 'art/game-geometry.bin', still: 3.0,
  hint: 'drag to scrub the run',
  bloom: { strength: 1.15, knee: 0.4, weights: [0.5, 0.85, 0.8, 0.6], exposure: 1.12, spread: 1.2 },
}));
