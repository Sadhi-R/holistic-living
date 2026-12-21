import fs from 'node:fs';
import path from 'node:path';
import { site } from './src/config.mjs';
import { loadEnv } from './src/lib/env.mjs';
import { getChrome, localePrefix, localizeHtml, withLocalePath } from './src/i18n/index.mjs';

loadEnv();

const siteUrl = (process.env.PUBLIC_SITE_URL || `http://localhost:${site.defaultPort}`).replace(/\/$/, '');
const siteHostname = new URL(siteUrl).hostname;
const isLocalBuild = siteHostname === 'localhost' || siteHostname === '127.0.0.1' || siteHostname === '[::1]';
const metaPixelCode =
  site.metaPixelId && !isLocalBuild
    ? `  <!-- Meta Pixel Code -->
  <script>
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '${site.metaPixelId}');
  fbq('track', 'PageView');
  </script>
  <noscript><img height="1" width="1" style="display:none"
  src="https://www.facebook.com/tr?id=${site.metaPixelId}&ev=PageView&noscript=1"
  /></noscript>
  <!-- End Meta Pixel Code -->
`
    : '';
const root = process.cwd();
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
copyDir(path.join(root, 'public'), dist);

const locales = [
  { lang: 'en', dir: path.join(root, 'src', 'content') },
  { lang: 'te', dir: path.join(root, 'src', 'content-te') },
];

const allPages = [];

for (const { lang, dir } of locales) {
  if (!fs.existsSync(dir)) {
    throw new Error(`Missing content directory for ${lang}: ${dir}`);
  }
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.html'));
  for (const file of files) {
    const page = parsePage(fs.readFileSync(path.join(dir, file), 'utf8'), lang);
    allPages.push(page);
    const html = renderPage(page);
    const out =
      page.logicalPath === '/404'
        ? path.join(dist, lang === 'te' ? 'te' : '', '404.html')
        : pagePath(page.path);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
  }
}

const indexable = allPages.filter((page) => page.logicalPath !== '/404');
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap(indexable));
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, 'js', 'form-i18n.js'), formI18nBundle());
console.log(`Built ${allPages.length} pages (${locales.map((l) => l.lang).join(' + ')}) for ${siteUrl}`);
if (siteUrl.includes('localhost')) {
  console.log('PUBLIC_SITE_URL is still the local address. Set the live domain and build again before deployment.');
}

function pagePath(urlPath) {
  if (urlPath === '/' || urlPath === '/te' || urlPath === '/te/') return path.join(dist, urlPath === '/' ? 'index.html' : path.join('te', 'index.html'));
  return path.join(dist, urlPath.replace(/^\//, ''), 'index.html');
}

function parsePage(raw, lang) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error('A content file is missing front matter.');
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const index = line.indexOf(':');
    if (index < 1) continue;
    meta[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }
  const chrome = getChrome(lang);
  const logicalPath = meta.path || '/';
  const publicPath =
    lang === 'te'
      ? logicalPath === '/'
        ? '/te/'
        : `/te${logicalPath}`
      : logicalPath;
  const filledBody = fill(match[2].trim(), lang, chrome);
  return {
    lang,
    chrome,
    logicalPath,
    path: publicPath.replace(/\/$/, '') || (lang === 'te' ? '/te' : '/'),
    title: fill(meta.title || site.name, lang, chrome),
    description: fill(meta.description || chrome.description, lang, chrome),
    image: meta.image || '/images/peace.jpg',
    body: localizeHtml(filledBody, lang),
  };
}

function fill(value, lang, chrome) {
  const prefix = localePrefix(lang);
  return value
    .replaceAll('{{name}}', site.name)
    .replaceAll('{{phone}}', site.phoneDisplay)
    .replaceAll('{{phoneTel}}', site.phoneTel)
    .replaceAll('{{whatsapp}}', site.whatsappDisplay)
    .replaceAll('{{whatsappUrl}}', site.whatsappUrl)
    .replaceAll('{{whatsappGroupUrl}}', escapeHtml(site.whatsappGroupUrl))
    .replaceAll('{{whatsappGroup}}', whatsappGroup(lang, chrome))
    .replaceAll('{{email}}', site.email)
    .replaceAll('{{mentor}}', site.mentor)
    .replaceAll('{{role}}', chrome.mentorRole)
    .replaceAll('{{contactIcons}}', contactIcons(chrome))
    .replaceAll('{{pathPrefix}}', prefix);
}

function renderPage(page) {
  const { chrome, lang } = page;
  const pathForUrl = page.path === '/te' ? '/te/' : page.path === '/' ? '/' : page.path;
  const canonical = `${siteUrl}${pathForUrl}`;
  const image = new URL(page.image, `${siteUrl}/`).href;
  const enPath = page.logicalPath === '/' ? '/' : page.logicalPath;
  const tePath = page.logicalPath === '/' ? '/te/' : `/te${page.logicalPath}`;
  const enHref = `${siteUrl}${enPath === '/' ? '/' : enPath}`;
  const teHref = `${siteUrl}${tePath}`;

  const homeHref = withLocalePath(lang, '/');
  const nav = chrome.nav
    .map((item) => {
      const href = withLocalePath(lang, item.href);
      const currentPath = page.path === '/te' ? '/te/' : page.path;
      const itemPath = href === '/te' ? '/te/' : href;
      const current =
        itemPath === currentPath || (item.href === '/' && (page.logicalPath === '/' || page.path === '/te'))
          ? ' aria-current="page"'
          : '';
      if (item.cta) {
        return `<a class="btn btn-solid" href="${href}"${current}>${escapeHtml(item.label)}</a>`;
      }
      return `<a href="${href}"${current}>${escapeHtml(item.label)}</a>`;
    })
    .join('');
  const explore = chrome.explore
    .map((item) => `<li><a href="${withLocalePath(lang, item.href)}">${escapeHtml(item.label)}</a></li>`)
    .join('');
  const legal = chrome.legal
    .map((item) => `<li><a href="${withLocalePath(lang, item.href)}">${escapeHtml(item.label)}</a></li>`)
    .join('');
  const socials = chrome.socials.length
    ? `<ul aria-label="${escapeHtml(chrome.socialsLabel)}">${chrome.socials
        .map((item) => {
          const href = item.hrefKey === 'whatsappGroup' ? site.whatsappGroupUrl : item.href;
          return `<li><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a></li>`;
        })
        .join('')}</ul>`
    : '';

  const langSwitch = `<div class="lang-switch" role="group" aria-label="${escapeHtml(chrome.language.label)}">
  <a class="lang-option${lang === 'en' ? ' is-active' : ''}" href="${escapeHtml(enPath)}" data-lang-set="en" hreflang="en" aria-pressed="${lang === 'en' ? 'true' : 'false'}">${escapeHtml(chrome.language.en)}</a>
  <a class="lang-option${lang === 'te' ? ' is-active' : ''}" href="${escapeHtml(tePath)}" data-lang-set="te" hreflang="te" aria-pressed="${lang === 'te' ? 'true' : 'false'}">${escapeHtml(chrome.language.te)}</a>
</div>`;

  const robots = page.logicalPath === '/404' ? 'noindex' : 'index,follow';
  const hreflang =
    page.logicalPath === '/404'
      ? ''
      : `  <link rel="alternate" hreflang="en" href="${escapeHtml(enHref)}" />
  <link rel="alternate" hreflang="te" href="${escapeHtml(teHref)}" />
  <link rel="alternate" hreflang="x-default" href="${escapeHtml(enHref)}" />
`;

  return `<!doctype html>
<html lang="${chrome.htmlLang}" data-lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(page.title)}</title>
  <meta name="description" content="${escapeHtml(page.description)}" />
  <link rel="canonical" href="${escapeHtml(canonical)}" />
${hreflang}  <meta name="robots" content="${robots}" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="${chrome.ogLocale}" />
  <meta property="og:site_name" content="${escapeHtml(site.name)}" />
  <meta property="og:title" content="${escapeHtml(page.title)}" />
  <meta property="og:description" content="${escapeHtml(page.description)}" />
  <meta property="og:url" content="${escapeHtml(canonical)}" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(page.title)}" />
  <meta name="twitter:description" content="${escapeHtml(page.description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <meta name="theme-color" content="${site.themeColor}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/fonts/poppins.css" />
  <link rel="stylesheet" href="/styles.css?v=${assetVersion()}" />
  <script>
    (function () {
      var KEY = 'holistic-lang';
      var path = location.pathname || '/';
      var onTe = path === '/te' || path.indexOf('/te/') === 0;
      var prefer = null;
      try { prefer = localStorage.getItem(KEY); } catch (e) {}
      if (prefer === 'te' && !onTe) {
        var teNext = path === '/' ? '/te/' : '/te' + path;
        location.replace(teNext + location.search + location.hash);
        return;
      }
      if (prefer === 'en' && onTe) {
        var enNext = path.replace(/^\\/te\\/?/, '/') || '/';
        if (enNext !== '/' && enNext.slice(-1) === '/') enNext = enNext.slice(0, -1);
        location.replace(enNext + location.search + location.hash);
        return;
      }
      var lang = onTe ? 'te' : 'en';
      document.documentElement.lang = lang;
      document.documentElement.setAttribute('data-lang', lang);
    })();
  </script>
${metaPixelCode}</head>
<body>
  <div class="ambiance" aria-hidden="true">
    <span class="ambiance-orb ambiance-orb-a"></span>
    <span class="ambiance-orb ambiance-orb-b"></span>
    <span class="ambiance-orb ambiance-orb-c"></span>
    <span class="ambiance-glow"></span>
    <span class="ambiance-sparkles"></span>
  </div>
  <a class="skip" href="#main">${escapeHtml(chrome.skip)}</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="${homeHref}" aria-label="${escapeHtml(chrome.brandHome)}">
        ${site.logoHtml}
        <span><strong>${escapeHtml(site.name)}</strong><small>${escapeHtml(chrome.tagline)}</small></span>
      </a>
      <div class="header-tools">
        ${langSwitch}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" data-label-menu="${escapeHtml(chrome.menu)}" data-label-close="${escapeHtml(chrome.close)}">${escapeHtml(chrome.menu)}</button>
      </div>
      <nav id="site-nav" class="nav" aria-label="${escapeHtml(chrome.navPrimary)}">
        ${nav}
      </nav>
    </div>
  </header>
  <main id="main">
    ${page.body}
  </main>
  <footer class="site-footer">
    <div class="wrap footer-grid">
      <div>
        <a class="brand" href="${homeHref}" aria-label="${escapeHtml(chrome.brandHome)}">${site.logoHtml}<span><strong>${escapeHtml(site.name)}</strong><small>${escapeHtml(chrome.tagline)}</small></span></a>
        <p>${escapeHtml(chrome.footerBlurb)}</p>
      </div>
      <div><h2>${escapeHtml(chrome.exploreTitle)}</h2><ul>${explore}</ul></div>
      <div><h2>${escapeHtml(chrome.policiesTitle)}</h2><ul>${legal}</ul></div>
      <div>
        <h2>${escapeHtml(chrome.contactTitle)}</h2>
        ${contactIcons(chrome)}
        ${socials}
      </div>
    </div>
    <div class="wrap legal-row">
      <p>© <span id="year"></span> ${escapeHtml(site.name)}. ${escapeHtml(chrome.footerNote)}</p>
    </div>
  </footer>
  <script src="/js/site.js?v=${assetVersion()}" defer></script>
</body>
</html>`;
}

function assetVersion() {
  try {
    return String(fs.statSync(path.join(root, 'public', 'styles.css')).mtimeMs | 0);
  } catch {
    return String(Date.now());
  }
}

function sitemap(pages) {
  const body = pages
    .map((page) => {
      const pathForUrl = page.path === '/te' ? '/te/' : page.path === '/' ? '/' : page.path;
      const loc = `${siteUrl}${pathForUrl}`;
      const enPath = page.logicalPath === '/' ? '/' : page.logicalPath;
      const tePath = page.logicalPath === '/' ? '/te/' : `/te${page.logicalPath}`;
      return `  <url>
    <loc>${escapeHtml(loc)}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${escapeHtml(siteUrl + (enPath === '/' ? '/' : enPath))}" />
    <xhtml:link rel="alternate" hreflang="te" href="${escapeHtml(siteUrl + tePath)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(siteUrl + (enPath === '/' ? '/' : enPath))}" />
  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

function whatsappGroup(lang, chrome) {
  const href = escapeHtml(site.whatsappGroupUrl);
  const g = chrome.whatsappGroup;
  return `<div class="wa-join reveal">
  <div>
    <p class="eyebrow">${escapeHtml(g.eyebrow)}</p>
    <h2>${escapeHtml(g.title)}</h2>
    <p>${escapeHtml(g.body)}</p>
    <a class="btn btn-solid" href="${href}" target="_blank" rel="noopener noreferrer">${escapeHtml(g.cta)}</a>
  </div>
  <figure class="img-reveal">
    <img src="/images/holistic-live-online.png" width="1152" height="768" alt="${escapeHtml(g.alt)}" loading="lazy" />
  </figure>
</div>`;
}

function contactIcons(chrome) {
  return `<div class="contact-icons" aria-label="${escapeHtml(chrome.contactIconsLabel)}">
  <a class="contact-icon" href="tel:${site.phoneTel}" aria-label="${escapeHtml(chrome.call)} ${escapeHtml(site.phoneDisplay)}" title="${escapeHtml(chrome.call)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.3 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1L6.6 10.8z"/></svg>
  </a>
  <a class="contact-icon" href="${site.whatsappUrl}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(chrome.whatsapp)} ${escapeHtml(site.whatsappDisplay)}" title="${escapeHtml(chrome.whatsapp)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a9.9 9.9 0 0 0-8.5 14.9L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2zm0 18a8.1 8.1 0 0 1-4.1-1.1l-.3-.2-3.1.8.8-3-.2-.3A8.1 8.1 0 1 1 12 20zm4.5-6.1c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.7.9-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.5c.1-.1.2-.3.2-.4 0-.1 0-.3-.1-.4-.1-.1-.5-1.3-.7-1.8-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.3c.1.2 1.6 2.5 3.9 3.5 2.3 1 2.3.7 2.7.7.4 0 1.3-.5 1.5-1 .2-.5.2-.9.1-1 0-.1-.2-.2-.4-.3z"/></svg>
  </a>
  <a class="contact-icon" href="mailto:${site.email}" aria-label="${escapeHtml(chrome.email)} ${escapeHtml(site.email)}" title="${escapeHtml(chrome.email)}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5L4 8V6l8 5 8-5v2z"/></svg>
  </a>
</div>`;
}

function formI18nBundle() {
  const en = getChrome('en').form;
  const te = getChrome('te').form;
  return `window.HOLISTIC_FORM_I18N = ${JSON.stringify({ en, te }, null, 2)};\n`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
}
