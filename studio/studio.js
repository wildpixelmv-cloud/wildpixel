/* The private studio. It changes content.json, photos and pages in your GitHub project.
   Nobody can change anything without your GitHub key. */
const { h, small, webUrl, embed } = Render;
const app = document.getElementById('app');
const copy = x => JSON.parse(JSON.stringify(x));
const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, '0')).join('');

/* Texts and photos you can change. [key, label, type, help] */
const FIELDS = {
  'Top of the home page': [['hero_title', 'Big heading'], ['hero_text', 'Text under the heading', 'long'], ['hero_button', 'Button'], ['hero_image', 'Photo', 'image', 'A wide photo works best.'], ['hero_video', 'Video', 'video', 'Optional MP4, up to 25 MB. It plays silently instead of the photo.']],
  'Contact details': [['email', 'Email', 'email'], ['phone', 'Phone and WhatsApp', '', 'Include the country code, for example +960.'], ['instagram', 'Instagram link', 'url', 'Leave a link empty to hide it.'], ['facebook', 'Facebook link', 'url'], ['tiktok', 'TikTok link', 'url'], ['linkedin', 'LinkedIn link', 'url']],
  'About': [['about_title', 'Heading'], ['about_text', 'Text', 'long', 'Leave an empty line to start a new paragraph.'], ['about_image', 'Photo', 'image']],
  'Contact section': [['contact_title', 'Heading'], ['contact_text', 'Text', 'long'], ['contact_button', 'WhatsApp button'], ['contact_button2', 'Email button']],
  'Section headings': [['work_title', 'Projects heading'], ['work_text', 'Projects text (optional)', 'long'], ['work_all', 'Link to all projects', '', ''], ['services_title', 'Services heading'], ['services_image', 'Services picture', 'image', 'One strong photo. It changes shape for each service.'], ['services_mock', 'Words on the example website'], ['clients_title', 'Clients heading']],
  'Menu and footer': [['nav_work', 'Projects link'], ['nav_services', 'Services link'], ['nav_about', 'About link'], ['nav_contact', 'Contact button'], ['footer', 'Footer']],
  'Brand and Google': [['site_name', 'Business name'], ['logo', 'Logo', 'logo', 'A PNG with a see-through background.'], ['accent', 'Main colour', 'color'], ['seo_title', 'Title in Google'], ['seo_text', 'Description in Google', 'long'], ['site_url', 'Website address', 'url', 'For example https://www.yourdomain.com. Used for link previews on WhatsApp and Facebook.']],
};
const TABS = { projects: 'Projects', text: 'Text and photos', services: 'Services', clients: 'Clients' };
const ONE = { projects: 'project', services: 'service', clients: 'client' };

const S = { key: '', repo: '', branch: '', head: '', c: null, base: '', files: new Map(), busy: false, note: null };
const mem = { get(s, k) { try { return s.getItem(k) || ''; } catch { return ''; } }, set(s, k, v) { try { v ? s.setItem(k, v) : s.removeItem(k); } catch {} } };
const dirty = () => S.c && JSON.stringify(S.c) !== S.base;

/* ---------- Talking to GitHub ---------- */
async function api(path, method = 'GET', body, raw) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${S.repo}${path}`, { method, cache: 'no-store', headers: { Authorization: `Bearer ${S.key}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, body: body && JSON.stringify(body) });
  } catch { throw Error('Could not reach GitHub. Check your internet and try again.'); }
  if (r.ok) return raw ? r.text() : r.json();
  const why = (await r.json().catch(() => ({}))).message || '';
  const e = Error(r.status === 401 ? 'GitHub did not accept that key. It may be wrong or expired.'
    : r.status === 403 || r.status === 429 ? (/rate limit/i.test(why) ? 'GitHub is busy with too many requests. Wait a few minutes and try again.' : 'Your key is not allowed to save. Give it “Contents: Read and write” for this project.')
    : r.status === 404 ? 'GitHub could not find that project. Check its name, and that your key has access to it.'
    : `GitHub said: ${why || r.status}`);
  e.status = r.status; throw e;
}
async function load() {
  const info = await api(''); S.branch = info.default_branch;
  S.head = (await api(`/git/ref/heads/${S.branch}`)).object.sha;
  S.c = JSON.parse(await api(`/contents/content.json?ref=${S.head}`, 'GET', null, true));
  S.base = JSON.stringify(S.c);
}
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
const used = c => { const f = new Set([c.text.logo, c.text.hero_image, c.text.hero_video, c.text.about_image, c.text.services_image]); c.projects.forEach(p => [p.cover, ...p.photos].forEach(x => f.add(x))); [...c.services, ...c.clients].forEach(x => f.add(x.image)); f.delete(''); f.delete(undefined); return f; };
const slugify = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '') || 'project';

function check(c) { // tidy up and find mistakes before anything goes live
  for (const k of ['projects', 'services', 'clients']) for (const x of c[k]) {
    x.title = x.title.trim();
    if (!x.title) throw Object.assign(Error(`Please add a name for this ${ONE[k]}.`), { at: `${k}/${x.id}` });
  }
  const link = u => { u = u.trim(); if (!u) return ''; if (!/^https?:/i.test(u)) u = 'https://' + u; if (!webUrl(u)) throw Error(`This link does not look right: ${u}`); return u; };
  for (const k of ['instagram', 'facebook', 'tiktok', 'linkedin', 'site_url']) c.text[k] = link(c.text[k] || '');
  c.clients.forEach(x => x.url = link(x.url || ''));
  c.text.email = c.text.email.trim();
  if (c.text.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.text.email)) throw Object.assign(Error('Please check the email address.'), { at: 'text' });
  const slugs = new Set(c.projects.map(p => p.slug).filter(Boolean));
  for (const p of c.projects) {
    if (p.video.trim() && !embed(p.video)) throw Object.assign(Error('Please use a YouTube or Vimeo link for the video.'), { at: `projects/${p.id}` });
    if (!p.slug) { const b = slugify(p.title); let s = b, n = 2; while (slugs.has(s)) s = `${b}-${n++}`; slugs.add(p.slug = s); }
  }
  if (!c.text.site_url && location.protocol === 'https:') c.text.site_url = new URL('../', location.href).href;
}
async function publish() {
  if (S.busy) return;
  S.busy = true; const status = m => { const b = app.querySelector('.bar'); b.hidden = false; b.querySelector('p').textContent = m; b.querySelector('button').disabled = true; };
  app.querySelector('main').inert = app.querySelector('nav').inert = true;
  try {
    const c = copy(S.c); check(c); status('Publishing…');
    const keep = used(c); for (const n of Object.keys(c.sizes)) if (!keep.has(n)) delete c.sizes[n];
    const head = (await api(`/git/ref/heads/${S.branch}`)).object.sha;
    if (head !== S.head) {
      const now = JSON.stringify(JSON.parse(await api(`/contents/content.json?ref=${head}`, 'GET', null, true)));
      if (now !== S.base) throw Error('The website was changed from another computer or tab. Copy any text you need, then reload this page.');
    }
    const old = await api(`/git/trees/${head}?recursive=1`), have = new Set(old.tree.filter(x => x.type === 'blob').map(x => x.path)), tree = [];
    const add = [...S.files].filter(([n]) => keep.has(n.replace(/_s(\.\w+)$/, '$1')) || keep.has(n)); let i = 0;
    for (const [n, f] of add) {
      status(`Uploading ${++i} of ${add.length}…`);
      f.sha ||= (await api('/git/blobs', 'POST', { content: await b64(f.blob), encoding: 'base64' })).sha;
      tree.push({ path: 'uploads/' + n, mode: '100644', type: 'blob', sha: f.sha });
    }
    status('Updating pages…');
    const text = { ...Render.pages(c), 'content.json': JSON.stringify(c, null, 4) + '\n', '.nojekyll': '' };
    for (const [path, content] of Object.entries(text)) tree.push({ path, mode: '100644', type: 'blob', content });
    const gone = new Set([...have].filter(p => /^project-[^/]+\.html$/.test(p) && !(p in text)));
    for (const n of used(JSON.parse(S.base))) if (!keep.has(n)) for (const p of ['uploads/' + n, 'uploads/' + small(n)]) if (have.has(p)) gone.add(p);
    gone.forEach(path => tree.push({ path, mode: '100644', type: 'blob', sha: null }));
    const parent = await api(`/git/commits/${head}`);
    const t = await api('/git/trees', 'POST', { base_tree: parent.tree.sha, tree });
    const commit = await api('/git/commits', 'POST', { message: 'Update website from the studio', tree: t.sha, parents: [head] });
    await api(`/git/refs/heads/${S.branch}`, 'PATCH', { sha: commit.sha, force: false });
    S.head = commit.sha; S.c = c; S.base = JSON.stringify(c);
    S.note = ['Published. Your website will show the changes in a minute or two.'];
  } catch (e) { S.note = [e.message, true]; if (e.at) history.replaceState(null, '', '#' + e.at); }
  S.busy = false; draw(); scrollTo(0, 0);
}

/* ---------- Photos ---------- */
const canvasBlob = (pic, max, type, q) => new Promise((ok, no) => {
  const k = Math.min(1, max / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  const x = c.getContext('2d'); if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
  x.imageSmoothingQuality = 'high'; x.drawImage(pic, 0, 0, c.width, c.height);
  c.toBlob(b => b ? ok({ blob: b, size: [c.width, c.height] }) : no(Error('That picture is too big for this browser.')), type, q);
});
async function addFile(file, kind) {
  const id = new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + newId();
  const put = (n, blob) => S.files.set(n, { blob, url: URL.createObjectURL(blob) });
  if (kind === 'video') {
    if (!/^video\/(mp4|webm)$/.test(file.type)) throw Error('Please use an MP4 or WebM video.');
    if (file.size > 25e6) throw Error('That video is bigger than 25 MB. Make it shorter or smaller, or put it on YouTube.');
    const n = `${id}.${file.type.slice(6)}`; put(n, file); return n;
  }
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error(`${file.name}: please use a JPG, PNG or WebP picture.`);
  let pic; try { pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw Error(`${file.name}: this picture could not be opened.`); }
  const logo = kind === 'logo', type = logo ? 'image/png' : 'image/jpeg', n = `${id}.${logo ? 'png' : 'jpg'}`;
  const big = await canvasBlob(pic, logo ? 800 : 2000, type, .86), sm = await canvasBlob(pic, logo ? 500 : 900, type, .82);
  pic.close(); put(n, big.blob); put(small(n), sm.blob); S.c.sizes[n] = big.size; return n;
}
const src = (n, s) => { const k = s ? small(n) : n; return S.files.get(k)?.url || '../uploads/' + encodeURIComponent(k); };
// A photo published a moment ago may not be on the website yet, so take it from GitHub
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && !i.dataset.retry && i.src.includes('/uploads/')) { i.dataset.retry = 1; i.src = `https://raw.githubusercontent.com/${S.repo}/${S.head}/uploads/${i.src.split('/uploads/')[1]}`; } }, true);

/* ---------- Screens ---------- */
const note = () => { const n = S.note; S.note = null; return n ? `<p class="note${n[1] ? ' bad" role="alert' : '" role="status'}">${h(n[0])}</p>` : ''; };
const btn = (act, label, cls = '', aria = '') => `<button type="button" class="small ${cls}" data-act="${h(act)}"${aria ? ` aria-label="${h(aria)}"` : ''}>${label}</button>`;
function field(path, value, [, label, type = '', help = '']) {
  const id = 'f_' + path.replace(/\W/g, '_'), tip = help ? `<small>${h(help)}</small>` : '';
  if (['image', 'logo', 'video'].includes(type)) return `<div class="field pic"><label for="${id}">${h(label)}</label><div class="prev${type === 'logo' ? ' dark' : ''}">${value ? type === 'video' ? `<video src="${h(src(value))}" muted controls></video>` : `<img src="${h(src(value, true))}" alt="">` : '<span>Nothing chosen yet</span>'}</div>
    <input id="${id}" type="file" data-file="${h(path)}" data-kind="${type}" accept="${type === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'}">${tip}${value ? `<div>${btn('clear|' + path, 'Remove it', 'bad')}</div>` : ''}</div>`;
  if (type === 'look') return `<label>${h(label)}<select data-k="${h(path)}">${Object.entries(Render.LOOKS).map(([k, n]) => `<option value="${k}"${k === value ? ' selected' : ''}>${n}</option>`).join('')}</select>${tip}</label>`;
  if (type === 'check') return `<label class="tick"><input type="checkbox" data-k="${h(path)}"${value ? ' checked' : ''}> ${h(label)}</label>`;
  return `<label>${h(label)}${type === 'long' ? `<textarea rows="4" maxlength="5000" data-k="${h(path)}">${h(value)}</textarea>` : `<input type="${type === 'color' ? 'color' : 'text'}" maxlength="300" data-k="${h(path)}" value="${h(value)}">`}${tip}</label>`;
}
const at = path => { const p = path.split('.'); return p[0] === 'text' ? [S.c.text, p[1]] : [S.c[p[0]].find(x => x.id === p[1]), p[2]]; };

function screen() {
  const [tab, id] = location.hash.slice(1).split('/');
  if (tab === 'text') return `<h1>Text and photos</h1><div class="edit">${Object.entries(FIELDS).map(([g, f], i) => `<details${i < 2 ? ' open' : ''}><summary>${h(g)}</summary>${f.map(x => field('text.' + x[0], S.c.text[x[0]] ?? '', x)).join('')}</details>`).join('')}</div>`;
  const kind = ONE[tab] ? tab : 'projects', x = id && S.c[kind].find(y => y.id === id);
  if (x) {
    const p = `${kind}.${x.id}.`, f = (k, ...a) => field(p + k, x[k] ?? '', [k, ...a]);
    return `<a class="back" href="#${kind}">Back to ${TABS[kind].toLowerCase()}</a><h1>${h(x.title || 'New ' + ONE[kind])}</h1><div class="edit">${f('title', 'Name')}${
      kind === 'projects' ? f('category', 'Type of work', '', 'For example: Drone photography, Video, Website.') + f('text', 'Description', 'long') + f('cover', 'Main photo', 'image') + f('video', 'Video link (optional)', '', 'A YouTube or Vimeo link. The video plays on the project page.') + f('hidden', 'Hide this project from the website', 'check')
      : kind === 'services' ? f('text', 'Description', 'long') + field(p + 'look', Render.lookOf(x), ['look', 'How it is shown', 'look', 'What the picture turns into when someone chooses this service.'])
      : f('url', 'Website link (optional)') + f('image', 'Logo', 'logo', 'Use a light logo with a see-through background (PNG). It sits on black.')}</div>${
      kind === 'projects' ? `<section id="photos"><h2>More photos</h2><div class="drop"><label>Add photos<input type="file" multiple data-many="${x.id}" accept="image/jpeg,image/png,image/webp"></label><p id="progress" role="status">Choose several at once, or drop them here.</p></div>
      <ul class="photos">${x.photos.map((n, i) => `<li><img src="${h(src(n, true))}" alt="Photo ${i + 1}"><div>${i ? btn(`photo|${x.id}|${i}|up`, '←', '', `Move photo ${i + 1} earlier`) : ''}${i < x.photos.length - 1 ? btn(`photo|${x.id}|${i}|down`, '→', '', `Move photo ${i + 1} later`) : ''}${btn(`photo|${x.id}|${i}|cover`, 'Make main')}${btn(`photo|${x.id}|${i}|remove`, 'Delete', 'bad')}</div></li>`).join('')}</ul></section>` : ''}`;
  }
  return `<div class="row"><h1>${TABS[kind]}</h1><button type="button" data-act="add|${kind}">Add a ${ONE[kind]}</button></div>${S.c[kind].length ? '' : `<p class="empty">Nothing here yet. Add your first ${ONE[kind]}.</p>`}<ul class="list">${S.c[kind].map((y, i, all) => {
    const pic = kind === 'services' ? '' : y.cover ?? y.image, info = kind === 'projects' ? [y.category, `${y.photos.length + (y.cover ? 1 : 0)} photos`, y.hidden ? 'hidden' : ''].filter(Boolean).join(', ') : (y.text ?? y.url ?? '').slice(0, 90);
    return `<li><a href="#${kind}/${y.id}">${kind === 'services' ? '' : `<span class="thumb${kind === 'clients' ? ' logo' : ''}">${pic ? `<img src="${h(src(pic, true))}" alt="">` : ''}</span>`}<span><strong>${h(y.title || 'No name yet')}</strong><small>${h(info)}</small></span></a><div>${i ? btn(`move|${kind}|${i}|-1`, '↑', '', `Move ${y.title} up`) : ''}${i < all.length - 1 ? btn(`move|${kind}|${i}|1`, '↓', '', `Move ${y.title} down`) : ''}${btn(`delete|${kind}|${i}`, 'Delete', 'bad', `Delete ${y.title}`)}</div></li>`; }).join('')}</ul>`;
}
function bar() { const b = app.querySelector('.bar'); if (b && !S.busy) b.hidden = !dirty(); }
function draw() {
  if (!S.c) return login();
  const tab = TABS[location.hash.slice(1).split('/')[0]] ? location.hash.slice(1).split('/')[0] : 'projects';
  app.innerHTML = `<header><strong>Wildpixel Studio</strong><a href="../index.html" target="_blank">View website</a>${btn('logout', 'Log out')}</header>
  <nav aria-label="Studio">${Object.entries(TABS).map(([k, n]) => `<a href="#${k}"${k === tab ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>
  <main>${note()}${screen()}</main><div class="bar" hidden><p>You have changes that are not on the website yet.</p><button type="button" data-act="publish">Publish</button></div>`;
  bar();
}
function guess() { // works out the project name from the website address on GitHub Pages
  const m = location.hostname.match(/^([\w-]+)\.github\.io$/i); if (!m) return '';
  const first = location.pathname.split('/').filter(Boolean); return `${m[1]}/${first.length > 1 && !/\.html$/.test(first[1]) ? first[0] : m[1] + '.github.io'}`;
}
function login() {
  app.innerHTML = `<main class="door"><h1>Wildpixel Studio</h1>${note()}<form id="in">
    <label>GitHub project<input name="repo" required placeholder="yourname/wildpixel" value="${h(mem.get(localStorage, 'wp_repo') || guess())}" autocapitalize="off" spellcheck="false"></label>
    <label>Your key<input name="key" type="password" required autocomplete="current-password"><small>The GitHub key that starts with github_pat_. Treat it like a password.</small></label>
    <label class="tick"><input type="checkbox" name="stay"> Stay logged in on this computer</label><button>Log in</button></form></main>`;
}

/* ---------- Clicks and typing ---------- */
app.addEventListener('submit', async e => {
  e.preventDefault(); if (e.target.id !== 'in') return;
  const f = e.target.elements, b = e.target.querySelector('button');
  S.repo = f.repo.value.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/(\.git)?\/?$/, ''); S.key = f.key.value.trim();
  if (!/^[\w.-]+\/[\w.-]+$/.test(S.repo)) { S.note = ['Write the project like this: yourname/wildpixel', true]; return login(); }
  b.disabled = true; b.textContent = 'Logging in…';
  try { await load(); mem.set(localStorage, 'wp_repo', S.repo); mem.set(f.stay.checked ? localStorage : sessionStorage, 'wp_key', S.key); }
  catch (x) { S.c = null; S.key = ''; S.note = [x.message, true]; mem.set(localStorage, 'wp_repo', S.repo); }
  draw();
});
app.addEventListener('input', e => { const k = e.target.dataset.k; if (!k) return; const [o, p] = at(k); o[p] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; bar(); });
async function many(id, files) {
  const p = S.c.projects.find(x => x.id === id), bad = []; files = [...files]; if (S.busy || !files.length) return;
  S.busy = true; app.querySelectorAll('button,input').forEach(b => b.disabled = true);
  for (let i = 0; i < files.length; i++) {
    const t = document.getElementById('progress'); if (t) t.textContent = `Preparing photo ${i + 1} of ${files.length}…`;
    if (p.photos.length >= 100) { bad.push('A project can have up to 100 photos.'); break; }
    try { p.photos.push(await addFile(files[i], 'image')); } catch (x) { bad.push(x.message); }
  }
  S.busy = false; if (bad.length) S.note = [bad.join(' '), true]; draw(); if (bad.length) scrollTo(0, 0); else document.getElementById('photos')?.scrollIntoView();
}
app.addEventListener('change', async e => {
  const d = e.target.dataset; if (d.many) return many(d.many, e.target.files);
  if (!d.file || !e.target.files[0] || S.busy) return;
  S.busy = true; const y = scrollY; app.querySelectorAll('button').forEach(b => b.disabled = true);
  try { const n = await addFile(e.target.files[0], d.kind), [o, p] = at(d.file); o[p] = n; } catch (x) { S.note = [x.message, true]; }
  S.busy = false; const bad = S.note; const open = [...app.querySelectorAll('details')].map(x => x.open);
  draw(); app.querySelectorAll('details').forEach((x, i) => x.open = open[i]); scrollTo(0, bad ? 0 : y);
});
['dragover', 'dragleave', 'drop'].forEach(n => app.addEventListener(n, e => { const b = e.target.closest?.('.drop'); if (n !== 'dragleave') e.preventDefault(); if (!b) return; b.classList.toggle('over', n === 'dragover'); if (n === 'drop') many(b.querySelector('input').dataset.many, e.dataTransfer.files); }));
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || S.busy) return;
  const [act, a, i, j] = b.dataset.act.split('|'), y = scrollY;
  if (act === 'publish') return publish();
  if (act === 'logout') { if (dirty() && !confirm('You have changes that are not published. Log out and lose them?')) return; mem.set(localStorage, 'wp_key', ''); mem.set(sessionStorage, 'wp_key', ''); S.c = null; S.key = ''; S.files.clear(); return login(); }
  if (act === 'add') { const x = { id: newId(), title: '', ...(a === 'projects' ? { slug: '', category: '', text: '', cover: '', photos: [], video: '', hidden: false } : a === 'services' ? { text: '', look: 'photo' } : { image: '', url: '' }) }; a === 'projects' ? S.c[a].unshift(x) : S.c[a].push(x); location.hash = `${a}/${x.id}`; return; }
  if (act === 'delete') { if (!confirm(`Delete ${S.c[a][i].title || 'this ' + ONE[a]}? It goes from the website when you publish.`)) return; S.c[a].splice(i, 1); }
  if (act === 'move') { const l = S.c[a], k = +i + +j; [l[i], l[k]] = [l[k], l[i]]; }
  if (act === 'clear') { const [o, p] = at(a); o[p] = ''; }
  if (act === 'photo') {
    const p = S.c.projects.find(x => x.id === a), l = p.photos, n = +i;
    if (j === 'remove') l.splice(n, 1); else if (j === 'cover') { const c = p.cover; p.cover = l[n]; c ? l[n] = c : l.splice(n, 1); } else { const k = n + (j === 'up' ? -1 : 1); [l[n], l[k]] = [l[k], l[n]]; }
  }
  const open = [...app.querySelectorAll('details')].map(x => x.open); draw(); app.querySelectorAll('details').forEach((x, n) => x.open = open[n]); scrollTo(0, y);
});
addEventListener('hashchange', () => { if (S.c && !S.busy) { draw(); scrollTo(0, 0); } });
addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });

/* ---------- Start ---------- */
(async () => {
  S.repo = mem.get(localStorage, 'wp_repo'); S.key = mem.get(sessionStorage, 'wp_key') || mem.get(localStorage, 'wp_key');
  if (S.key && S.repo) try { await load(); } catch (e) { S.c = null; S.note = [e.message, true]; }
  draw();
})();
