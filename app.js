/* wr4ktz ASCII gallery. Pieces live in art/manifest.json + art/<slug>.txt */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = '░▒▓█/\\|_-=+*#@%&$<>{}[]~^:;.';
  const rnd = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  $('#year').textContent = new Date().getFullYear();

  /* ---------- decode animation: random glyphs resolve into the art ---------- */
  const running = new WeakMap();
  function decode(el, text, { duration = 900, sweep = 0.55 } = {}) {
    if (reduced) { el.textContent = text; return Promise.resolve(); }
    cancelAnimationFrame(running.get(el));
    const chars = [...text];
    const lines = text.split('\n').length;
    const times = new Float32Array(chars.length);
    let row = 0;
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === '\n') { row++; continue; }
      times[i] = (row / Math.max(1, lines - 1)) * sweep * duration + Math.random() * (1 - sweep) * duration;
    }
    const out = chars.slice();
    return new Promise((done) => {
      const t0 = performance.now();
      const frame = (now) => {
        const t = now - t0;
        for (let i = 0; i < chars.length; i++) {
          const c = chars[i];
          if (c === '\n' || c === ' ') continue;
          out[i] = t >= times[i] ? c : (t >= times[i] - duration * 0.35 ? rnd() : ' ');
        }
        el.textContent = out.join('');
        if (t < duration) running.set(el, requestAnimationFrame(frame));
        else { el.textContent = text; done(); }
      };
      running.set(el, requestAnimationFrame(frame));
    });
  }

  /* ---------- hero ---------- */
  const banner = $('#banner');
  const bannerText = banner.textContent;
  decode(banner, bannerText, { duration: 1400, sweep: 0.3 });
  if (!reduced) setInterval(() => {
    banner.classList.remove('glitch'); void banner.offsetWidth; banner.classList.add('glitch');
  }, 7000);
  document.querySelectorAll('.reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 250 + i * 120));
  addEventListener('scroll', () => $('.nav').classList.toggle('scrolled', scrollY > 8), { passive: true });

  function countUp(el, to, ms = 1200) {
    if (reduced || !to) { el.textContent = to.toLocaleString(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * e).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- background: drifting glyph field ---------- */
  (function rain() {
    const c = $('#rain'), ctx = c.getContext('2d');
    let w, h, cols, drops, size = 16, last = 0;
    const resize = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      size = 16 * dpr; cols = Math.ceil(w / size);
      drops = Array.from({ length: cols }, () => ({ y: Math.random() * h, v: 0.3 + Math.random() * 0.9, a: Math.random() }));
      ctx.font = `${size * 0.8}px ui-monospace, monospace`;
    };
    resize(); addEventListener('resize', resize);
    const draw = (now) => {
      if (now - last > 50) {
        last = now;
        ctx.fillStyle = 'rgba(7,8,11,0.18)'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < cols; i++) {
          const d = drops[i];
          if (d.a < 0.55) continue; // sparse columns
          ctx.fillStyle = i % 3 ? 'rgba(129,140,248,0.22)' : 'rgba(94,234,212,0.22)';
          ctx.fillText(rnd(), i * size, d.y);
          d.y += size * d.v;
          if (d.y > h + size) { d.y = -size; d.a = Math.random(); }
        }
      }
      if (!document.hidden) requestAnimationFrame(draw);
    };
    if (reduced) return;
    requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  })();

  /* ---------- gallery ---------- */
  const grid = $('#grid'), empty = $('#empty');
  let pieces = [];

  async function load() {
    try {
      const r = await fetch('art/manifest.json', { cache: 'no-cache' });
      const m = await r.json();
      const list = m.pieces || [];
      const texts = await Promise.all(list.map((p) =>
        fetch(`art/${encodeURIComponent(p.slug)}.txt`, { cache: 'no-cache' }).then((r) => r.ok ? r.text() : '').catch(() => '')));
      pieces = list.map((p, i) => ({ ...p, order: i, art: texts[i].replace(/\r/g, '').replace(/^\n+|\s+$/g, '') }))
                  .filter((p) => p.art);
    } catch (e) { console.error(e); pieces = []; }

    countUp($('#stat-pieces'), pieces.length);
    countUp($('#stat-chars'), pieces.reduce((n, p) => n + p.art.replace(/\s/g, '').length, 0));
    const newest = [...pieces].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order)[0];
    $('#stat-latest').textContent = newest ? newest.title : '—';
    render();
    openFromHash();
  }

  function sorted() {
    const q = $('#search').value.trim().toLowerCase();
    const by = $('#sort').value;
    let l = pieces.filter((p) => !q || [p.title, p.description, ...(p.tags || [])].join(' ').toLowerCase().includes(q));
    const newer = (a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order;
    l.sort(by === 'az' ? (a, b) => a.title.localeCompare(b.title) : by === 'old' ? (a, b) => -newer(a, b) : newer);
    return l;
  }

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const card = e.target; io.unobserve(card);
    card.classList.add('in');
    const p = pieces.find((x) => x.slug === card.dataset.slug);
    if (p) decode($('pre', card), p.art, { duration: 1100 });
  }), { threshold: 0.15 });

  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  function fit(frame) {
    const pre = $('pre', frame);
    pre.style.transform = 'none';
    if (!pre.scrollWidth) return;
    const s = Math.min((frame.clientWidth - 32) / pre.scrollWidth, (frame.clientHeight - 32) / pre.scrollHeight, 1.6);
    pre.style.transform = `scale(${s})`;
  }

  function render() {
    io.disconnect(); ro.disconnect();
    empty.hidden = pieces.length > 0;
    const list = sorted();
    const newestSlug = [...pieces].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order)[0]?.slug;
    grid.innerHTML = pieces.length && !list.length ? '<p class="no-results">no pieces match that search</p>' : list.map((p, i) => `
      <article class="card" data-slug="${esc(p.slug)}" tabindex="0" role="button" aria-label="Open ${esc(p.title)}" style="transition-delay:${Math.min(i, 8) * 60}ms">
        <div class="card-in">
          ${p.slug === newestSlug && pieces.length > 1 ? '<span class="badge">NEW</span>' : ''}
          <div class="frame"><pre aria-hidden="true">${esc(p.art)}</pre></div>
          <div class="meta"><h3>${esc(p.title)}</h3><time datetime="${esc(p.date)}">${esc(fmtDate(p.date))}</time></div>
          ${p.tags?.length ? `<div class="tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
        </div>
      </article>`).join('');
    grid.querySelectorAll('.card').forEach((card) => {
      const frame = $('.frame', card); fit(frame); ro.observe(frame);
      io.observe(card);
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
      const open = () => openViewer(card.dataset.slug);
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }
  $('#search').addEventListener('input', render);
  $('#sort').addEventListener('change', render);

  /* ---------- viewer ---------- */
  const dlg = $('#viewer'), vArt = $('#v-art'), scan = $('.scan');
  let current = null, dlUrl = null;

  function play() {
    scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go');
    decode(vArt, current.art, { duration: 1400, sweep: 0.85 });
  }
  function sizeViewer() {
    vArt.style.fontSize = '14px';
    const stage = $('.v-stage');
    const s = Math.min(1.6, (stage.clientWidth - 56) / vArt.scrollWidth);
    vArt.style.fontSize = `${Math.max(6, 14 * s)}px`;
  }
  function openViewer(slug) {
    const p = pieces.find((x) => x.slug === slug);
    if (!p) return;
    current = p;
    $('#v-title').textContent = p.title;
    const lines = p.art.split('\n');
    $('#v-meta').textContent = [fmtDate(p.date), `${Math.max(...lines.map((l) => l.length))}×${lines.length}`, p.description].filter(Boolean).join(' · ');
    if (dlUrl) URL.revokeObjectURL(dlUrl);
    dlUrl = URL.createObjectURL(new Blob([p.art + '\n'], { type: 'text/plain' }));
    Object.assign($('#v-download'), { href: dlUrl, download: `${p.slug}.txt` });
    vArt.textContent = p.art;
    if (!dlg.open) dlg.showModal();
    sizeViewer();
    play();
    history.replaceState(null, '', `#art/${p.slug}`);
  }
  function closeViewer() { dlg.close(); }
  dlg.addEventListener('close', () => { if (location.hash.startsWith('#art/')) history.replaceState(null, '', location.pathname + location.search); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeViewer(); });
  $('#v-close').onclick = closeViewer;
  $('#v-replay').onclick = play;
  addEventListener('resize', () => dlg.open && sizeViewer());

  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 1800); };
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch { toast('Copy failed — select and copy manually'); }
  }
  $('#v-copy').onclick = () => copy(current.art, 'Art copied to clipboard');
  $('#v-link').onclick = () => copy(location.href, 'Link copied');

  function openFromHash() {
    const m = location.hash.match(/^#art\/(.+)$/);
    if (m) openViewer(decodeURIComponent(m[1]));
  }
  addEventListener('hashchange', openFromHash);

  load();
})();
