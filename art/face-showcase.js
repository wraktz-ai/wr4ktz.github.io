/* "Roblox · Showcase" — a reel of classic avatar faces: fanged green grin, star-eyed beam, glowing green
   eyes, a red-star glare. Black line-art inverted so the outlines glow on black while the eyes and stars
   keep their colour. Drag across it to scrub the reel. */
ASCII.register('face-showcase', ASCII.videoDef({
  cols: 130, rows: 65, fps: 30, nframes: 487, src: 'art/face-showcase.bin', still: 2.0,
  hint: 'drag to scrub the reel',
  bloom: { strength: 1.15, knee: 0.4, weights: [0.6, 0.9, 0.85, 0.65], exposure: 1.15, spread: 1.2 },
}));
