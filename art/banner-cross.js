/* "Cross" — Two hands reaching toward a gleaming cross in the style of Michelangelo's Creation of Adam, rebuilt in true-colour ASCII. Source clip: @yourcopiumdealer on TikTok. */
ASCII.register('banner-cross', ASCII.videoDef({
  cols: 280, rows: 79, fps: 30, nframes: 300, src: 'art/banner-cross.bin', wide: true, still: 6.0,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.12, knee: 0.42, weights: [0.6, 0.9, 0.84, 0.64], exposure: 1.12, spread: 1.18 },
}));
