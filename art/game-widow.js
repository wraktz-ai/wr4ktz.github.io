/* "Overwatch · Widowmaker" — Widowmaker holding an overwatch on a snowbound map, a spectral wisp of
   light drifting past, rebuilt in true-colour ASCII at 60fps. Drag across it to scrub. */
ASCII.register('game-widow', ASCII.videoDef({
  cols: 300, rows: 56, fps: 60, nframes: 300, src: 'art/game-widow.bin', wide: true, still: 1.4,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.1, knee: 0.42, weights: [0.6, 0.9, 0.82, 0.66], exposure: 1.14, spread: 1.22 },
}));
