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

// Contact form: opens WhatsApp or the visitor's email app with the message filled in
const ask = document.getElementById('ask');
if (ask) ask.addEventListener('submit', e => {
  e.preventDefault();
  const v = n => (ask.elements[n]?.value || '').trim(), sent = document.getElementById('sent');
  const text = `Hello, my name is ${v('name')}.\n${v('service') ? `I need: ${v('service')}\n` : ''}\n${v('message')}`;
  if (e.submitter?.value === 'email') location.href = `mailto:${ask.dataset.email}?subject=${encodeURIComponent('Project enquiry from ' + v('name'))}&body=${encodeURIComponent(text)}`;
  else window.open(`https://wa.me/${ask.dataset.phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  sent.hidden = false;
  sent.textContent = e.submitter?.value === 'email' ? `Your email app should open. Press send there. If it doesn’t open, write to ${ask.dataset.email}.` : 'WhatsApp should open in a new tab. Press send there.';
});
