document.documentElement.classList.add('js');
const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());

const button = document.querySelector('.nav-toggle');
const nav = document.querySelector('#site-nav');
function setMenu(open) {
  nav?.classList.toggle('open', open);
  button?.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (button) button.textContent = open ? 'Close' : 'Menu';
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
