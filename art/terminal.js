/* "Terminal" — a console alive with scrolling logs, hex dumps, filling progress bars
   and a blinking cursor typing the next command.
   Tap to run a command and watch it break through. */
ASCII.register('terminal', (() => {
  const { rng, clamp } = ASCII.util;
  const COLS = 148, ROWS = 62, A = 0.5;
  const r = rng(1337);
  const G = [120, 255, 150], DIM = [40, 140, 70], CY = [120, 220, 255], AMB = [255, 200, 90], RED = [255, 90, 90];
  const hex = (n) => Array.from({ length: n }, () => '0123456789ABCDEF'[(r() * 16) | 0]).join('');
  const CMDS = ['scan --range 10.0.0.0/16', 'trace route 0x7FEE', 'decrypt block', 'spawn daemon', 'map topology', 'probe port 443', 'sync keyring', 'compile kernel'];
  const text = (g, x, y, s, c, z = 1) => { for (let i = 0; i < s.length; i++) if (x + i >= 0 && x + i < COLS) g.set(x + i, y, s[i], c[0], c[1], c[2], z); };

  function gen() {
    const k = r();
    if (k < 0.3) return { s: '  ' + hex(4) + '  ' + hex(8) + ' ' + hex(8) + ' ' + hex(8) + '  ' + hex(4), c: DIM };
    if (k < 0.45) { const n = (r() * 100) | 0; const f = Math.min(10, (n / 10) | 0); return { s: `[${'#'.repeat(f)}${'-'.repeat(10 - f)}] ${n}%  ${['linking', 'reading', 'patching', 'routing'][(r() * 4) | 0]}`, c: n > 90 ? G : CY }; }
    if (k < 0.6) return { s: '[ OK ] ' + ['module', 'socket', 'handshake', 'payload', 'tunnel'][(r() * 5) | 0] + ' ' + hex(3), c: G };
    if (k < 0.72) return { s: '> node ' + hex(2) + ' :: ' + ['online', 'ack', 'synced', 'listening'][(r() * 4) | 0], c: DIM };
    if (k < 0.8) return { s: '!! warn 0x' + hex(4) + ' retry', c: AMB };
    return { s: '$ ' + CMDS[(r() * CMDS.length) | 0], c: G };
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    S.lines ??= Array.from({ length: ROWS - 2 }, gen); S.acc ??= 0; S.type ??= ''; S.cmd ??= CMDS[0]; S.ci ??= 0; S.banner ??= -9;
    const dt = Math.min(I.dt, 0.05);
    for (const _ of I.taps) { S.banner = t; S.lines.push({ s: '$ ' + S.cmd, c: G }, { s: '>>> ACCESS GRANTED', c: G }); }
    // scroll feed
    S.acc += dt; if (S.acc > 0.1) { S.acc = 0; S.lines.push(gen()); }
    while (S.lines.length > ROWS - 2) S.lines.shift();
    // type the next command char by char
    S.ci += dt * 14;
    if (S.ci >= S.cmd.length + 8) { S.ci = 0; S.cmd = CMDS[(r() * CMDS.length) | 0]; }
    S.type = S.cmd.slice(0, Math.min(S.cmd.length, S.ci | 0));

    // faint background scanlines
    for (let y = 0; y < ROWS; y++) if (y % 2) for (let x = 0; x < COLS; x++) g.setI(y * COLS + x, ASCII.gi('·'), 6, 20, 12);
    // top bar
    text(g, 1, 0, '┌─ wr4ktz@void ' + '─'.repeat(COLS - 26) + ' [secure] ─┐', DIM, 2);
    // the feed
    for (let i = 0; i < S.lines.length; i++) { const L = S.lines[i]; text(g, 2, i + 1, L.s, L.c, 2); }
    // prompt line with cursor
    const py = ROWS - 1;
    text(g, 2, py, '$ ' + S.type, G, 3);
    if (Math.sin(t * 6) > 0) g.set(2 + 2 + S.type.length, py, '█', G[0], G[1], G[2], 3);
    // ACCESS GRANTED banner flash
    if (t - S.banner < 1.1) { const f = 1 - (t - S.banner) / 1.1; const msg = ' ACCESS GRANTED '; const bx = (COLS - msg.length) / 2 | 0, by = ROWS / 2 | 0; for (let dx = -1; dx < msg.length + 1; dx++) for (let dy = -1; dy <= 1; dy++) g.set(bx + dx, by + dy, dx < 0 || dx >= msg.length ? '█' : (dy ? '─' : msg[dx]), G[0] * f + 20, G[1] * f, G[2] * f, 6); }
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 2, sim: true, wide: true, frame, weight: 'bold',
    hint: 'tap to run a command',
    bloom: { strength: 1.0, knee: 0.4, weights: [0.5, 0.7, 0.6, 0.4], exposure: 1.0, spread: 1.1 },
  };
})());
