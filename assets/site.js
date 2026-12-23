// Phone menu
const menu = document.querySelector('.menu'), nav = document.getElementById('nav');
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });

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
const stage = document.querySelector('.stage'), picks = [...document.querySelectorAll('.show li')];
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

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const cover = (iw, ih, w, h) => { const k = Math.max(w / iw, h / ih); return [(iw - w / k) / 2, (ih - h / k) / 2, w / k, h / k]; };

// Projects: the photo starts far below as a few big pixels, and sharpens as you scroll down to it
const dives = still ? [] : [...document.querySelectorAll('.dive')].map(el => {
  const box = el.firstElementChild, img = box.querySelector('img'), c = box.querySelector('canvas');
  return { el, box, img, c, x: c.getContext('2d'), alt: box.querySelector('.alt b'), tiny: document.createElement('canvas'), thumb: null };
});
if (!still) document.documentElement.classList.add('js');
function fly(d) {
  const r = d.el.getBoundingClientRect(), vh = d.box.clientHeight, W = d.box.clientWidth;
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp((d.box.offsetTop) / Math.max(1, r.height - vh) / .82), e = p * p * (3 - 2 * p);
  d.box.style.setProperty('--p', p.toFixed(3)); d.alt.textContent = Math.round(120 * (1 - p)) + ' m';
  if (!d.img || !d.img.naturalWidth) return;
  const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(W * dpr), ch = Math.round(vh * dpr);
  if (d.c.width !== cw || d.c.height !== ch) { d.c.width = cw; d.c.height = ch; }
  const iw = d.img.naturalWidth, ih = d.img.naturalHeight, x = d.x;
  if (!d.thumb) { d.thumb = document.createElement('canvas'); d.thumb.width = 192; d.thumb.height = Math.max(1, Math.round(192 * ih / iw)); const t = d.thumb.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(d.img, 0, 0, d.thumb.width, d.thumb.height); }
  const start = Math.min(cw * .34, ch * .42), w = start + (cw - start) * e, h = start * .8 + (ch - start * .8) * e;
  const left = (cw - w) / 2, top = (ch * .4 - start * .4) * (1 - e), cols = 6 * 2 ** Math.floor(p * 8);
  x.clearRect(0, 0, cw, ch);
  if (cols > 300 || p >= .9) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(d.img, ...cover(iw, ih, w, h), left, top, w, h); return; }
  const from = cols < 90 ? d.thumb : d.img, fw = from.width === 192 && from === d.thumb ? 192 : iw, fh = from === d.thumb ? d.thumb.height : ih;
  d.tiny.width = cols; d.tiny.height = Math.max(1, Math.round(cols * h / w));
  d.tiny.getContext('2d').drawImage(from, ...cover(fw, fh, w, h), 0, 0, d.tiny.width, d.tiny.height);
  x.imageSmoothingEnabled = false; x.drawImage(d.tiny, left, top, w, h);
}
let due = false;
const all = () => { due = false; dives.forEach(fly); };
const ping = () => { if (!due) { due = true; requestAnimationFrame(all); } };
if (dives.length) { addEventListener('scroll', ping, { passive: true }); addEventListener('resize', ping); dives.forEach(d => d.img && (d.img.complete ? 0 : d.img.addEventListener('load', ping))); ping(); }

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
