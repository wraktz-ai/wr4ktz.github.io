/* "i n j u r y" — a run through the Geometry Dash level, neon spikes and
   waveforms strobing past a lone cube, rebuilt in true-colour ASCII at 60fps.
   Drag across it to scrub. */
ASCII.register('game-injury', ASCII.videoDef({
  cols: 344, rows: 96, fps: 60, nframes: 2651, src: 'art/game-injury.bin', wide: true, still: 20.0,
  // phones: same full clip + timing on a lighter grid (43 MB in memory vs 87 MB, ~5.5 MB download)
  mobile: { cols: 240, rows: 68, src: 'art/game-injury-m.bin' },
  hint: 'drag to scrub the clip',
  bloom: { strength: 1.16, knee: 0.4, weights: [0.6, 0.92, 0.86, 0.66], exposure: 1.16, spread: 1.24 },
}));
