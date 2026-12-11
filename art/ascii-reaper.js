/* "Reaper" — A dense monochrome engraving of a skull mandala wreathed in hands and foliage, re-rendered in the gallery's ASCII. Source clip: @mt_7h2 on TikTok. */
ASCII.register('ascii-reaper', ASCII.videoDef({
  cols: 280, rows: 75, fps: 30, nframes: 357, src: 'art/ascii-reaper.bin', wide: true, still: 7.1,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.12, knee: 0.42, weights: [0.6, 0.9, 0.84, 0.64], exposure: 1.12, spread: 1.18 },
}));
