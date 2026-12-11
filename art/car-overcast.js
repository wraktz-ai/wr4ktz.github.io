/* "Overcast Vette" — a C5 Corvette alone on an open lot under a flat grey winter sky, bare trees
   on the horizon, tail-lights burning through the dusk, rebuilt frame by frame as colour ASCII.
   Drag across it to scrub through the shots. */
ASCII.register('car-overcast', ASCII.videoDef({
  cols: 560, rows: 158, fps: 30, nframes: 366, src: 'art/car-overcast.bin', wide: true, still: 8.15,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.05, knee: 0.44, weights: [0.55, 0.85, 0.74, 0.54], exposure: 1.12, spread: 1.16 },
}));
