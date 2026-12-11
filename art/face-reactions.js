/* "Roblox · Reactions" — a wide run of blocky faces firing off reactions: pink and blue blush, a dizzy
   stare, a red X-mark, green anger lines, a bared shout, rebuilt in true-colour ASCII. Drag across it
   to scrub. */
ASCII.register('face-reactions', ASCII.videoDef({
  cols: 200, rows: 56, fps: 30, nframes: 270, src: 'art/face-reactions.bin?v=2', wide: true, still: 1.5,
  hint: 'drag to scrub the clip',
  bloom: { strength: 0.5, knee: 0.55, weights: [0.45, 0.62, 0.5, 0.36], exposure: 1.0, spread: 0.95 },
}));
