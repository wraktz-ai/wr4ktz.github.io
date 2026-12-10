/* "Geometry Dash" — a neon obstacle run, a glowing boss face and spikes strobing past, cropped to the
   gameplay and rebuilt in true-colour ASCII at 60fps. Drag across the clip to scrub the level. */
ASCII.register('game-geometry', ASCII.videoDef({
  cols: 224, rows: 90, fps: 60, nframes: 300, src: 'art/game-geometry.bin', wide: true, still: 1.6,
  hint: 'drag to scrub the run',
  bloom: { strength: 1.38, knee: 0.34, weights: [0.6, 0.96, 0.92, 0.78], exposure: 1.26, spread: 1.36 },
}));
