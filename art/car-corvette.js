/* "Night Corvette" — a white sports car prowling a dark lot, tail-lights burning, rebuilt frame by
   frame as colour ASCII. Drag across it to scrub through the shots. */
ASCII.register('car-corvette', ASCII.videoDef({
  cols: 150, rows: 42, fps: 9, nframes: 81, src: 'art/car-corvette.bin', wide: true, still: 3.2,
  hint: 'drag to scrub the clip',
  bloom: { strength: 0.92, knee: 0.48, weights: [0.5, 0.8, 0.7, 0.5], exposure: 1.06, spread: 1.05 },
}));
