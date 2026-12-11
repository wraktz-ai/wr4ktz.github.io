/* "Beam" — A column of light falling as a shimmering beam of characters, re-rendered in true-colour ASCII. Source clip: @textmode on TikTok. */
ASCII.register('ascii-beam', ASCII.videoDef({
  cols: 150, rows: 133, fps: 30, nframes: 215, src: 'art/ascii-beam.bin', still: 4.3,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.12, knee: 0.42, weights: [0.6, 0.9, 0.84, 0.64], exposure: 1.12, spread: 1.18 },
}));
