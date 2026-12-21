/* wr4ktz ASCII gallery. Pieces live in art/manifest.json + art/<slug>.txt */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const FX = window.FX || {};
  const GLYPHS = '░▒▓█/\\|_-=+*#@%&$<>{}[]~^:;.';
  const rnd = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // HTML strings go through the page guard (Trusted Types + checks); fall back to plain innerHTML without it
  const setHTML = (el, html) => window.wrSafe ? window.wrSafe.html(el, html) : (el.innerHTML = html);
  const isSlug = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(s);
  const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

  if (!reduced) document.documentElement.classList.add('anim');   // gates [data-split] hide-until-reveal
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

  // the intro overlay locks <html> until it finishes; hold the hero reveal until then
  let introDone = false;
  function whenIntroDone(cb) {
    const html = document.documentElement;
    if (!html.classList.contains('intro-lock')) { cb(); return; }
    let done = false;
    const run = () => { if (done) return; done = true; mo.disconnect(); cb(); };
    const mo = new MutationObserver(() => { if (!html.classList.contains('intro-lock')) run(); });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    setTimeout(run, 10000);
  }
  function revealOnLoad() {
    $$('.hero .reveal').forEach((el, i) => setTimeout(() => el.classList.add('in'), 120 + i * 110));
    if (!FX.reveal) { $$('[data-split]').forEach((el) => el.classList.add('revealed')); return; }
    const end = FX.reveal($('.tagline'), { delay: 120, stagger: 40 });
    FX.reveal($('.lede'), { delay: Math.max(260, end - 220), stagger: 22, duration: 720 });
  }
  // headings + about copy reveal as they scroll in
  if (FX.reveal) {
    const splitIO = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { splitIO.unobserve(e.target); FX.reveal(e.target, { stagger: 26 }); }
    }), { threshold: 0.25 });
    $$('[data-split]').forEach((el) => { if (!el.closest('.hero')) splitIO.observe(el); });
  }

  /* ---------- nav: condensed bar, sliding pill, active section ---------- */
  const nav = $('.nav'), navLinks = $('#nav-links'), pill = $('.nav-pill', navLinks);
  const navAnchors = $$('a', navLinks), secLinks = $$('a[data-sec]', navLinks);
  let activeLink = null;
  function movePill(el) {
    if (!el || !pill) return;
    const r = el.getBoundingClientRect(), pr = navLinks.getBoundingClientRect();
    pill.style.width = `${r.width}px`;
    pill.style.transform = `translateX(${r.left - pr.left}px)`;
    pill.style.opacity = '1';
  }
  function restPill() { activeLink ? movePill(activeLink) : (pill.style.opacity = '0'); }
  navAnchors.forEach((a) => { a.addEventListener('mouseenter', () => movePill(a)); a.addEventListener('focus', () => movePill(a)); });
  navLinks.addEventListener('mouseleave', restPill);
  const docEl = document.documentElement;
  function onScroll() {
    nav.classList.toggle('scrolled', scrollY > 8);
    const max = docEl.scrollHeight - innerHeight;
    nav.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max).toFixed(4) : '0');
    const mid = innerHeight * 0.4;
    let cur = null;
    for (const id of ['gallery', 'about']) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= mid) cur = id; }
    secLinks.forEach((l) => l.dataset.sec === cur ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
    activeLink = cur ? navLinks.querySelector(`a[data-sec="${cur}"]`) : null;
    if (!navLinks.matches(':hover')) restPill();
    if (introDone) showFab(scrollY > 400);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { if (!navLinks.matches(':hover')) restPill(); });

  /* stat tiles: cursor-follow spotlight */
  if (!reduced) $$('.stats div').forEach((tile) => {
    tile.addEventListener('pointermove', (e) => {
      const r = tile.getBoundingClientRect();
      tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
      tile.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- background: a faint drift of characters (the site is made of them, so is the air) ---------- */
  (function glyphDrift() {
    const c = $('#rain'); if (!c) return;
    const ctx = c.getContext('2d');
    const MONO = '"JetBrains Mono","SF Mono",ui-monospace,Menlo,Consolas,monospace';
    const G = '01<>/\\|=+*:.{}[]()#%&$@?!░▒▓';
    const gl = () => G[(Math.random() * G.length) | 0];
    let w, h, dpr = 1, motes = [];
    const mk = () => {
      const accent = Math.random() < 0.14;
      return {
        x: Math.random() * w, y: Math.random() * h,
        sz: (11 + Math.random() * 8) * dpr, v: (7 + Math.random() * 15) * dpr,
        ph: Math.random() * 6.2832, amp: (5 + Math.random() * 11) * dpr,
        a: 0.06 + Math.random() * 0.2, ch: gl(), swap: 0.3 + Math.random() * 1.6,
        col: accent ? '126,168,255' : (Math.random() < 0.08 ? '120,210,180' : '206,216,236'),
      };
    };
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = c.width = innerWidth * dpr; h = c.height = innerHeight * dpr;
      motes = Array.from({ length: Math.round(innerWidth / 24) }, mk);
    };
    resize(); addEventListener('resize', resize);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    let last = 0;
    const draw = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y += m.v * dt; m.ph += dt * 0.5;
        m.swap -= dt; if (m.swap <= 0) { m.ch = gl(); m.swap = 0.3 + Math.random() * 1.8; }
        if (m.y > h + 20) { m.y = -20; m.x = Math.random() * w; m.ch = gl(); }
        ctx.font = `${m.sz}px ${MONO}`;
        ctx.fillStyle = `rgba(${m.col},${m.a})`;
        ctx.fillText(m.ch, m.x + Math.sin(m.ph) * m.amp, m.y);
      }
      if (!document.hidden) requestAnimationFrame(draw);
    };
    if (reduced) return;
    requestAnimationFrame(draw);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(draw); });
  })();

  /* ---------- likes (localStorage) ---------- */
  const LIKES_KEY = 'wr4ktz-likes';
  let likes;
  try {
    const saved = JSON.parse(localStorage.getItem(LIKES_KEY) || '[]');
    likes = new Set(Array.isArray(saved) ? saved.filter(isSlug).slice(0, 1000) : []);
  } catch { likes = new Set(); }
  const isLiked = (slug) => likes.has(slug);
  function setLike(slug, on) {
    on ? likes.add(slug) : likes.delete(slug);
    try { localStorage.setItem(LIKES_KEY, JSON.stringify([...likes])); } catch {}
    updateLikedUI();
  }
  function updateLikedUI() { const el = $('#liked-n'); if (el) el.textContent = likes.size ? ` (${likes.size})` : ''; }

  /* ---------- gallery ---------- */
  const grid = $('#grid'), empty = $('#empty'), catsEl = $('#cats');
  let pieces = [];
  const CATS = [['nature', 'Nature'], ['space', 'Space'], ['3d', '3D'], ['scifi', 'Sci-Fi'], ['abstract', 'Abstract'], ['retro', 'Retro'], ['games', 'Games'], ['cars', 'Cars'], ['guns', 'Guns'], ['faces', 'Faces'], ['anime', 'Anime'], ['banners', 'Banners'], ['classic', 'Classics'], ['holiday', 'Holiday']];
  const CAT_LABEL = Object.fromEntries(CATS);
  let activeCat = new URLSearchParams(location.search).get('c') || 'all';
  if (activeCat !== 'all' && !CAT_LABEL[activeCat]) activeCat = 'all';
  const newestCmp = (a, b) => (b.date || '').localeCompare(a.date || '') || b.order - a.order;
  const catLine = (p) => {
    const cats = (p.categories || []).map((c) => CAT_LABEL[c] || c);
    if (cats.length) return cats.slice(0, 3).join(' · ');
    if (p.tags?.length) return p.tags.slice(0, 3).join(' · ');
    return fmtDate(p.date);
  };

  function skeletons(n = 6) {
    setHTML(grid, Array.from({ length: n }, () =>
      '<div class="skeleton" aria-hidden="true"><div class="skel-in"><div class="skel-fr"></div><div class="skel-meta"></div></div></div>').join(''));
  }
  skeletons();

  async function load() {
    try {
      const r = await fetch('art/manifest.json', { cache: 'no-cache' });
      const m = await r.json();
      // only well-formed entries: a safe slug, a title, and audio (if any) that is a local art/ file
      const list = (Array.isArray(m.pieces) ? m.pieces : []).filter((p) => p && isSlug(p.slug) && typeof p.title === 'string')
        .map((p) => (p.audio && !/^art\/[a-z0-9][a-z0-9._-]{0,80}\.(mp3|ogg|m4a|wav)$/.test(p.audio)) ? { ...p, audio: undefined } : p);
      const texts = await Promise.all(list.map((p) =>
        fetch(`art/${encodeURIComponent(p.slug)}.txt`, { cache: 'no-cache' }).then((r) => r.ok ? r.text() : '').catch(() => '')));
      const defs = await Promise.all(list.map((p) => p.anim
        ? ASCII.load(p.slug, `art/${encodeURIComponent(p.slug)}.js`).catch((e) => { console.error(e); return null; })
        : null));
      pieces = list.map((p, i) => {
        const def = defs[i];
        const art = (texts[i] || (def ? ASCII.snapshot(def) : '')).replace(/\r/g, '').replace(/^\n+|\s+$/g, '');
        return { ...p, order: i, def, art };
      }).filter((p) => p.art);
    } catch (e) { console.error(e); pieces = []; }

    if (FX.popNumber) {
      FX.popNumber($('#stat-pieces'), pieces.length);
      FX.popNumber($('#stat-chars'), pieces.reduce((n, p) => n + p.art.replace(/\s/g, '').length, 0));
      FX.popNumber($('#stat-cats'), new Set(pieces.flatMap((p) => p.categories || [])).size);
    }
    updateLikedUI();
    buildAvatars();
    buildStack();
    renderCats();
    render();
    openFromHash();
  }

  function sorted() {
    const q = $('#search').value.trim().toLowerCase();
    const by = $('#sort').value;
    let l = pieces.filter((p) => activeCat === 'all' || (p.categories || []).includes(activeCat));
    if ($('#f-liked').checked) l = l.filter((p) => isLiked(p.slug));
    if (q) l = l.filter((p) => [p.title, p.description, ...(p.tags || []), ...(p.categories || []).map((c) => CAT_LABEL[c] || c)].join(' ').toLowerCase().includes(q));
    l.sort(by === 'az' ? (a, b) => a.title.localeCompare(b.title) : by === 'old' ? (a, b) => -newestCmp(a, b) : newestCmp);
    return l;
  }

  function renderCats() {
    const counts = {};
    for (const p of pieces) for (const c of (p.categories || [])) counts[c] = (counts[c] || 0) + 1;
    if (activeCat !== 'all' && !counts[activeCat]) activeCat = 'all';
    const chip = (slug, label, n) => `<button class="chip" type="button" data-cat="${esc(slug)}" aria-pressed="${activeCat === slug}">${esc(label)}<span class="n">${n}</span></button>`;
    setHTML(catsEl, chip('all', 'All', pieces.length) + CATS.filter(([s]) => counts[s]).map(([s, l]) => chip(s, l, counts[s])).join(''));
    $$('.chip', catsEl).forEach((b) => b.addEventListener('click', () => setCat(b.dataset.cat)));
  }
  function setCat(slug) {
    if (slug === activeCat) return;
    activeCat = slug;
    $$('.chip', catsEl).forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === slug));
    const u = new URL(location.href);
    slug === 'all' ? u.searchParams.delete('c') : u.searchParams.set('c', slug);
    history.replaceState(null, '', u);
    render();
  }

  /* latest-pieces avatar group in the hero */
  function buildAvatars() {
    const latest = $('#latest'), row = $('#avatars'), titleEl = $('#latest-title');
    if (!row) return;
    const top = [...pieces].sort(newestCmp).slice(0, 6);
    if (!top.length) return;
    row.replaceChildren();
    const avs = top.map((p, i) => {
      const a = document.createElement('button');
      a.className = 'av'; a.type = 'button'; a.setAttribute('role', 'listitem');
      a.setAttribute('aria-label', `Open ${p.title}`); a.style.zIndex = String(10 - i);
      const cv = document.createElement('canvas'); a.appendChild(cv); row.appendChild(a);
      return { a, cv, p };
    });
    requestAnimationFrame(() => avs.forEach(({ cv, p }) => FX.paintThumb?.(cv, p, { w: 60, h: 60, mode: 'mosaic', cell: 3 })));
    titleEl.textContent = top[0].title; titleEl._base = top[0].title;
    avs.forEach(({ a, p }, i) => {
      a.addEventListener('mouseenter', () => {
        avs.forEach(({ a: b }, j) => { const d = Math.abs(j - i); b.style.setProperty('--lift', d === 0 ? '-12px' : d === 1 ? '-6px' : '0px'); });
        FX.swapText ? FX.swapText(titleEl, p.title) : (titleEl.textContent = p.title);
      });
      a.addEventListener('mouseleave', () => avs.forEach(({ a: b }) => b.style.setProperty('--lift', '0px')));
      a.addEventListener('click', () => openViewer(p.slug));
    });
    row.addEventListener('mouseleave', () => { FX.swapText ? FX.swapText(titleEl, titleEl._base) : (titleEl.textContent = titleEl._base); });
    latest.hidden = false;
  }

  /* featured card stack in the About section */
  function buildStack() {
    const stack = $('#stack'); if (!stack) return;
    const bySlug = Object.fromEntries(pieces.map((p) => [p.slug, p]));
    const want = ['black-hole', 'blackhole', 'spiral-sphere', 'moon-slash', 'galaxy', 'nebula'];
    let feat = want.map((s) => bySlug[s]).filter(Boolean);
    for (const p of pieces) { if (feat.length >= 3) break; if (p.def && !feat.includes(p)) feat.push(p); }
    for (const p of pieces) { if (feat.length >= 3) break; if (!feat.includes(p)) feat.push(p); }
    feat = feat.slice(0, 3);
    if (!feat.length) return;
    const focusMap = { 'moon-slash': [0.73, 0.3] };
    stack.replaceChildren();
    feat.forEach((p) => {
      const d = document.createElement('div'); d.className = 'st'; d.title = p.title;
      const cv = document.createElement('canvas'); d.appendChild(cv); stack.appendChild(d);
      requestAnimationFrame(() => FX.paintThumb?.(cv, p, { w: 150, h: 130, mode: 'glyph', cell: 5, focus: focusMap[p.slug] || [0.5, 0.5] }));
      d.addEventListener('click', () => openViewer(p.slug));
    });
    if (matchMedia('(hover: none)').matches) {
      const io = new IntersectionObserver((es) => es.forEach((e) => stack.classList.toggle('fan', e.isIntersecting)), { threshold: 0.6 });
      io.observe(stack);
    }
  }

  /* card reveal / decode when it scrolls in */
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const card = e.target; io.unobserve(card); card.classList.add('in');
    const p = pieces.find((x) => x.slug === card.dataset.slug);
    const pre = $('.frame pre', card);
    if (p && pre) decode(pre, p.art, { duration: 1100 });
    else if (card._player) card._player.restart();
  }), { threshold: 0.15 });

  // animated pieces run only while on screen (browsers cap WebGL contexts)
  const players = new Set();
  const touch = matchMedia('(hover: none)').matches;
  function dropPlayer(frame) {
    const pl = frame._player; if (!pl) return;
    pl.dispose(); players.delete(pl);
    frame._player = null; const card = frame.closest('.card'); if (card) card._player = null;
    const c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true');
    $('canvas', frame).replaceWith(c);
  }
  const animIO = new IntersectionObserver((entries) => entries.forEach((e) => {
    const frame = e.target;
    if (e.isIntersecting) {
      if (!frame._player) {
        const pl = new ASCII.Player($('canvas', frame), frame._piece.def, { fps: 60, maxPixels: touch ? 3e6 : 5e6, interact: 'hover' });
        frame._player = frame.closest('.card')._player = pl; players.add(pl);
        fit(frame);
      }
      frame._player.visible = true;
      if (!dlg.open && !document.hidden) frame._player.start();
    } else dropPlayer(frame);
  }), { rootMargin: '150px' });
  document.addEventListener('visibilitychange', () => players.forEach((pl) => document.hidden ? pl.stop() : pl.visible && !dlg.open && pl.start()));

  const ro = new ResizeObserver((entries) => entries.forEach((e) => fit(e.target)));
  function fit(frame) {
    if (frame._player) { frame._player.resize(frame.clientWidth - 16, frame.clientHeight - 16); return; }
    const pre = $('pre', frame); if (!pre) return;
    pre.style.transform = 'none';
    if (!pre.scrollWidth) return;
    const s = Math.min((frame.clientWidth - 32) / pre.scrollWidth, (frame.clientHeight - 32) / pre.scrollHeight, 1.6);
    pre.style.transform = `scale(${s})`;
  }

  function cardHTML(p, i, newestSlug) {
    const inner = p.def
      ? '<canvas aria-hidden="true"></canvas><span class="live">● LIVE</span>'
      : `<pre aria-hidden="true">${esc(p.art)}</pre>`;
    return `
      <article class="card${p.wide ? ' wide' : ''}" data-slug="${esc(p.slug)}" tabindex="0" role="button" aria-label="Open ${esc(p.title)}">
        <div class="card-in">
          ${p.slug === newestSlug ? '<span class="badge">NEW</span>' : ''}
          <div class="frame${p.def ? ' anim' : ''}">${inner}<span class="glare" aria-hidden="true"></span></div>
          <button class="card-like" type="button" aria-pressed="${isLiked(p.slug)}" aria-label="Like ${esc(p.title)}"><svg aria-hidden="true"><use href="#i-heart"/></svg></button>
          <div class="meta">
            <div class="meta-main"><h3>${esc(p.title)}</h3><span class="cat-line">${esc(catLine(p))}</span></div>
            <span class="card-open">Open <span class="arw" aria-hidden="true"><i></i><svg><use href="#i-chev-right"/></svg></span></span>
          </div>
        </div>
      </article>`;
  }

  let lastResults = -1, firstCommit = true;
  function updateCount(list) {
    const loading = $('#count-loading'); if (loading) loading.hidden = true;
    const filtered = $('#search').value.trim() || activeCat !== 'all' || $('#f-liked').checked;
    const word = filtered ? (list.length === 1 ? 'match' : 'matches') : (list.length === 1 ? 'piece' : 'pieces');
    FX.popNumber ? FX.popNumber($('#count-n'), list.length) : ($('#count-n').textContent = list.length);
    FX.swapText ? FX.swapText($('#count-lbl'), word) : ($('#count-lbl').textContent = word);
  }
  let rerenderT;
  const scheduleRerender = () => { clearTimeout(rerenderT); rerenderT = setTimeout(render, 320); };

  function render() {
    document.body.dataset.cat = activeCat;   // lets CSS show category-only extras (the 3D easter egg)
    io.disconnect(); ro.disconnect(); animIO.disconnect();
    players.forEach((pl) => pl.dispose()); players.clear();
    empty.hidden = pieces.length > 0;
    const list = sorted();
    const q = $('#search').value.trim();
    if (q && list.length === 0 && lastResults > 0) FX.shake?.($('#search-box'));
    lastResults = list.length;
    updateCount(list);
    const newestSlug = pieces.length > 1 ? [...pieces].sort(newestCmp)[0]?.slug : null;
    const html = (pieces.length && !list.length)
      ? '<p class="no-results">no pieces match that search</p>'
      : list.map((p, i) => cardHTML(p, i, newestSlug)).join('');
    const commit = () => { setHTML(grid, html); wireCards(); };
    const skel = grid.querySelector('.skeleton');
    if (firstCommit && skel) {
      firstCommit = false;
      $$('.skeleton', grid).forEach((s) => s.classList.add('gone'));
      setTimeout(commit, reduced ? 0 : 360);
    } else commit();
  }

  function wireCards() {
    $$('.card', grid).forEach((card, i) => {
      card.style.transitionDelay = `${Math.min(i, 8) * 55}ms`;   // staggered reveal (CSSOM: no inline style attributes under the CSP)
      const frame = $('.frame', card);
      const piece = pieces.find((x) => x.slug === card.dataset.slug);
      if (piece?.def) { frame._piece = piece; animIO.observe(frame); }
      fit(frame); ro.observe(frame); io.observe(card);
      if (fine) {
        const glare = $('.glare', card);
        card.addEventListener('pointermove', (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, max = piece?.wide ? 3 : 5;
          card.style.setProperty('--mx', `${e.clientX - r.left}px`);
          card.style.setProperty('--my', `${e.clientY - r.top}px`);
          card.style.setProperty('--ry', `${(px - 0.5) * 2 * max}deg`);
          card.style.setProperty('--rx', `${-(py - 0.5) * 2 * max}deg`);
          card.style.setProperty('--gl', '1');
          card.classList.add('tilting');
        });
        card.addEventListener('pointerleave', () => {
          card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); card.style.setProperty('--gl', '0');
          card.classList.remove('tilting');
        });
      }
      const lk = $('.card-like', card);
      lk.addEventListener('click', (e) => {
        e.stopPropagation();
        const on = !isLiked(piece.slug); setLike(piece.slug, on); lk.setAttribute('aria-pressed', on);
        if (on) FX.likeBurst?.(lk);
        syncViewerLike(piece.slug);
        if ($('#f-liked').checked) scheduleRerender();
      });
      const open = () => openViewer(card.dataset.slug);
      card.addEventListener('click', (e) => { if (!e.target.closest('.card-like')) open(); });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  /* search + filters + sort */
  const search = $('#search'), searchClear = $('#search-clear');
  search.addEventListener('input', () => { searchClear.hidden = !search.value; render(); });
  searchClear.addEventListener('click', () => {
    if (FX.dissolveInput) FX.dissolveInput(search, () => { searchClear.hidden = true; render(); search.focus(); });
    else { search.value = ''; searchClear.hidden = true; render(); search.focus(); }
  });
  $('#f-liked').addEventListener('change', render);

  const sortBtn = $('#sort-btn'), sortMenu = $('#sort-menu'), sortSel = $('#sort'), sortLbl = $('#sort-lbl');
  const SORT_LBL = { new: 'Newest', old: 'Oldest', az: 'A → Z' };
  function openSort() { FX.morphOpen ? FX.morphOpen(sortMenu, sortBtn) : (sortMenu.hidden = false); sortBtn.setAttribute('aria-expanded', 'true'); }
  function closeSort() { FX.morphClose ? FX.morphClose(sortMenu, sortBtn) : (sortMenu.hidden = true); sortBtn.setAttribute('aria-expanded', 'false'); }
  sortBtn.addEventListener('click', (e) => { e.stopPropagation(); sortMenu.hidden ? openSort() : closeSort(); });
  $$('[data-v]', sortMenu).forEach((b) => b.addEventListener('click', () => {
    sortSel.value = b.dataset.v;
    $$('[data-v]', sortMenu).forEach((o) => o.setAttribute('aria-selected', o === b));
    FX.swapText ? FX.swapText(sortLbl, SORT_LBL[b.dataset.v]) : (sortLbl.textContent = SORT_LBL[b.dataset.v]);
    closeSort(); render();
  }));
  document.addEventListener('click', (e) => { if (!sortMenu.hidden && !e.target.closest('#sort-dd')) closeSort(); });
  sortBtn.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSort(); });

  /* ---------- FAB: gooey quick actions ---------- */
  const fab = $('#fab'), fabMain = $('#fab-main');
  let fabOpen = false;
  function showFab(on) { fab.classList.toggle('show', on); if (on) fab.hidden = false; else setFabOpen(false); }
  function setFabOpen(on) {
    fabOpen = on; fab.classList.toggle('open', on); fabMain.setAttribute('aria-expanded', on);
    FX.swapIcon ? FX.swapIcon(fabMain, on ? 'x' : 'plus') : null;
    $$('.fab-act', fab).forEach((b) => b.tabIndex = on ? 0 : -1);
  }
  fabMain.addEventListener('click', () => setFabOpen(!fabOpen));
  $$('.fab-act', fab).forEach((b) => b.addEventListener('click', () => { setFabOpen(false); fabAct(b.dataset.act); }));
  document.addEventListener('click', (e) => { if (fabOpen && !fab.contains(e.target)) setFabOpen(false); });
  function fabAct(act) {
    if (act === 'shuffle') { const l = sorted().length ? sorted() : pieces; if (l.length) openViewer(l[(Math.random() * l.length) | 0].slug); }
    else if (act === 'liked') { const f = $('#f-liked'); f.checked = !f.checked; render(); document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' }); }
    else if (act === 'create') { location.href = 'sandbox.html'; }
    else if (act === 'top') { scrollTo({ top: 0, behavior: 'smooth' }); }
  }

  /* ---------- viewer ---------- */
  const dlg = $('#viewer'), vArt = $('#v-art'), scan = $('.scan'), vFps = $('#v-fps'), vMute = $('#v-mute'), vPause = $('#v-pause'), vLike = $('#v-like');
  let vCanvas = $('#v-canvas');
  let current = null, vPlayer = null, paused = false, copyT = 0, linkT = 0;

  /* soundtrack: pieces that ship a song (iOS silent-switch-proof <audio>) */
  let vAudio = null, muted = localStorage.getItem('wr4ktz-muted') === '1';
  const ensureAudio = () => (vAudio ||= (() => {
    const a = Object.assign(new Audio(), { loop: false, preload: 'auto' });   // position is slaved to the video clock below
    a.hidden = true; a.setAttribute('aria-hidden', 'true'); document.body.appendChild(a); return a;
  })());
  function applyMute() {
    if (vAudio) vAudio.muted = muted;
    if (vMute) {
      FX.swapText ? FX.swapText($('.lbl', vMute), muted ? 'Sound off' : 'Sound on') : ($('.lbl', vMute).textContent = muted ? 'Sound off' : 'Sound on');
      FX.swapIcon?.(vMute, muted ? 'mute' : 'sound');
      vMute.setAttribute('aria-pressed', muted ? 'false' : 'true'); vMute.classList.toggle('on', !muted);
    }
  }
  function startAudio() { if (!current?.audio || !vAudio) return; try { vAudio.currentTime = 0; const pr = vAudio.play(); if (pr) pr.catch(() => {}); } catch {} startAudioSync(); }
  function stopAudio() { stopAudioSync(); if (vAudio) { try { vAudio.pause(); } catch {} } }

  /* Keep the soundtrack locked to the video's own clock. A looping <audio> drifts against the
     frame loop and gaps at its loop point ("skips near the end"); instead we read the video's
     play position every frame and only re-seek when it has genuinely diverged — which in practice
     is just once per loop, right at the seam. Scrubbing drags the audio along with the frames. */
  let audioSyncRAF = 0;
  /* Phase of the frame the viewer is ACTUALLY showing (0..1). We mirror the engine's own frame
     math — pointer scrub, loop wrap, and the clamp that holds the newest frame while the clip is
     still streaming — so the audio tracks what's on screen even mid-download, never racing the
     buffer or the free-running clock. */
  function videoPhase() {
    if (!vPlayer || !vPlayer.def) return 0;
    const loopT = vPlayer.def.loop; if (!loopT) return 0;
    const I = vPlayer.input;
    let frac;
    if (I && I.down && I.over) frac = Math.min(1, Math.max(0, I.nx));   // scrubbing: follow the pointer
    else { const t = ((vPlayer.t % loopT) + loopT) % loopT; frac = t / loopT; }
    const info = vPlayer.def.src && ASCII.clipInfo ? ASCII.clipInfo(vPlayer.def.src) : null;
    if (info && info.NF > 0) {
      let fi = Math.floor(frac * info.NF);
      if (fi < 0) fi = 0; else if (fi >= info.NF) fi = info.NF - 1;
      if (info.loaded > 0 && fi >= info.loaded) fi = info.loaded - 1;   // match the engine's buffer clamp
      return fi / info.NF;
    }
    return frac;
  }
  function syncAudio() {
    audioSyncRAF = 0;
    if (!dlg.open || muted || paused || !current?.audio || !vPlayer || !vAudio) return;
    const dur = vAudio.duration;
    if (isFinite(dur) && dur > 0) {
      const want = Math.min(dur - 0.05, videoPhase() * dur);
      if (vAudio.paused) { const pr = vAudio.play(); if (pr) pr.catch(() => {}); }
      if (!vAudio.seeking && Math.abs(vAudio.currentTime - want) > 0.14) { try { vAudio.currentTime = want; } catch {} }
    }
    audioSyncRAF = requestAnimationFrame(syncAudio);
  }
  function startAudioSync() { if (!audioSyncRAF) audioSyncRAF = requestAnimationFrame(syncAudio); }
  function stopAudioSync() { if (audioSyncRAF) cancelAnimationFrame(audioSyncRAF); audioSyncRAF = 0; }
  if (vMute) vMute.onclick = () => {
    muted = !muted; localStorage.setItem('wr4ktz-muted', muted ? '1' : '0'); applyMute();
    if (muted) { stopAudioSync(); if (vAudio) try { vAudio.pause(); } catch {} }
    else if (current?.audio && vAudio && !paused) { try { const pr = vAudio.play(); if (pr) pr.catch(() => {}); } catch {} startAudioSync(); }
  };
  let renderFps = +localStorage.getItem('wr4ktz-fps') === 120 ? 120 : 60;
  function applyFps() {
    if (vFps) {
      FX.swapText ? FX.swapText($('.lbl', vFps), `${renderFps} fps`) : ($('.lbl', vFps).textContent = `${renderFps} fps`);
      vFps.setAttribute('aria-pressed', renderFps >= 120 ? 'true' : 'false'); vFps.classList.toggle('on', renderFps >= 120);
    }
    if (vPlayer) vPlayer.fps = renderFps;
  }
  if (vFps) vFps.onclick = () => { renderFps = renderFps >= 120 ? 60 : 120; localStorage.setItem('wr4ktz-fps', renderFps); applyFps(); };
  const currentText = () => vPlayer ? vPlayer.grid.text() : current.art;

  function setPaused(on) {
    if (!vPlayer) return;
    paused = on; vPause.setAttribute('aria-pressed', on);
    FX.swapIcon?.(vPause, on ? 'play' : 'pause');
    FX.swapText ? FX.swapText($('.lbl', vPause), on ? 'Play' : 'Pause') : ($('.lbl', vPause).textContent = on ? 'Play' : 'Pause');
    if (on) { vPlayer._pauseT = performance.now(); vPlayer.stop(); stopAudioSync(); if (vAudio) try { vAudio.pause(); } catch {} }
    else {
      if (vPlayer._pauseT) { vPlayer.t0 += performance.now() - vPlayer._pauseT; vPlayer._pauseT = 0; }
      vPlayer.start(); if (!muted && current?.audio && vAudio && vAudio.paused) try { vAudio.play(); } catch {} startAudioSync();
    }
  }
  vPause.addEventListener('click', () => setPaused(!paused));

  function syncViewerLike(slug) { if (current && current.slug === slug) vLike.setAttribute('aria-pressed', isLiked(slug)); }
  vLike.addEventListener('click', () => {
    if (!current) return;
    const on = !isLiked(current.slug); setLike(current.slug, on); vLike.setAttribute('aria-pressed', on);
    if (on) FX.likeBurst?.(vLike);
    const cl = grid.querySelector(`.card[data-slug="${current.slug}"] .card-like`); if (cl) cl.setAttribute('aria-pressed', on);
    if ($('#f-liked').checked) scheduleRerender();
  });

  function play() {
    scan.classList.remove('go'); void scan.offsetWidth; scan.classList.add('go');
    if (vPlayer) { if (vPlayer._pauseT) vPlayer._pauseT = 0; vPlayer.restart(); }
    else decode(vArt, current.art, { duration: 1400, sweep: 0.85 });
    if (paused && vPlayer) setPaused(false);
    startAudio();
  }
  function sizeViewer() {
    const stage = $('.v-stage');
    const phone = matchMedia('(max-width: 640px)').matches;
    if (vPlayer) {
      phone ? vPlayer.resize(stage.clientWidth - 24, stage.clientHeight - 24)
            : vPlayer.resize(stage.clientWidth - 56, Math.max(240, innerHeight * 0.64));
      return;
    }
    vArt.style.fontSize = '14px';
    const s = Math.min(1.6, (stage.clientWidth - (phone ? 24 : 56)) / vArt.scrollWidth);
    vArt.style.fontSize = `${Math.max(6, 14 * s)}px`;
  }

  // video pieces stream their frames: show a shimmering loading readout until done
  function watchLoading(p) {
    const hint = $('#v-hint'), lbl = $('#v-hint-lbl');
    if (!p.def?.src || !ASCII.videoStats) return;
    const tick = () => {
      if (current !== p || !dlg.open) return;
      const st = (ASCII.videoStats() || []).find((s) => s.src === p.def.src);
      if (!st || st.done) {
        lbl.classList.remove('shimmer');
        if (p.def.hint) { lbl.textContent = p.def.hint; hint.hidden = false; } else hint.hidden = true;
        return;
      }
      const [a, b] = String(st.frames).split('/').map(Number);
      lbl.classList.add('shimmer'); lbl.textContent = `Loading frames ${b ? Math.round(a / b * 100) : 0}%`; hint.hidden = false;
      setTimeout(tick, 220);
    };
    tick();
  }

  function openViewer(slug) {
    const p = pieces.find((x) => x.slug === slug);
    if (!p) return;
    current = p; paused = false;
    stopAudio();
    if (p.audio) { const a = ensureAudio(); if (a.getAttribute('src') !== p.audio) a.src = p.audio; a.volume = 0.9; applyMute(); }
    $('#v-title').textContent = p.title;
    const lines = p.art.split('\n');
    $('#v-meta').textContent = [fmtDate(p.date), `${Math.max(...lines.map((l) => l.length))}×${lines.length}`, p.description].filter(Boolean).join(' · ');
    vLike.setAttribute('aria-pressed', isLiked(p.slug));
    if (vPlayer) { vPlayer.dispose(); vPlayer = null; }
    { const c = document.createElement('canvas'); c.id = 'v-canvas'; vCanvas.replaceWith(c); vCanvas = c; }
    vArt.hidden = !!p.def; vCanvas.hidden = !p.def;

    const hint = $('#v-hint'), hintLbl = $('#v-hint-lbl');
    hintLbl.classList.remove('shimmer');
    if (p.def?.src) { hint.hidden = false; hintLbl.classList.add('shimmer'); hintLbl.textContent = 'Loading frames 0%'; }
    else if (p.def?.hint) { hint.hidden = false; hintLbl.textContent = p.def.hint; }
    else hint.hidden = true;

    players.forEach((pl) => pl.stop());
    $('.v-stage').classList.toggle('anim', !!p.def);
    if (p.def) { vPlayer = new ASCII.Player(vCanvas, p.def, { fps: renderFps, maxPixels: 8.3e6, interact: 'full' }); vArt.textContent = ''; }
    else vArt.textContent = p.art;
    vFps.hidden = !p.def; vMute.hidden = !p.audio; vPause.hidden = !p.def;
    // reset transient button labels/icons
    FX.swapIcon?.(vPause, 'pause'); if ($('.lbl', vPause)) $('.lbl', vPause).textContent = 'Pause'; vPause.setAttribute('aria-pressed', 'false');
    FX.swapIcon?.($('#v-copy'), 'copy'); if ($('#v-copy .lbl')) $('#v-copy .lbl').textContent = 'Copy';
    FX.swapIcon?.($('#v-link'), 'share'); if ($('#v-link .lbl')) $('#v-link .lbl').textContent = 'Share';
    applyFps();
    setDownload();
    if (!dlg.open) dlg.showModal();
    vPlayer?.start();
    sizeViewer();
    play();
    if (p.def?.src) watchLoading(p);
    history.replaceState(null, '', `#art/${p.slug}`);
  }

  /* ---------- downloads: animated .html, recorded video, or a text frame ---------- */
  const dlBtn = $('#v-download'), dlLbl = $('.lbl', dlBtn), dlMenu = $('#dl-menu');
  const VIDEO_TYPE = window.MediaRecorder ? ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) : null;
  const VIDEO_EXT = VIDEO_TYPE?.startsWith('video/mp4') ? 'mp4' : 'webm';
  $('#dl-vext').textContent = `.${VIDEO_EXT}`;
  if (!VIDEO_TYPE || !HTMLCanvasElement.prototype.captureStream) $('[data-fmt="video"]', dlMenu)?.remove();
  let recording = null;
  function save(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: u, download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  function setDownload() {
    closeMenu(); dlLbl.textContent = 'Download'; dlBtn.classList.remove('rec');
    dlBtn.title = current.def ? 'Download the animation' : 'Download as .txt';
    dlBtn.setAttribute('aria-haspopup', current.def ? 'menu' : 'false');
    FX.swapIcon?.(dlBtn, 'download');
  }
  function openMenu() { FX.morphOpen ? FX.morphOpen(dlMenu, dlBtn) : (dlMenu.hidden = false); dlBtn.setAttribute('aria-expanded', 'true'); $('button', dlMenu)?.focus({ preventScroll: true }); }
  function closeMenu() { FX.morphClose ? FX.morphClose(dlMenu, dlBtn) : (dlMenu.hidden = true); dlBtn.setAttribute('aria-expanded', 'false'); }
  dlBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (recording) { recording.cancel(); return; }
    if (!current.def) { save(new Blob([currentText() + '\n'], { type: 'text/plain' }), `${current.slug}.txt`); FX.confetti?.(dlBtn); toast('Text frame saved'); return; }
    dlMenu.hidden ? openMenu() : closeMenu();
  });
  dlMenu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-fmt]'); if (!b) return;
    closeMenu();
    const fmt = b.dataset.fmt;
    if (fmt === 'txt') { save(new Blob([currentText() + '\n'], { type: 'text/plain' }), `${current.slug}.txt`); FX.confetti?.(dlBtn); toast('Text frame saved'); }
    else if (fmt === 'html') downloadHTML(current);
    else if (fmt === 'video') recordVideo(current);
  });
  dlMenu.addEventListener('keydown', (e) => {
    const items = $$('[data-fmt]', dlMenu), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(); dlBtn.focus(); }
  });
  dlg.addEventListener('click', (e) => { if (!dlMenu.hidden && !e.target.closest('.dl-wrap')) closeMenu(); });

  const srcCache = {};
  const getSrc = (url) => (srcCache[url] ??= fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text(); }));
  async function downloadHTML(p) {
    try {
      const [engine, piece] = await Promise.all([getSrc('anim.js'), getSrc(`art/${encodeURIComponent(p.slug)}.js`)]);
      const js = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
      const cap = [p.title, 'wr4ktz ASCII', p.def.hint].filter(Boolean).map(esc).join(' · ');
      const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${esc(p.title)} · wr4ktz</title>
<style>
html,body{margin:0;height:100%;background:#000;overflow:hidden}
body{display:grid;place-items:center}
canvas{display:block;touch-action:none}
.cap{position:fixed;left:14px;bottom:12px;font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;color:#8a93a5;pointer-events:none;transition:opacity 1.5s}
.cap.fade{opacity:0}
</style>
</head>
<body>
<canvas id="c" aria-label="${esc(p.title)}"></canvas>
<div class="cap" id="cap">${cap}</div>
<script>
${js(engine)}
</script>
<script>
${js(piece)}
</script>
<script>
ASCII.load(${JSON.stringify(p.slug).replace(/</g, '\\u003c')}).then(function (def) {
  var pl = new ASCII.Player(document.getElementById('c'), def, { fps: 60, maxPixels: 8.3e6, interact: 'full' });
  var fit = function () { pl.resize(innerWidth - 24, innerHeight - 24); };
  fit(); addEventListener('resize', fit); pl.start();
  document.addEventListener('visibilitychange', function () { document.hidden ? pl.stop() : pl.start(); });
  setTimeout(function () { document.getElementById('cap').classList.add('fade'); }, 4000);
});
</script>
</body>
</html>
`;
      save(new Blob([html], { type: 'text/html' }), `${p.slug}.html`);
      FX.confetti?.(dlBtn); toast('Animated .html saved — open it in any browser');
    } catch (err) { console.error(err); toast('Download failed, try again', 'error'); }
  }

  async function recordVideo(p) {
    if (!vPlayer || recording) return;
    const loop = p.def.loop;
    const secs = loop && loop < 1e6 ? Math.min(20, Math.max(3, loop / 0.72)) : 10;
    let stream, rec;
    try {
      stream = vCanvas.captureStream(60);
      rec = new MediaRecorder(stream, { mimeType: VIDEO_TYPE, videoBitsPerSecond: 16e6 });
    } catch (err) { console.error(err); toast('Video recording isn’t supported here', 'error'); return; }
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((ok) => { rec.onstop = ok; });
    let cancelled = false, timer = 0;
    const end = () => { clearInterval(timer); if (rec.state !== 'inactive') rec.stop(); };
    recording = { cancel: () => { cancelled = true; end(); } };
    dlBtn.classList.add('rec');
    vPlayer.restart();
    rec.start(250);
    const t0 = performance.now();
    timer = setInterval(() => {
      if (!dlg.open || current !== p) { cancelled = true; return end(); }
      const left = Math.max(0, Math.ceil(secs - (performance.now() - t0) / 1000));
      dlLbl.textContent = `● Rec ${left}s · stop`;
      if (left <= 0) end();
    }, 200);
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    recording = null;
    if (dlg.open && current === p) setDownload();
    if (cancelled && (!dlg.open || current !== p)) return;
    const blob = new Blob(chunks, { type: VIDEO_TYPE.split(';')[0] });
    if (!blob.size) { toast('Recording came out empty, try again', 'error'); return; }
    save(blob, `${p.slug}.${VIDEO_EXT}`);
    FX.confetti?.(dlBtn); toast(`Video saved (${(blob.size / 1048576).toFixed(1)} MB)`);
  }

  function closeViewer() { stopAudio(); dlg.close(); }
  dlg.addEventListener('close', () => { recording?.cancel(); closeMenu(); if (vPlayer) { vPlayer.dispose(); vPlayer = null; } players.forEach((pl) => pl.visible && !document.hidden && pl.start()); if (location.hash.startsWith('#art/')) history.replaceState(null, '', location.pathname + location.search); });
  dlg.addEventListener('close', stopAudio);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeViewer(); });
  $('#v-close').onclick = closeViewer;
  (() => { // phones: drag the header down to dismiss
    let y0 = null;
    const head = $('.v-head');
    head.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; dlg.style.transition = 'none'; }, { passive: true });
    head.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      const dy = Math.max(0, e.touches[0].clientY - y0);
      dlg.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
    head.addEventListener('touchend', (e) => {
      if (y0 == null) return;
      const dy = e.changedTouches[0].clientY - y0; y0 = null;
      dlg.style.transition = 'transform .25s ease';
      if (dy > 90) { dlg.style.transform = 'translateY(100%)'; setTimeout(() => { closeViewer(); dlg.style.transform = ''; dlg.style.transition = ''; }, 230); }
      else dlg.style.transform = '';
    });
  })();
  let rz; addEventListener('orientationchange', () => { clearTimeout(rz); rz = setTimeout(() => dlg.open && sizeViewer(), 250); });
  $('#v-replay').onclick = play;
  addEventListener('resize', () => dlg.open && sizeViewer());

  const toast = (t, icon = 'check') => FX.toast ? FX.toast(t, { icon }) : null;
  async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
  $('#v-copy').onclick = async () => {
    if (await copy(currentText())) {
      FX.swapIcon?.($('#v-copy'), 'check');
      FX.swapText ? FX.swapText($('#v-copy .lbl'), 'Copied') : ($('#v-copy .lbl').textContent = 'Copied');
      toast(vPlayer ? 'Current frame copied' : 'Art copied to clipboard');
      clearTimeout(copyT); copyT = setTimeout(() => { FX.swapIcon?.($('#v-copy'), 'copy'); FX.swapText ? FX.swapText($('#v-copy .lbl'), 'Copy') : ($('#v-copy .lbl').textContent = 'Copy'); }, 1800);
    } else toast('Copy failed — select and copy manually', 'error');
  };
  $('#v-link').onclick = async () => {
    if (navigator.share && matchMedia('(hover: none)').matches) {
      try { await navigator.share({ title: `${current.title} · wr4ktz`, url: location.href }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    if (await copy(location.href)) {
      FX.swapIcon?.($('#v-link'), 'check');
      FX.swapText ? FX.swapText($('#v-link .lbl'), 'Link copied') : ($('#v-link .lbl').textContent = 'Link copied');
      toast('Link copied');
      clearTimeout(linkT); linkT = setTimeout(() => { FX.swapIcon?.($('#v-link'), 'share'); FX.swapText ? FX.swapText($('#v-link .lbl'), 'Share') : ($('#v-link .lbl').textContent = 'Share'); }, 1800);
    } else toast('Copy failed', 'error');
  };

  function openFromHash() {
    const m = location.hash.match(/^#art\/([^/?#]{1,200})$/);
    if (!m) return;
    let slug; try { slug = decodeURIComponent(m[1]); } catch { return; }   // malformed escapes: ignore
    if (isSlug(slug)) openViewer(slug);
  }
  addEventListener('hashchange', openFromHash);

  // organic shimmer ring on the create tile pauses when it scrolls out of view
  const organic = $('.organic');
  if (organic && !reduced) {
    const oi = new IntersectionObserver((es) => es.forEach((e) => organic.classList.toggle('paused', !e.isIntersecting)));
    oi.observe(organic);
  }

  whenIntroDone(() => { introDone = true; revealOnLoad(); onScroll(); });
  load();
})();
