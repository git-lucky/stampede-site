// Header menu on narrow screens. Shared by every page.
const menuBtn = document.querySelector<HTMLButtonElement>('[data-menu]');
const nav = document.getElementById('site-nav');
if (menuBtn && nav) {
  const setMenu = (open: boolean) => {
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  };
  menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });
}

// Light the header link of the section you are in with a gold border (owner, December 12).
// Scrolling down, a section lights as soon as its top goes up under the bar. Scrolling up, the lit
// section holds until the one above it is all the way in view, its top back down at the bar; at the
// very top of the page the elephant and Stampede wear the border. Scrolled all the way down, the
// last section (Plan) counts even if its top never reaches the bar, and Plan a hunt glows.
const head = document.querySelector<HTMLElement>('.site-head');
const brand = document.querySelector<HTMLAnchorElement>('.site-head .header-brand[href="#top"]');
const spied = [...document.querySelectorAll<HTMLAnchorElement>('.site-head a[href^="#"]:not(.header-brand)')]
  .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
  .filter((entry): entry is { link: HTMLAnchorElement; section: HTMLElement } => !!entry.section)
  .sort((a, b) => (a.section.compareDocumentPosition(b.section) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
if (head && spied.length) {
  let current: number | undefined; // index into spied, or -1 for the brand
  let lastY = window.scrollY;
  const paint = (index: number) => {
    if (index === current) return;
    current = index;
    spied.forEach(({ link }, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (brand) {
      if (index < 0) brand.setAttribute('aria-current', 'location');
      else brand.removeAttribute('aria-current');
    }
  };
  const pick = () => {
    const y = window.scrollY;
    const direction = Math.sign(y - lastY);
    lastY = y;
    const bar = head.getBoundingClientRect().bottom;
    const tops = spied.map(({ section }) => section.getBoundingClientRect().top);
    const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 2;
    // The section whose top has gone up under the bar (scrolling down's rule).
    let reached = -1;
    tops.forEach((top, i) => { if (top <= bar + 1) reached = i; });
    if (atBottom) reached = spied.length - 1;
    if (current === undefined || direction === 0) return paint(reached);
    if (direction > 0) return paint(Math.max(current, reached));
    // Scrolling up: the highest section whose top is at or below the bar is all the way in view.
    const inView = y <= 2 ? -1 : tops.findIndex((top) => top >= bar - 8);
    if (inView === -1 && y > 2) return; // still inside the last section's long tail
    paint(Math.min(current, inView));
  };
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; pick(); });
  }, { passive: true });
  // Header links land a section just under the bar, all the way in view.
  const fitPadding = () => { document.documentElement.style.scrollPaddingTop = `${head.offsetHeight}px`; };
  window.addEventListener('resize', () => { fitPadding(); pick(); });
  fitPadding();
  pick();
}
