/* "Blue Hour" — a snow-covered village road at dusk, lamp posts and peaked cabins fading into falling
   snow while two figures walk off into the blue, rebuilt in true-colour ASCII at 60fps. Drag across the
   frame to scrub the clip. */
ASCII.register('blue-hour', ASCII.videoDef({
  cols: 130, rows: 116, fps: 60, nframes: 549, src: 'art/blue-hour.bin', still: 3.0,
  hint: 'drag to scrub the clip',
  bloom: { strength: 0.9, knee: 0.46, weights: [0.55, 0.82, 0.72, 0.52], exposure: 1.06, spread: 1.12 },
}));
