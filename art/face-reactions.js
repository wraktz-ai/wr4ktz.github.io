/* "Roblox · Reactions" — a wide run of blocky faces firing off reactions: pink and blue blush, a dizzy
   stare, a red X-mark, green anger lines, a bared shout. Black line-art inverted so the outlines glow on
   black while the blush and marks keep their colour. Drag across it to scrub. */
ASCII.register('face-reactions', ASCII.videoDef({
  cols: 200, rows: 56, fps: 30, nframes: 270, src: 'art/face-reactions.bin', wide: true, still: 1.5,
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.15, knee: 0.4, weights: [0.6, 0.9, 0.85, 0.65], exposure: 1.15, spread: 1.2 },
}));
