import { chrome as en } from './en.mjs';
import { chrome as te } from './te.mjs';

const map = { en, te };

export function getChrome(lang) {
  return map[lang === 'te' ? 'te' : 'en'];
}

export function localePrefix(lang) {
  return lang === 'te' ? '/te' : '';
}

export function withLocalePath(lang, href) {
  if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) {
    return href;
  }
  if (href.startsWith('/images/') || href.startsWith('/fonts/') || href.startsWith('/js/') || href.startsWith('/api/') || href.startsWith('/favicon')) {
    return href;
  }
  const prefix = localePrefix(lang);
  if (!prefix) return href;
  if (href === '/') return `${prefix}/`;
  if (href.startsWith(prefix + '/') || href === prefix) return href;
  return `${prefix}${href}`;
}

/** Rewrite root-relative site links inside HTML for a locale. */
export function localizeHtml(html, lang) {
  if (lang !== 'te') return html;
  return html.replace(/href="(\/[^"]*)"/g, (full, href) => {
    if (
      href.startsWith('/te') ||
      href.startsWith('/images/') ||
      href.startsWith('/fonts/') ||
      href.startsWith('/js/') ||
      href.startsWith('/api/') ||
      href.startsWith('/favicon')
    ) {
      return full;
    }
    return `href="${withLocalePath('te', href)}"`;
  });
}
