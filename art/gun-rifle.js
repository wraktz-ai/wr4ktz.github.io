/* "Full Auto" — a carbine in profile: hold-down fire, the bolt hammers back and forth, the muzzle
   roars a near-constant flash and a stream of hot brass arcs from the port. Rips on its own in
   bursts; tap to fire a burst, move to aim. */
ASCII.register('gun-rifle', (() => {
  const { clamp, rng } = ASCII.util;
  const COLS = 96, ROWS = 26;
  const OX = 4, OY = 7;
  const r = rng(23);
  // key: = barrel  # receiver  ^ sight  o port  b bolt/charging handle  - rail  H handguard
  //   ( guard  T trigger  % grip  _ mag  s stock  v vent
  const T = [
    '          ^                                                                        ',
    '        ##b##=================HvHvHvHvHvHvHvHv================================       ',
    '  ssssss#####o#####=================HvHvHvHvHvHv=============================        ',
    '  ssssss############o##############################========================         ',
    '  ssssss#######################----------------------                               ',
    '  sssssss######------((((T((---                                                     ',
    '   ssssss  %%%%%%  ((((((((                                                          ',
    '           %%*%%%%  __                                                               ',
    '           %%%*%%%  ____                                                             ',
    '            %%%*%%  _||_                                                             ',
    '            %%%%%%  _||_                                                             ',
    '                    _||_                                                             ',
    '                    _||_                                                             ',
    '                    |__|                                                             ',
  ];
  const cells = [];
  let MX = 0, MY = 0, PORTX = 0, PORTY = 0, BX = 0, BY = 0;
  for (let y = 0; y < T.length; y++) for (let x = 0; x < T[y].length; x++) {
    const m = T[y][x]; if (m === ' ') continue;
    const recip = m === 'b';
    cells.push({ x, y, m, recip });
    if (m === '=' && x > MX) { MX = x; MY = y; }
    if (m === 'o' && y <= 2) { PORTX = x; PORTY = y; }
    if (m === 'b') { BX = x; BY = y; }
  }
  const H = T.length;
  function mat(m, top, gl) {
    let c, ch;
    switch (m) {
      case '=': c = [100, 106, 120]; ch = '█'; break;
      case '#': c = [58, 62, 72]; ch = '█'; break;      // polymer receiver, matte
      case '^': c = [54, 60, 70]; ch = '▀'; break;
      case 'o': c = [26, 29, 36]; ch = '●'; break;
      case 'b': c = [120, 128, 142]; ch = '█'; break;   // charging handle, steel
      case '-': c = [48, 51, 60]; ch = '█'; break;
      case 'H': c = [70, 74, 86]; ch = '█'; break;      // handguard
      case 'v': c = [30, 33, 40]; ch = '─'; break;      // vent slots
      case '(': c = [52, 55, 64]; ch = '█'; break;
      case 'T': c = [36, 39, 48]; ch = '▐'; break;
      case '%': c = [44, 46, 56]; ch = '▓'; break;
      case '*': c = [26, 28, 36]; ch = '▒'; break;
      case '_': c = [50, 53, 62]; ch = '▄'; break;      // magazine
      case '|': c = [40, 43, 52]; ch = '█'; break;
      case 's': c = [46, 48, 58]; ch = '█'; break;      // stock
      default: c = [100, 100, 110]; ch = '█';
    }
    const lit = 0.72 + 0.26 * top + gl * 0.5;
    return [ch, clamp(c[0] * lit, 0, 255), clamp(c[1] * lit, 0, 255), clamp(c[2] * lit, 0, 255)];
  }

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    if (!S.cases) { S.cases = []; S.smoke = []; S.burst = -9; S.next = 0.8; S.cyc = 0; S.lastShot = -9; }
    const dt = Math.min(I.dt || 1 / 30, 0.05);
    const aim = I.over ? (I.ny - 0.5) * 2.6 : 0;
    // burst scheduling: a burst lasts ~0.5-0.9s of full-auto, then a pause
    for (const _ of I.taps) { S.burst = t; S.burstLen = 0.5 + r() * 0.4; }
    if (t - S.burst > S.next) { S.burst = t; S.burstLen = 0.5 + r() * 0.5; S.next = (S.burstLen) + 0.6 + r() * 1.1; }
    const inBurst = (t - S.burst) < (S.burstLen || 0.6);
    // cyclic rate ~12 rounds/s while firing
    if (inBurst && t - S.lastShot > 1 / 12) {
      S.lastShot = t;
      S.cases.push({ x: OX + PORTX, y: OY + PORTY, vx: 9 + r() * 5, vy: -13 - r() * 4, rot: r() * 6, t: 0 });
      S.smoke.push({ x: OX + MX + 3, y: OY + MY, vx: 4 + r() * 3, vy: -0.5 + r() * 2 - 0.5, t: 0, s: r() });
    }
    const sinceShot = t - S.lastShot;
    // bolt reciprocation while in burst — fast saw
    const boltPhase = inBurst ? Math.abs(Math.sin((t - S.burst) * 38)) : Math.max(0, Math.exp(-sinceShot * 10));
    const boltDx = -boltPhase * 4;
    const kick = inBurst ? (Math.sin(t * 70) * 0.5 + 0.5) * 0.7 * Math.exp(-sinceShot * 3) : Math.exp(-sinceShot * 12) * Math.sin(Math.min(sinceShot, 0.2) * 40);
    const rise = kick * 0.9 + aim + (inBurst ? 0.4 : 0);
    const recoilX = (inBurst ? boltPhase * 0.8 : 0);
    const gleam = (px, py) => { const ph = ((px + py * 0.5) - (t * 11 % 100)); return Math.exp(-ph * ph / 7) * 0.4; };

    for (const cl of cells) {
      const dx = cl.recip ? boltDx : 0;
      const x = OX + cl.x + dx + recoilX;
      const y = OY + cl.y + rise;
      const top = 1 - cl.y / H;
      const [ch, R_, G_, B_] = mat(cl.m, top, gleam(cl.x, cl.y));
      g.set(x, y, ch, R_, G_, B_, cl.recip ? 3 : 2);
    }

    // sustained muzzle flash during burst, flickering per shot
    const mx = OX + MX + 2, my = OY + MY + rise;
    const flashLife = Math.max(0, 1 - sinceShot / 0.07);
    if (inBurst || flashLife > 0) {
      const f = inBurst ? (0.55 + flashLife * 0.45) : flashLife;
      const N = Math.round(30 * f);
      for (let i = 0; i < N; i++) {
        const a = (r() - 0.5) * 1.0, len = (1 + r() * 10) * f;
        const x = mx + Math.cos(a) * len * 1.8, y = my + Math.sin(a) * len;
        const b = (1 - len / 11) * f;
        g.set(x, y, len < 2 ? '█' : (r() < 0.5 ? '*' : '+'), 255 * b, (210 + r() * 40) * b, 120 * b, 6);
      }
      for (let i = 0; i < 6; i++) g.set(mx + i, my, '═', 255, 236 * f, 150 * f, 6);
    }
    for (const s of S.smoke) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy -= 2 * dt; s.vx *= 0.96; const a = clamp(1 - s.t / 1.0); if (a <= 0.02) continue; const b = a * (0.4 + s.s * 0.3); g.set(s.x, s.y, s.s > 0.5 ? '·' : '░', 150 * b, 150 * b, 160 * b, 1); }
    S.smoke = S.smoke.filter((s) => s.t < 1.0);
    for (const c of S.cases) { c.t += dt; c.vy += 36 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.rot += dt * 16; if (c.y > ROWS + 2) continue; const sp = 0.6 + 0.4 * Math.sin(c.rot); g.set(c.x, c.y, sp > 0.8 ? '═' : '■', 220, 180 + 30 * sp, 90, 5); }
    S.cases = S.cases.filter((c) => c.y <= ROWS + 2);
  }

  return {
    cols: COLS, rows: ROWS, loop: 1e9, still: 0.9, sim: true, frame, weight: 'bold', wide: true,
    hint: 'tap to fire a burst · move to aim',
    bloom: { strength: 1.08, knee: 0.46, weights: [0.5, 0.85, 0.75, 0.55], exposure: 1.08, spread: 1.14 },
  };
})());
