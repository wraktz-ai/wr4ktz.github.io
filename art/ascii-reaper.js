/* "Reaper" — A dense monochrome engraving of a skull mandala wreathed in hands and foliage, re-rendered in the gallery's ASCII. */
ASCII.register('ascii-reaper', ASCII.videoDef({
  cols: 720, rows: 193, fps: 30, nframes: 318, src: 'art/ascii-reaper.bin?v=2', wide: true, still: 5.0,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.12, knee: 0.42, weights: [0.6, 0.9, 0.84, 0.64], exposure: 1.12, spread: 1.18 },
}));
