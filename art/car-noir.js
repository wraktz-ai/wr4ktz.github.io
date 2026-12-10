/* "Corvette · Fallen" — a black Corvette with white tribal graphics resting among drifting red autumn
   leaves, rebuilt wide in true-colour ASCII. Drag across it to scrub the clip. */
ASCII.register('car-noir', ASCII.videoDef({
  cols: 300, rows: 67, fps: 30, nframes: 216, src: 'art/car-noir.bin', wide: true, still: 2.0,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.1, knee: 0.42, weights: [0.6, 0.88, 0.8, 0.62], exposure: 1.12, spread: 1.18 },
}));
