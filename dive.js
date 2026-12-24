const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Top video
const video = document.querySelector('.hero video'), pause = document.querySelector('.pause');
if (video) {
  const sync = () => pause.textContent = video.paused ? 'Play video' : 'Pause video';
  video.addEventListener('play', sync); video.addEventListener('pause', sync);
  pause.addEventListener('click', () => video.paused ? video.play() : video.pause());
  if (still) { video.removeAttribute('autoplay'); video.pause(); }
}

// Photos arrive as big pixels, then sharpen
function pixelIn(img) {
  const box = img.parentElement, w = box.clientWidth, h = box.clientHeight;
  if (!w || !img.naturalWidth) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'), steps = [6, 12, 24, 48, 96];
  c.className = 'pix'; c.setAttribute('aria-hidden', 'true');
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / k, sh = h / k;
  let i = 0;
  const draw = () => {
    if (i === steps.length) return c.remove();
    c.width = steps[i]; c.height = Math.max(1, Math.round(steps[i] * h / w));
    x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    i++; setTimeout(draw, 110);
  };
  draw(); box.append(c);
}
if (!still && 'IntersectionObserver' in window) {
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    const img = e.target;
    img.complete ? pixelIn(img) : img.addEventListener('load', () => pixelIn(img), { once: true });
  }), { threshold: .15 });
  document.querySelectorAll('img.px').forEach(i => seen.observe(i));
}

// Photo viewer on project pages
const viewer = document.querySelector('.viewer'), links = [...document.querySelectorAll('.gallery a')];
if (viewer && viewer.showModal) {
  let at = 0; const big = viewer.querySelector('img');
  const show = n => { at = (n + links.length) % links.length; big.src = links[at].href; big.alt = links[at].querySelector('img').alt; };
  links.forEach((a, n) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); show(n); viewer.showModal(); }));
  viewer.addEventListener('click', e => { const g = e.target.dataset.go; if (g === '0') viewer.close(); else if (g) show(at + +g); });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
}

// Contact sentence: opens WhatsApp or the visitor's email app with the message filled in
const ask = document.getElementById('ask');
if (ask) ask.addEventListener('submit', e => {
  e.preventDefault();
  const v = n => (ask.elements[n]?.value || '').trim(), sent = document.getElementById('sent'), mail = e.submitter?.value === 'email';
  const text = `Hello, I'm ${v('name')}. I need ${v('service') || 'your help'}${v('place') ? ` for ${v('place')}` : ''}${v('when') ? `, around ${v('when')}` : ''}.${v('message') ? `\n\n${v('message')}` : ''}`;
  if (mail) location.href = `mailto:${ask.dataset.email}?subject=${encodeURIComponent('Project enquiry from ' + v('name'))}&body=${encodeURIComponent(text)}`;
  else window.open(`https://wa.me/${ask.dataset.phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  sent.hidden = false;
  sent.textContent = mail ? `Your email app should open. Press send there. If it doesn’t open, write to ${ask.dataset.email}.` : 'WhatsApp should open in a new tab. Press send there.';
});

// Services: choose one and the picture changes
const stage = document.querySelector('.show .stage'), picks = [...document.querySelectorAll('.show li')];
const clip = stage && stage.querySelector('video');
let seen = false;
function roll(li) { // plays the service's own video, if it has one
  const v = li.firstElementChild.dataset.video; if (!clip) return;
  clip.hidden = !v; if (!v) { clip.pause(); clip.removeAttribute('src'); return; }
  if (clip.getAttribute('src') !== v) clip.src = v;
  if (seen && !still) clip.play().catch(() => {});
}
if (clip) {
  new IntersectionObserver(l => { seen = l[0].isIntersecting; if (!seen) clip.pause(); else if (!clip.hidden || picks.length) roll(picks.find(x => x.classList.contains('on'))); }, { threshold: .2 }).observe(stage);
  stage.addEventListener('click', () => { if (!clip.hidden) clip.paused ? clip.play() : clip.pause(); });
}
const pick = li => {
  if (li.classList.contains('on')) return;
  picks.forEach(x => { const on = x === li; x.classList.toggle('on', on); x.firstElementChild.setAttribute('aria-expanded', on); });
  const { look, pic } = li.firstElementChild.dataset;
  if (pic) stage.querySelectorAll('.pic div,.back,.feed b').forEach(n => n.style.backgroundImage = `url('${pic}')`);
  stage.dataset.look = look; roll(li);
};
picks.forEach(li => li.firstElementChild.addEventListener('click', () => pick(li)));
if (stage) new IntersectionObserver((l, o) => { if (l[0].isIntersecting) { o.disconnect(); picks.forEach(li => { const p = li.firstElementChild.dataset.pic; if (p) new Image().src = p; }); } }, { rootMargin: '600px' }).observe(stage); // load each service's photo early

// Services page: each picture changes shape when you reach it, and its video plays
document.querySelectorAll('.svc .stage').forEach(st => {
  const look = st.dataset.look, v = st.querySelector('video:not([hidden])'), b = st.parentElement.querySelector('.pause');
  let stopped = still;
  if (!still) st.dataset.look = '';
  if (v) {
    const sync = () => b.textContent = v.paused ? 'Play video' : 'Pause video';
    v.addEventListener('play', sync); v.addEventListener('pause', sync);
    b.addEventListener('click', () => { stopped = !v.paused; stopped ? v.pause() : v.play(); });
  }
  new IntersectionObserver(l => {
    if (l[0].isIntersecting) { setTimeout(() => st.dataset.look = look, still ? 0 : 250); if (v && !stopped) v.play().catch(() => {}); }
    else if (v) v.pause();
  }, { threshold: .45 }).observe(st);
});

// "Ask about this" opens the contact sentence with the service already chosen
const need = new URLSearchParams(location.search).get('need');
if (ask && need && ask.elements.service) { const o = [...ask.elements.service.options].find(x => x.value === need); if (o) o.selected = true; }

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const cover = (iw, ih, w, h) => { const k = Math.max(w / iw, h / ih); return [(iw - w / k) / 2, (ih - h / k) / 2, w / k, h / k]; };

if (!still) document.documentElement.classList.add('js');

// Projects: each photo becomes a pixel island with sand and reef around it. It grows when you point at it.
const isles = still ? [] : [...document.querySelectorAll('.isle')].filter(e => e.querySelector('img'));
isles.forEach(el => {
  const img = el.querySelector('img'), c = document.createElement('canvas'), x = c.getContext('2d'), NX = 30, NY = 24, pic = document.createElement('canvas');
  let seed = [...el.dataset.seed].reduce((a, k) => (a * 31 + k.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const bumps = [1, 2, 3, 5].map(k => [k, (rnd() - .5) * .3 / Math.sqrt(k), rnd() * 6.3]);
  const cells = Array.from({ length: NX * NY }, (_, i) => {
    const u = (i % NX + .5) / NX * 2 - 1, v = (Math.floor(i / NX) + .5) / NY * 2 - 1, a = Math.atan2(v, u);
    return Math.hypot(u, v) / (.66 + bumps.reduce((n, [k, m, f]) => n + m * Math.sin(k * a + f), 0)) + (rnd() - .5) * .07;
  });
  let size = 0, now = 0, goal = 0, run = false;
  const draw = () => {
    x.clearRect(0, 0, c.width, c.height);
    const put = (edge, colour) => { x.fillStyle = colour; cells.forEach((d, i) => { if (d < edge) x.fillRect(i % NX * size, Math.floor(i / NX) * size, size, size); }); };
    const k = Math.min(1, now);
    put(now + .36 * k, 'rgba(160,240,228,.55)'); put(now + .2 * k, '#a9f0e4'); put(now + .1 * k, '#f7e9c8');
    cells.forEach((d, i) => { if (d < now) { const a = i % NX * size, b = Math.floor(i / NX) * size; x.drawImage(pic, a, b, size, size, a, b, size, size); } });
  };
  const step = () => { const gap = goal - now; now = Math.abs(gap) < .01 ? goal : now + gap * .085; draw(); run = now !== goal; if (run) requestAnimationFrame(step); };
  const to = g => { goal = g; if (size && !run) { run = true; requestAnimationFrame(step); } };
  const lay = () => {
    if (!img.naturalWidth) return;
    size = Math.max(4, Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 2) / NX)); c.width = pic.width = NX * size; c.height = pic.height = NY * size;
    const y = pic.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(img, ...cover(img.naturalWidth, img.naturalHeight, c.width, c.height), 0, 0, c.width, c.height); draw(); to(goal);
  };
  img.loading = 'eager'; el.append(c); img.complete ? lay() : img.addEventListener('load', lay);
  let w = el.clientWidth; addEventListener('resize', () => { if (el.clientWidth !== w) { w = el.clientWidth; lay(); } });
  const link = el.closest('a'), touch = matchMedia('(hover: none)').matches; let near = false;
  new IntersectionObserver(l => { near = l[0].isIntersecting; if (near && goal < 1) to(1); }, { threshold: .3 }).observe(el);
  if (touch) new IntersectionObserver(l => { if (near || goal) to(l[0].isIntersecting ? 3.6 : 1); }, { rootMargin: '-46% 0px -46% 0px' }).observe(el);
  else { link.addEventListener('pointerenter', () => to(3.6)); link.addEventListener('pointerleave', () => to(1)); }
  link.addEventListener('focus', () => { if (link.matches(':focus-visible')) to(3.6); }); link.addEventListener('blur', () => to(1));
});

// A drone shadow follows the mouse over the sea
document.querySelectorAll('.sea').forEach(sea => {
  const d = sea.querySelector('.drone'); if (!d || still || matchMedia('(hover: none)').matches) return;
  let tx = 0, ty = 0, px = 0, py = 0, on = false;
  const go = () => { px += (tx - px) * .07; py += (ty - py) * .07; d.style.transform = `translate(${px - 44}px,${py - 10}px) rotate(${clamp((tx - px) / 14, -22, 22)}deg)`; if (on || Math.abs(tx - px) > 1) requestAnimationFrame(go); };
  sea.addEventListener('pointermove', e => { const r = sea.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!on) { on = true; if (!px) { px = tx; py = ty; } d.classList.add('on'); requestAnimationFrame(go); } });
  sea.addEventListener('pointerleave', () => { on = false; d.classList.remove('on'); });
});

// Height above, or depth under, the water
const gauge = document.querySelector('.dock output'), marks = [...document.querySelectorAll('[data-m]')];
if (gauge && marks.length > 1) {
  gauge.hidden = false; let due = false;
  const read = () => {
    due = false; const pts = marks.map(m => [m.getBoundingClientRect().top + scrollY, +m.dataset.m]), end = document.documentElement.scrollHeight - innerHeight;
    pts[pts.length - 1][0] = Math.min(pts[pts.length - 1][0], end); let i = pts.findIndex((p, n) => n && scrollY < p[0]); if (i < 0) i = pts.length - 1;
    const [a, va] = pts[i - 1], [b, vb] = pts[i], m = Math.round(va + (vb - va) * clamp((scrollY - a) / Math.max(1, b - a)));
    gauge.textContent = m > 0 ? `${m} m up` : m < 0 ? `${-m} m deep` : 'Water line';
  };
  addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(read); } }, { passive: true }); addEventListener('resize', read); addEventListener('load', read); read();
}

// Square bubbles under water, and plankton that glows near your hand in the deep
document.querySelectorAll('.bubbles,.plankton').forEach(c => {
  if (still) return; const x = c.getContext('2d'), glow = c.className === 'plankton', box = c.parentElement, lime = getComputedStyle(document.documentElement).getPropertyValue('--accent');
  let W, H, on = false, mx = -999, my = -999, list = [];
  const lay = () => { W = c.width = box.clientWidth; H = c.height = Math.min(box.clientHeight, 8000); list = Array.from({ length: glow ? Math.min(320, W * H / 4200) : Math.min(90, H / 34) }, () => ({ x: Math.random() * W, y: Math.random() * H, s: glow ? 2 + Math.floor(Math.random() * 3) * 2 : 6 + Math.floor(Math.random() * 5) * 4, v: .3 + Math.random() * .9, f: Math.random() * 6.3, g: 0 })); };
  const tick = t => {
    x.clearRect(0, 0, W, H); const top = -box.getBoundingClientRect().top;
    for (const p of list) {
      if (glow) { p.x += Math.sin(t / 1900 + p.f) * .22; p.y += Math.cos(t / 2300 + p.f) * .16; const d = Math.hypot(p.x - mx, p.y - my); if (d < 170) { p.g = Math.min(1, p.g + .12); p.x += (p.x - mx) / (d + 1) * 1.1; p.y += (p.y - my) / (d + 1) * 1.1; } else p.g *= .975;
        p.x = (p.x + W) % W; p.y = (p.y + H) % H; x.globalAlpha = .22 + .2 * Math.sin(t / 900 + p.f) + p.g * .6; x.fillStyle = p.g > .08 ? lime : '#7fc4e6'; const s = p.s + p.g * 5; x.fillRect(p.x, p.y, s, s); }
      else { p.y -= p.v; if (p.y < -30) p.y = H + 30; if (p.y < top - 60 || p.y > top + innerHeight + 60) continue; x.globalAlpha = .4; x.strokeStyle = '#c9f3f5'; x.lineWidth = 2; x.strokeRect(Math.round(p.x + Math.sin(t / 700 + p.f) * 7), Math.round(p.y), p.s, p.s); }
    }
    if (on) requestAnimationFrame(tick);
  };
  lay(); new ResizeObserver(() => { if (Math.abs(box.clientWidth - W) > 1 || Math.abs(Math.min(box.clientHeight, 8000) - H) > 60) lay(); }).observe(box);
  new IntersectionObserver(l => { const was = on; on = l[0].isIntersecting; if (on && !was) requestAnimationFrame(tick); }).observe(box);
  if (glow) { box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }); box.addEventListener('pointerleave', () => { mx = my = -999; }); }
});

// Top photo: wild pixels follow the mouse or finger, then settle
const hero = document.querySelector('.hero'), wild = document.querySelector('.wild');
if (hero && wild && !still) {
  const x = wild.getContext('2d'), low = document.createElement('canvas'), src = hero.querySelector('video,img');
  const lime = getComputedStyle(document.documentElement).getPropertyValue('--accent');
  let cols, rows, size, cells = [], green = [], run = false;
  const ready = () => src && (src.naturalWidth || src.videoWidth);
  const lay = () => {
    const w = hero.clientWidth, h = hero.clientHeight; size = w < 700 ? 36 : 56;
    cols = Math.ceil(w / size); rows = Math.ceil(h / size); wild.width = cols * size; wild.height = rows * size; wild.style.width = cols * size + 'px'; wild.style.height = rows * size + 'px';
    cells = Array(cols * rows).fill(0); low.width = cols; low.height = rows;
    // a few green pixels, never behind the words
    const b = hero.getBoundingClientRect(), t = [...hero.querySelectorAll('h1,p,.btn')].map(n => n.getBoundingClientRect());
    green = cells.map((_, i) => { const l = b.left + i % cols * size, u = b.top + Math.floor(i / cols) * size; return Math.random() < .045 && !t.some(r => l < r.right && l + size > r.left && u < r.bottom && u + size > r.top); });
  };
  const sample = () => { const iw = src.naturalWidth || src.videoWidth, ih = src.naturalHeight || src.videoHeight, y = low.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(src, ...cover(iw, ih, cols, rows), 0, 0, cols, rows); return y.getImageData(0, 0, cols, rows).data; };
  let colour = null;
  const tick = () => {
    let busy = false; x.clearRect(0, 0, wild.width, wild.height);
    if (src.tagName === 'VIDEO') colour = sample();
    for (let i = 0; i < cells.length; i++) if (cells[i] > 0) {
      const v = cells[i]; cells[i] = Math.max(0, v - .022); busy = true;
      x.globalAlpha = Math.min(1, v * 1.6); x.fillStyle = green[i] ? lime : `rgb(${colour[i * 4]},${colour[i * 4 + 1]},${colour[i * 4 + 2]})`;
      x.fillRect(i % cols * size, Math.floor(i / cols) * size, size, size);
    }
    x.globalAlpha = 1; run = busy; if (busy) requestAnimationFrame(tick);
  };
  const go = () => { if (!run && ready()) { colour = sample(); run = true; requestAnimationFrame(tick); } };
  const begin = () => { lay(); for (let i = 0; i < cells.length; i++) cells[i] = .5 + Math.random() * 1.3; go(); };
  const stir = e => {
    if (!cells.length) return; const b = hero.getBoundingClientRect(), cx = Math.floor((e.clientX - b.left) / size), cy = Math.floor((e.clientY - b.top) / size), R = e.type === 'pointerdown' ? 4 : 2;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = cx + i, c = cy + j; if (a >= 0 && c >= 0 && a < cols && c < rows && Math.random() > Math.hypot(i, j) / (R + .6)) cells[c * cols + a] = Math.max(cells[c * cols + a], .75 + Math.random() * .4); }
    go();
  };
  if (src) { ready() ? begin() : src.addEventListener(src.tagName === 'VIDEO' ? 'loadeddata' : 'load', begin, { once: true }); }
  hero.addEventListener('pointermove', stir); hero.addEventListener('pointerdown', stir);
  addEventListener('resize', () => { if (hero.clientWidth !== wild.dataset.w * 1) { wild.dataset.w = hero.clientWidth; lay(); } });
  wild.dataset.w = hero.clientWidth;
}
