/* Turns content.json into the website's pages. The studio runs this every time you publish.
   Change the page structure here. Colours and layout are in assets/style.css. */
globalThis.Render = (() => {
  const V = '3'; // raise this number after changing style.css or site.js
  const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const small = n => n.replace(/\.(\w+)$/, '_s.$1');
  const img = (n, s) => n ? 'uploads/' + encodeURIComponent(s ? small(n) : n) : '';
  const paras = t => String(t ?? '').trim().split(/\n{2,}/).filter(Boolean).map(p => `<p>${h(p).replace(/\n/g, '<br>')}</p>`).join('\n');
  const webUrl = u => { u = String(u ?? '').trim(); return /^https?:\/\/[^\s<>"]+$/i.test(u) ? u : ''; };
  const embed = u => {
    let m = String(u ?? '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    m = String(u ?? '').match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? 'https://player.vimeo.com/video/' + m[1] : '';
  };
  const page = p => `project-${p.slug}.html`;
  // How each service is shown on the home page
  const LOOKS = { photo: 'Photo prints', video: 'Film', drone: 'Drone flight', social: 'Phone feed', website: 'Website' };
  const lookOf = s => LOOKS[s.look] ? s.look : /web|site|host/i.test(s.title) ? 'website' : /drone|aerial/i.test(s.title) ? 'drone' : /video|film|cinema/i.test(s.title) ? 'video' : /digital|social|content|market/i.test(s.title) ? 'social' : 'photo';

  function pages(c) {
    const t = c.text, out = {};
    const live = c.projects.filter(p => !p.hidden);
    const dims = n => c.sizes[n] ? ` width="${c.sizes[n][0]}" height="${c.sizes[n][1]}"` : '';
    const accent = /^#[0-9a-f]{6}$/i.test(t.accent) ? t.accent : '#ccff00';
    const [r, g, b] = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
    const ink = .299 * r + .587 * g + .114 * b > 130 ? '#0b0b0b' : '#ffffff';
    const base = webUrl(t.site_url).replace(/\/?$/, '/');

    const wrap = (file, title, desc, image, body) => {
      const full = title ? `${title} | ${t.site_name}` : t.seo_title;
      out[file] = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(full)}</title>
<meta name="description" content="${h(desc || t.seo_text)}">
<meta property="og:title" content="${h(title || t.seo_title)}">
<meta property="og:description" content="${h(desc || t.seo_text)}">${base.length > 1 ? `
<meta property="og:image" content="${h(base + img(image || t.hero_image))}">
<link rel="canonical" href="${h(base + (file === 'index.html' ? '' : file))}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0b">
<link rel="icon" href="assets/icon.png">
<link rel="stylesheet" href="assets/style.css?v=${V}">
<style>:root{--accent:${accent};--on-accent:${ink}}</style>
<script src="assets/site.js?v=${V}" defer></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar">
  <a class="logo" href="index.html">${t.logo ? `<img src="${h(img(t.logo, true))}" alt="${h(t.site_name)}">` : h(t.site_name)}</a>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav id="nav" aria-label="Main">
    <a href="projects.html">${h(t.nav_work)}</a>
    <a href="index.html#services">${h(t.nav_services)}</a>
    <a href="index.html#about">${h(t.nav_about)}</a>
    <a class="talk" href="index.html#contact">${h(t.nav_contact)}</a>
  </nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p>© ${new Date().getFullYear()} ${h(t.footer)}</p>
  <ul>${Object.entries({ instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn' }).filter(([k]) => webUrl(t[k])).map(([k, n]) => `<li><a href="${h(webUrl(t[k]))}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul>
</footer>
</body>
</html>
`;
    };

    const grid = list => `<ul class="projects">
${list.map(p => `  <li><a href="${h(page(p))}">
    <span class="shot">${p.cover ? `<img class="px" src="${h(img(p.cover))}" alt=""${dims(p.cover)} loading="lazy">` : ''}</span>
    <strong>${h(p.title)}</strong>${p.category ? `
    <span class="cat">${h(p.category)}</span>` : ''}
  </a></li>`).join('\n')}
</ul>`;
    const lead = t.work_text ? `<div class="lead">${paras(t.work_text)}</div>` : '';
    const shared = t.services_image || t.about_image || t.hero_image;
    const bg = ` style="background-image:url('${h(img(c.services[0]?.image || shared))}')"`;
    const phone = String(t.phone ?? '').replace(/\D/g, '');

    wrap('index.html', '', '', '', `
<section class="hero">
  ${t.hero_video ? `<video autoplay muted loop playsinline poster="${h(img(t.hero_image))}" src="uploads/${h(encodeURIComponent(t.hero_video))}"></video>
  <button class="pause" type="button">Pause video</button>` : t.hero_image ? `<img src="${h(img(t.hero_image))}" alt="" fetchpriority="high">` : ''}
  <canvas class="wild" aria-hidden="true"></canvas>
  <div>
    <h1>${h(t.hero_title)}</h1>
    <p>${h(t.hero_text).replace(/\n/g, '<br>')}</p>
    <a class="btn" href="#projects">${h(t.hero_button)}</a>
  </div>
</section>
${live.length ? `
<div id="projects">
  <div class="wrap work"><div class="head"><h2>${h(t.work_title)}</h2><a class="more" href="projects.html">${h(t.work_all)}</a></div>${lead}</div>
${live.slice(0, 3).map((p, i) => `  <section class="dive" aria-label="${h(p.title)}">
    <div class="stick">
      ${p.cover ? `<img src="${h(img(p.cover))}" alt=""${dims(p.cover)}>` : ''}
      <canvas aria-hidden="true"></canvas>
      <div class="alt" aria-hidden="true"><b>120 m</b><i><s></s></i></div>
      <a href="${h(page(p))}">${p.category ? `<span>${h(p.category)}</span>` : ''}<strong>${h(p.title)}</strong><em>Open project</em></a>
    </div>
  </section>`).join('\n')}
  ${live.length > 3 ? `<div class="wrap rest">${grid(live.slice(3, 7))}</div>` : ''}
</div>` : ''}
${c.services.length ? `
<section class="wrap" id="services">
  <h2>${h(t.services_title)}</h2>
  <div class="show">
    <div class="stage" data-look="${lookOf(c.services[0])}" aria-hidden="true">
      <div class="back"${bg}></div><div class="win"><u></u><u></u><u></u></div>
      <div class="pic"><div${bg}></div><video muted loop playsinline preload="none" hidden></video></div>
      <div class="film"><s></s></div>
      <div class="feed">${`<b${bg}></b>`.repeat(6)}</div>
      <div class="site"><strong>${h(t.services_mock || 'Your island, online')}</strong><b></b><b></b><b></b></div>
      <div class="corners"><u></u><u></u><u></u><u></u></div><div class="flash"></div>
    </div>
    <ul>
${c.services.map((s, i) => `      <li${i ? '' : ' class="on"'}><button type="button" data-look="${lookOf(s)}" data-pic="${h(img(s.image || shared))}"${s.video ? ` data-video="uploads/${h(encodeURIComponent(s.video))}"` : ''} aria-expanded="${!i}"><h3>${h(s.title)}</h3></button><div><p>${h(s.text).replace(/\n/g, '<br>')}</p></div></li>`).join('\n')}
    </ul>
  </div>
</section>` : ''}

<section class="about" id="about">
  ${t.about_image ? `<img src="${h(img(t.about_image))}" alt="" loading="lazy">` : ''}
  <div><h2>${h(t.about_title)}</h2>${paras(t.about_text)}</div>
</section>
${c.clients.length ? `
<section class="wrap clients">
  <h2>${h(t.clients_title)}</h2>
  <ul>
${c.clients.map(k => { const i = k.image ? `<img src="${h(img(k.image, true))}" alt="${h(k.title)}" loading="lazy">` : `<span>${h(k.title)}</span>`, u = webUrl(k.url); return `    <li>${u ? `<a href="${h(u)}" target="_blank" rel="noopener">${i}</a>` : i}</li>`; }).join('\n')}
  </ul>
</section>` : ''}

<section class="contact" id="contact">
  <div>
    <h2>${h(t.contact_title)}</h2>
    ${paras(t.contact_text)}
    <address>
      ${t.email ? `<a href="mailto:${h(t.email)}">${h(t.email)}</a>` : ''}
      ${phone ? `<a href="tel:+${phone}">${h(t.phone)}</a>
      <a href="https://wa.me/${phone}" target="_blank" rel="noopener">WhatsApp</a>` : ''}
    </address>
  </div>
  <form id="ask" data-email="${h(t.email)}" data-phone="${phone}">
    <p class="say">Hello, I’m <input name="name" required maxlength="100" autocomplete="name" placeholder="your name" aria-label="Your name">.${c.services.length ? `
    I need <select name="service" aria-label="What you need"><option value="your help">your help</option>${c.services.map(s => `<option value="${h(s.title.toLowerCase())}">${h(s.title.toLowerCase())}</option>`).join('')}</select>` : ' I need your help'}
    for <input name="place" maxlength="100" placeholder="my guesthouse" aria-label="Your business or place">,
    around <input name="when" maxlength="60" placeholder="March" aria-label="When">.</p>
    <label>Anything else? (optional)<textarea name="message" rows="3" maxlength="1500"></textarea></label>
    <div class="send">${phone ? `<button class="btn" value="whatsapp">${h(t.contact_button)}</button>` : ''}${t.email ? `<button class="btn${phone ? ' second' : ''}" value="email">${h(t.contact_button2)}</button>` : ''}</div>
    <p id="sent" role="status" hidden></p>
  </form>
</section>`);

    wrap('projects.html', t.work_title, '', '', `
<section class="wrap first">
  <h1>${h(t.work_title)}</h1>
  ${lead}
  ${live.length ? grid(live) : '<p>New projects are coming soon.</p>'}
</section>`);

    live.forEach((p, i) => {
      const next = live.length > 1 ? live[(i + 1) % live.length] : null, video = embed(p.video);
      wrap(page(p), p.title, p.text.replace(/\s+/g, ' ').slice(0, 155), p.cover, `
<article>
  <header class="wrap first intro">
    <h1>${h(p.title)}</h1>
    <div>${p.category ? `<p class="cat">${h(p.category)}</p>` : ''}${paras(p.text)}</div>
  </header>
  <div class="wrap gallery">
    ${video ? `<iframe src="${h(video)}" title="${h(p.title)} video" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>` : ''}
${[p.cover, ...p.photos].filter(Boolean).map((f, n) => `    <a href="${h(img(f))}"><img${n ? '' : ' class="px"'} src="${h(img(f))}" alt="${h(p.title)}, photo ${n + 1}"${dims(f)}${n ? ' loading="lazy"' : ''}></a>`).join('\n')}
  </div>
  ${next ? `<a class="next" href="${h(page(next))}"><span>Next project</span><strong>${h(next.title)}</strong></a>` : ''}
</article>
<dialog class="viewer" aria-label="Photo viewer"><img alt=""><button data-go="-1" type="button">Previous</button><button data-go="1" type="button">Next</button><button data-go="0" type="button">Close</button></dialog>`);
    });

    out['404.html'] = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | ${h(t.site_name)}</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;background:#0b0b0b;color:#f4f4f1;font:1.1rem/1.5 system-ui,sans-serif}h1{margin:0;font-size:2.4rem}a{color:${accent}}</style></head><body><h1>Page not found</h1><a href="${h(base.length > 1 ? base : '/')}">Go to the home page</a></body></html>\n`;
    return out;
  }
  return { pages, h, small, webUrl, embed, LOOKS, lookOf };
})();
