/* "Donut" — the classic spinning ASCII torus, in color.
   Drag to tumble it by hand (with momentum); let go and it keeps spinning.
   The light follows your pointer, so you can rake it across the surface. */
ASCII.register('donut', (() => {
  const { clamp, mix } = ASCII.util;
  const ramp = ASCII.ramp;
  const COLS = 100, ROWS = 46, A = 0.5, LOOP = 12;
  const R1 = 1.0, R2 = 2.0, D = 5.2, K1 = ROWS * D * 0.42;   // tube / ring radii, camera distance, screen scale
  const CX = COLS / 2, CY = ROWS / 2;
  const zbuf = new Float32Array(COLS * ROWS);

  function frame(t, g, I = ASCII.newInput(), S = {}) {
    // --- interaction: drag tumbles (momentum), idle auto-spins; the pointer is the light
    S.ax ??= 0.3; S.az ??= 0; S.vx ??= 0; S.vz ??= 0.9;
    if (I.down) {
      const wz = I.dx * 0.03, wx = -I.dy * 0.03;
      S.az += wz; S.ax += wx; S.vz = wz / I.dt; S.vx = wx / I.dt;
    } else {
      S.az += S.vz * I.dt; S.ax += S.vx * I.dt;
      S.vz *= Math.pow(0.4, I.dt); S.vx *= Math.pow(0.4, I.dt);
      if (Math.abs(S.vz) < 0.9) S.vz = mix(S.vz, 0.9, 1 - Math.pow(0.2, I.dt));   // ease back to a gentle drift
      S.vx = mix(S.vx, 0, 1 - Math.pow(0.2, I.dt));
    }
    const A2 = S.ax, B2 = S.az;
    const cA = Math.cos(A2), sA = Math.sin(A2), cB = Math.cos(B2), sB = Math.sin(B2);

    // light direction: toward the pointer, else over the shoulder
    let lx = 0, ly = 0.55, lz = -0.84;
    if (I.over && I.x >= 0) { lx = (I.nx - 0.5) * 1.8; ly = -(I.ny - 0.5) * 1.8; lz = -0.7; }
    const ll = Math.hypot(lx, ly, lz); lx /= ll; ly /= ll; lz /= ll;

    zbuf.fill(0);
    const dth = 0.055, dph = 0.016;
    for (let th = 0; th < 6.283; th += dth) {
      const ct = Math.cos(th), st = Math.sin(th), cx = R2 + R1 * ct;
      for (let ph = 0; ph < 6.283; ph += dph) {
        const cf = Math.cos(ph), sf = Math.sin(ph);
        // point on torus, then tumble (rot X by A, rot Y by B)
        let px = cx * cf, py = R1 * st, pz = -cx * sf;
        let y1 = py * cA - pz * sA, z1 = py * sA + pz * cA;
        let x2 = px * cB + z1 * sB, z2 = -px * sB + z1 * cB;
        const ooz = 1 / (z2 + D);
        const sx = CX + (K1 * A) * ooz * x2, sy = CY - K1 * ooz * y1;
        const xi = sx | 0, yi = sy | 0;
        if (xi < 0 || yi < 0 || xi >= COLS || yi >= ROWS) continue;
        const i = yi * COLS + xi;
        if (ooz <= zbuf[i]) continue;
        // normal, tumbled the same way
        let nx = ct * cf, ny = st, nz = -ct * sf;
        let ny1 = ny * cA - nz * sA, nz1 = ny * sA + nz * cA;
        let nx2 = nx * cB + nz1 * sB, nz2 = -nx * sB + nz1 * cB;
        const L = nx2 * lx + ny1 * ly + nz2 * lz;
        if (L <= 0) continue;
        zbuf[i] = ooz;
        const spec = Math.pow(L, 7) * 0.8;
        const lum = clamp(0.1 + 0.9 * L);
        // warm gold body, white-hot specular
        const R = mix(70, 255, lum) + spec * 180;
        const G = mix(24, 205, lum) + spec * 185;
        const B = mix(6, 70, lum * lum) + spec * 190;
        g.setI(i, ramp(clamp(lum * 0.9 + spec)), R, G, B);
      }
    }
  }

  return { cols: COLS, rows: ROWS, loop: LOOP, still: 0, frame, weight: 'bold', hint: 'drag to tumble · move to rake the light',
    bloom: { strength: 1.3, knee: 0.35, weights: [0.6, 0.9, 0.9, 0.7], exposure: 1.05, spread: 1.2 } };
})());
