/* "Ghoul" — a white-haired figure surfacing out of the dark, one eye burning crimson, rebuilt wide in
   true-colour ASCII on pure black. Drag across the frame to scrub the clip. */
ASCII.register('ghoul', ASCII.videoDef({
  cols: 720, rows: 144, fps: 30, nframes: 340, src: 'art/ghoul.bin?v=3', wide: true, still: 2.5,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.16, knee: 0.4, weights: [0.6, 0.92, 0.86, 0.66], exposure: 1.16, spread: 1.24 },
}));
