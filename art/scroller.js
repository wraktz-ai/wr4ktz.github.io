/* "Scroller" — the bottom-border sine-scroller every demo signed off with, the wordmark and its
   greetings waving past in cycling colour. Move to change the wave; tap to recolour. */
ASCII.register('scroller', (() => {
  const { clamp } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 170, ROWS = 58, A = 0.5, CY = ROWS / 2;
  const F = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '11110', '10001', '10001', '10001', '11110'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '11110', '10000', '10000', '10000', '11111'], F: ['11111', '10000', '11110', '10000', '10000', '10000', '10000'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '01010'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  };
  const MSG = 'WR4KTZ   ASCII GALLERY   GREETINGS TO THE SCENE   DEMO FOREVER   ';
  const FS = 2, CW = 6, LW = CW * FS, TOTAL = MSG.length * LW;

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.scroll ??= 0; S.hoff ??= 0;
    for (const _ of I.taps) S.hoff += 1.4;
    const speed = I.over ? 10 + I.nx * 70 : 34, amp = (I.over ? 0.12 + I.ny * 0.3 : 0.3) * ROWS;
    S.scroll = (S.scroll + Math.min(I.dt, 0.05) * speed) % TOTAL;
    for (let li = 0; li < MSG.length; li++) {
      const glyph = F[MSG[li]] || F[' '];
      let x0 = li * LW - S.scroll; if (x0 < -LW) x0 += TOTAL; if (x0 > COLS) continue;
      for (let cx = 0; cx < 5; cx++) {
        const sxBase = x0 + cx * FS; if (sxBase < -FS || sxBase >= COLS) continue;
        const bob = Math.sin(sxBase * 0.09 - t * 2.4) * amp;
        const hue = li * 0.26 + cx * 0.08 + t * 0.9 + S.hoff;
        const R = (0.5 + 0.5 * Math.sin(hue)) * 255, G = (0.5 + 0.5 * Math.sin(hue + 2.1)) * 255, B = (0.5 + 0.5 * Math.sin(hue + 4.2)) * 255;
        for (let cy = 0; cy < 7; cy++) {
          if (glyph[cy][cx] !== '1') continue;
          for (let sy = 0; sy < FS; sy++) for (let sx = 0; sx < FS; sx++) {
            const X = Math.round(sxBase + sx), Y = Math.round(CY - 7 * FS / 2 + bob + cy * FS + sy);
            if (X < 0 || X >= COLS || Y < 0 || Y >= ROWS) continue;
            g.set(X, Y, '█', R, G, B, 1);
          }
        }
      }
    }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, wide: true, frame, weight: 'bold',
    hint: 'move to change the wave · tap to recolour',
    bloom: { strength: 1.3, knee: 0.34, weights: [0.6, 0.95, 0.85, 0.65], exposure: 1.1, spread: 1.3 },
  };
})());
