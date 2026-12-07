document.documentElement.classList.add('js');

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

const button = document.querySelector('.nav-toggle');
const nav = document.querySelector('#site-nav');
const header = document.querySelector('.site-header');

function setMenu(open) {
  nav?.classList.toggle('open', open);
  button?.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (button) button.textContent = open ? 'Close' : 'Menu';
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

  // Show anything already in the first viewport immediately so the hero never flashes empty.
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
