document.documentElement.classList.add('js');

const LANG_KEY = 'holistic-lang';

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

document.querySelectorAll('[data-lang-set]').forEach((link) => {
  link.addEventListener('click', () => {
    const next = link.getAttribute('data-lang-set') === 'te' ? 'te' : 'en';
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* private browsing */
    }
  });
});

const button = document.querySelector('.nav-toggle');
const nav = document.querySelector('#site-nav');
const header = document.querySelector('.site-header');
const menuLabel = button?.getAttribute('data-label-menu') || 'Menu';
const closeLabel = button?.getAttribute('data-label-close') || 'Close';

function setMenu(open) {
  nav?.classList.toggle('open', open);
  button?.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (button) button.textContent = open ? closeLabel : menuLabel;
  document.body.style.overflow = open ? 'hidden' : '';
}

button?.addEventListener('click', () => {
  setMenu(!nav?.classList.contains('open'));
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav?.classList.contains('open')) {
    setMenu(false);
    button?.focus();
  }
});

function onScroll() {
  if (!header) return;
  header.classList.toggle('is-scrolled', window.scrollY > 12);
}

onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const revealables = [...document.querySelectorAll('.reveal, .reveal-scale, .img-reveal')];

function markVisible(el) {
  el.classList.add('is-visible');
}

if (!reduceMotion && 'IntersectionObserver' in window) {
  revealables.forEach((el, index) => {
    if (!el.style.getPropertyValue('--reveal-delay')) {
      el.style.setProperty('--reveal-delay', `${Math.min(index % 6, 5) * 70}ms`);
    }
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          markVisible(entry.target);
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
  );

  for (const el of revealables) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      markVisible(el);
    } else {
      observer.observe(el);
    }
  }
} else {
  revealables.forEach(markVisible);
}

const ambiance = document.querySelector('.ambiance');
const orbs = [...document.querySelectorAll('.ambiance-orb')];

if (!reduceMotion && ambiance && orbs.length && window.matchMedia('(pointer: fine)').matches) {
  let ticking = false;
  window.addEventListener(
    'pointermove',
    (event) => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - 0.5) * 16;
        const y = (event.clientY / window.innerHeight - 0.5) * 12;
        orbs.forEach((orb, index) => {
          const depth = (index + 1) * 0.35;
          orb.style.translate = `${x * depth}px ${y * depth}px`;
        });
        ticking = false;
      });
    },
    { passive: true },
  );
}

if (!reduceMotion) {
  document.querySelectorAll('.session, .people article, .panel, .cta-band, .wa-join').forEach((el, index) => {
    if (!el.classList.contains('reveal')) {
      el.classList.add('reveal');
      el.style.setProperty('--reveal-delay', `${Math.min(index % 5, 4) * 60}ms`);
      if ('IntersectionObserver' in window) {
        const late = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                markVisible(entry.target);
                late.unobserve(entry.target);
              }
            }
          },
          { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
        );
        late.observe(el);
      } else {
        markVisible(el);
      }
    }
  });
}
