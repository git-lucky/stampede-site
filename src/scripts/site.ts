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

// Light the header link of the section you are in with a gold border (owner, December 12). The
// section whose top has most recently gone up under the bar stays lit until that top comes back
// down past the bar, so scrolling up, Hunt packages holds until its own top drops below the bar.
// Above the first section (the opening), the elephant and Stampede wear the border instead.
// In the Plan section, Plan a hunt glows (owner, December 12).
const head = document.querySelector<HTMLElement>('.site-head');
const brand = document.querySelector<HTMLAnchorElement>('.site-head .header-brand[href="#top"]');
const spied = [...document.querySelectorAll<HTMLAnchorElement>('.site-head a[href^="#"]:not(.header-brand)')]
  .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
  .filter((entry): entry is { link: HTMLAnchorElement; section: HTMLElement } => !!entry.section)
  .sort((a, b) => (a.section.compareDocumentPosition(b.section) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
if (head && spied.length) {
  let current: HTMLElement | null | undefined;
  const pick = () => {
    const bar = head.getBoundingClientRect().bottom + 1;
    let reached: HTMLElement | null = null;
    for (const { section } of spied) if (section.getBoundingClientRect().top <= bar) reached = section;
    // At the very bottom the last section may never reach the bar; scrolled all the way down, it counts.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) reached = spied[spied.length - 1].section;
    if (reached === current) return;
    current = reached;
    for (const { link, section } of spied) {
      if (section === reached) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    if (brand) {
      if (reached) brand.removeAttribute('aria-current');
      else brand.setAttribute('aria-current', 'location');
    }
  };
  let queued = false;
  window.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; pick(); });
  }, { passive: true });
  window.addEventListener('resize', pick);
  pick();
}
