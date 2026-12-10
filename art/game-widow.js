/* "Cold Snap" — a sniper poised on a snowfield, a spectral butterfly of light drifting past,
   rebuilt frame by frame as colour ASCII. Drag across it to scrub. */
ASCII.register('game-widow', ASCII.videoDef({
  cols: 170, rows: 32, fps: 9, nframes: 68, src: 'art/game-widow.bin', wide: true, still: 2.2,
  hint: 'drag to scrub the clip',
  bloom: { strength: 0.95, knee: 0.46, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.05, spread: 1.08 },
}));
