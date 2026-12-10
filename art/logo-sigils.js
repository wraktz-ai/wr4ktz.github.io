/* "Sigils" — a reel of stark marks (a folded cube, a yin-yang, a river, a molecule) flipping past,
   inverted to glow bright on black and rebuilt in ASCII at 60fps. Drag across it to scrub. */
ASCII.register('logo-sigils', ASCII.videoDef({
  cols: 240, rows: 68, fps: 60, nframes: 300, src: 'art/logo-sigils.bin', wide: true, still: 1.6,
  hint: 'drag to scrub the reel',
  bloom: { strength: 1.25, knee: 0.38, weights: [0.6, 0.92, 0.86, 0.68], exposure: 1.2, spread: 1.28 },
}));
