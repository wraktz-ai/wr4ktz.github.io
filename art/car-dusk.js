/* "Violet Hour" — a sedan idling in a suburban driveway under a deep-violet dusk sky, a bare
   tree in silhouette, headlights burning. True-colour dithered ASCII at 60 fps. Drag to scrub. */
ASCII.register('car-dusk', ASCII.videoDef({
  cols: 180, rows: 160, fps: 60, nframes: 576, src: 'art/car-dusk.bin', still: 2.0,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.08, knee: 0.44, weights: [0.58, 0.86, 0.82, 0.64], exposure: 1.1, spread: 1.16 },
}));
