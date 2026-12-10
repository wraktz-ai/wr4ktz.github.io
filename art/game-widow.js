/* "Overwatch · Widowmaker" — Widowmaker holding an overwatch on a snowbound map, a spectral wisp of
   light drifting past, rebuilt frame by frame in true-colour ASCII. Drag across it to scrub. */
ASCII.register('game-widow', ASCII.videoDef({
  cols: 240, rows: 45, fps: 12, nframes: 84, src: 'art/game-widow.bin', wide: true, still: 2.5,
  hint: 'drag to scrub the clip',
  bloom: { strength: 0.85, knee: 0.5, weights: [0.5, 0.78, 0.68, 0.48], exposure: 1.0, spread: 1.05 },
}));
