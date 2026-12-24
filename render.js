/* Turns content.json into the website's pages. The studio runs this every time you publish.
   Change the page structure here. Colours and layout are in assets/dive.css. */
globalThis.Render = (() => {
  const V = '5'; // raise this number after changing dive.css or dive.js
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
  const slug = s => String(s).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'service';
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
<link rel="stylesheet" href="assets/dive.css?v=${V}">
<style>:root{--accent:${accent};--on-accent:${ink}}</style>
<script src="assets/dive.js?v=${V}" defer></script>
</head>
<body class="${file === 'index.html' ? 'home' : file.split(/[-.]/)[0]}">
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="logo" href="index.html">${t.logo ? `<img src="${h(img(t.logo, true))}" alt="${h(t.site_name)}">` : h(t.site_name)}</a></header>
<nav class="dock" aria-label="Main">
  <a href="projects.html">${h(t.nav_work)}</a>
  <a href="services.html">${h(t.nav_services)}</a>
  <a href="index.html#about">${h(t.nav_about)}</a>
  <a class="talk" href="index.html#contact">${h(t.nav_contact)}</a>
  <output aria-hidden="true" hidden></output>
</nav>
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

    // Every project is a small pixel island. site.js draws it from the main photo.
    const grid = list => `<ul class="islands">
${list.map(p => `  <li><a href="${h(page(p))}">
    <span class="isle" data-seed="${h(p.id)}">${p.cover ? `<img src="${h(img(p.cover, true))}" alt=""${dims(p.cover)} loading="lazy">` : ''}</span>
    <span class="name"><strong>${h(p.title)}</strong>${p.category ? `<span>${h(p.category)}</span>` : ''}</span>
  </a></li>`).join('\n')}
</ul>`;
    const wave = c => `<div class="wave ${c}" aria-hidden="true"></div>`;
    const lead = t.work_text ? `<div class="lead">${paras(t.work_text)}</div>` : '';
    const shared = t.services_image || t.about_image || t.hero_image;
    // One picture (or video) that can turn into a print, a film, a drone shot, a phone feed or a website
    const stage = (s, own) => {
      const bg = ` style="background-image:url('${h(img(s.image || shared))}')"`;
      return `<div class="stage" data-look="${lookOf(s)}" aria-hidden="true">
      <div class="back"${bg}></div><div class="win"><u></u><u></u><u></u></div>
      <div class="pic"><div${bg}></div><video muted loop playsinline preload="none"${own && s.video ? ` src="uploads/${h(encodeURIComponent(s.video))}"` : ' hidden'}></video></div>
      <div class="film"><s></s></div>
      <div class="feed">${`<b${bg}></b>`.repeat(6)}</div>
      <div class="site"><strong>${h(t.services_mock || 'Your island, online')}</strong><b></b><b></b><b></b></div>
      <div class="corners"><u></u><u></u><u></u><u></u></div><div class="flash"></div>
    </div>`;
    };
    const phone = String(t.phone ?? '').replace(/\D/g, '');

    wrap('index.html', '', '', '', `
<section class="hero" data-m="120">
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
<section class="sea" id="projects" data-m="70">
  ${wave('up')}
  <div class="head"><h2>${h(t.work_title)}</h2>${lead}</div>
  ${grid(live.slice(0, 6))}
  <a class="more" href="projects.html">${h(t.work_all)}</a>
  <div class="drone" aria-hidden="true"></div>
</section>` : ''}
${t.surface_image ? `<section class="surface" data-m="2">${wave('up')}<img src="${h(img(t.surface_image))}" alt="" loading="lazy">${t.surface_text ? `<p>${h(t.surface_text)}</p>` : ''}</section>` : ''}
${c.services.length ? `
<section class="under" id="services" data-m="-6">
  <canvas class="bubbles" aria-hidden="true"></canvas>
  <div class="head"><h2>${h(t.services_title)}</h2><a class="more" href="services.html">${h(t.services_all || 'All services')}</a></div>
  <div class="show">
    ${stage(c.services[0])}
    <ul>
${c.services.map((s, i) => `      <li${i ? '' : ' class="on"'}><button type="button" data-look="${lookOf(s)}" data-pic="${h(img(s.image || shared))}"${s.video ? ` data-video="uploads/${h(encodeURIComponent(s.video))}"` : ''} aria-expanded="${!i}"><h3>${h(s.title)}</h3></button><div><p>${h(s.text).replace(/\n/g, '<br>')} <a href="services.html#${slug(s.title)}" aria-label="More about ${h(s.title)}">More</a></p></div></li>`).join('\n')}
    </ul>
  </div>
</section>` : ''}

<section class="about" id="about" data-m="-18">
  ${t.about_image ? `<img src="${h(img(t.about_image))}" alt="" loading="lazy">` : ''}${wave('up')}${wave('down')}
  <div><h2>${h(t.about_title)}</h2>${paras(t.about_text)}</div>
</section>
${c.clients.length ? `
<section class="clients" data-m="-27">
  <h2>${h(t.clients_title)}</h2>
  <ul>
${c.clients.map(k => { const i = k.image ? `<img src="${h(img(k.image, true))}" alt="${h(k.title)}" loading="lazy">` : `<span>${h(k.title)}</span>`, u = webUrl(k.url); return `    <li>${u ? `<a href="${h(u)}" target="_blank" rel="noopener">${i}</a>` : i}</li>`; }).join('\n')}
  </ul>
</section>` : ''}

<section class="contact" id="contact" data-m="-40">
  <canvas class="plankton" aria-hidden="true"></canvas>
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
<section class="sea all">
  <div class="head"><h1>${h(t.work_title)}</h1>${lead}</div>
  <div class="drone" aria-hidden="true"></div>
  ${live.length ? grid(live) : '<p>New projects are coming soon.</p>'}
</section>`);

    wrap('services.html', t.services_page || 'Services', t.services_page_text, c.services[0]?.image || shared, `
<div class="dive"><canvas class="bubbles" aria-hidden="true"></canvas>
<section class="tops">
  <h1>${h(t.services_page || 'What we do')}</h1>
  <div>${paras(t.services_page_text)}
    <ul>${c.services.map(s => `<li><a href="#${slug(s.title)}">${h(s.title)}</a></li>`).join('')}</ul></div>
</section>
${c.services.map(s => {
  const points = String(s.points ?? '').split('\n').map(x => x.trim()).filter(Boolean), work = live.filter(p => p.category && lookOf({ title: p.category }) === lookOf(s)).slice(0, 3);
  return `<section class="svc" id="${slug(s.title)}">
  <div class="frame">${stage(s, true)}${s.video ? '<button class="pause" type="button">Play video</button>' : ''}</div>
  <div class="info">
    <h2>${h(s.title)}</h2>
    <div class="big">${paras(s.text)}</div>
    ${paras(s.details)}
    ${points.length ? `<h3>${h(t.services_points || 'What you get')}</h3><ul>${points.map(x => `<li>${h(x)}</li>`).join('')}</ul>` : ''}
    ${work.length ? `<p class="seen">See it in ${work.map(p => `<a href="${h(page(p))}">${h(p.title)}</a>`).join(', ')}</p>` : ''}
    <a class="btn" href="index.html?need=${encodeURIComponent(s.title.toLowerCase())}#contact">${h(t.services_ask || 'Ask about this')}</a>
  </div>
</section>`; }).join('\n') || '<p class="wrap">Services are coming soon.</p>'}
</div>
<a class="next talkto" href="index.html#contact"><span>${h(t.services_end || 'Not sure what you need?')}</span><strong>${h(t.nav_contact)}</strong></a>`);

    live.forEach((p, i) => {
      const next = live.length > 1 ? live[(i + 1) % live.length] : null, video = embed(p.video);
      wrap(page(p), p.title, p.text.replace(/\s+/g, ' ').slice(0, 155), p.cover, `
<article>
  <header class="intro">
    <h1>${h(p.title)}</h1>
    <div>${p.category ? `<p class="cat">${h(p.category)}</p>` : ''}${paras(p.text)}</div>
  </header>
  ${wave('up')}
  <div class="gallery">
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
  /* Starting text for new boxes. Used once, and only where nothing has been written yet. */
  const START = {
    s1: ['We plan the location, style the shots and edit the final pictures, so your brand looks the same everywhere.', 'Shoot planning and location advice\nStyled product, room and food photos\nEdited pictures for web and social media'],
    s2: ['We take your film from the first idea to the final cut.', 'Concept and shot plan\nFilming, drone footage and interviews\nEditing, colour and music\nVersions for your website and social media'],
    s3: ['See your island, resort or boat the way guests see it from the seaplane.', '4K drone video\nHigh-resolution aerial photos\nTop-down shots of beaches, reefs and lagoons'],
    s4: ['We keep your pages active and looking like one brand.', 'Monthly content plan\nPhotos and short videos\nBranded posts and captions\nScheduled publishing'],
    s5: ['A website that shows your place well and is easy for you to change.', 'Design that fits your brand\nWorks well on phones\nHosting and support\nYour own photos and video on it'],
  };
  function fill(c) {
    const split = c.services.find(s => s.id === 's4')?.image || '';
    for (const [k, v] of Object.entries({ services_page: 'What we do', services_page_text: 'Choose one service, or let us do everything together.', services_points: 'What you get', services_ask: 'Ask about this', services_all: 'All services', services_end: 'Not sure what you need?', surface_image: split, surface_text: 'We work above the water, and under it.' })) c.text[k] ??= v;
    for (const s of c.services) if (s.details === undefined && s.points === undefined) [s.details, s.points] = START[s.id] || ['', ''];
    return c;
  }
  return { fill, pages, h, small, webUrl, embed, LOOKS, lookOf, V };
})();
