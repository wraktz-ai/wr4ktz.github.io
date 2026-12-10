/* "Night Corvette" — a white sports car prowling a dark lot, tail-lights burning, rebuilt frame by
   frame as colour ASCII. Drag across it to scrub through the shots. */
ASCII.register('car-corvette', ASCII.videoDef({
  cols: 260, rows: 73, fps: 60, nframes: 300, src: 'art/car-corvette.bin', wide: true, still: 1.6,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.05, knee: 0.44, weights: [0.55, 0.85, 0.74, 0.54], exposure: 1.12, spread: 1.16 },
}));
