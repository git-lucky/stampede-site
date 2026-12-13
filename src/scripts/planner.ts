// Hunt planner (homepage #plan and /plan/).
// Four required answers move Atlas along the route; the travelled line turns solid blue.
// Submitting builds an email draft to Mike with the answers and opens it in the visitor's
// email app (mailto:), the same no-backend mechanism the previous /plan/ page used.
const planForm = document.getElementById('plan-form') as HTMLFormElement | null;

if (planForm) {
  const form = planForm;
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const plannerFields = $<HTMLDetailsElement>('planner-fields');
  const route = document.querySelector('.route') as HTMLElement;
  const status = $<HTMLElement>('route-status');
  const hint = $<HTMLElement>('form-hint');
  const groupInput = $<HTMLInputElement>('group');
  const groupErr = $<HTMLElement>('group-err');
  const result = $<HTMLElement>('result');
  const summary = $<HTMLElement>('summary');
  const copyMsg = $<HTMLElement>('copy-msg');
  const sendLink = $<HTMLAnchorElement>('send-email');
  const email = form.dataset.email || 'mike@stampede.quest';
  const defaultHint = form.dataset.hint || '';
  // Stampede is team building only (owner, December 12), so there is no occasion question.
  const QUESTIONS = ['style', 'group', 'city'] as const;
  type Question = (typeof QUESTIONS)[number];
  const NAMES: Record<Question, string> = { style: 'how much we handle', group: 'group size', city: 'the city' };
  const runner = route.querySelector<HTMLElement>('.runner');
  // Atlas walks in place while someone fills in the current question, then strolls to the next
  // checkpoint once it is answered (owner, December 13). Reduce Motion keeps him still (CSS).
  let walkTimer = 0;
  let lastAt = -1;
  const walk = (ms: number) => {
    if (!runner) return;
    runner.classList.add('walking');
    window.clearTimeout(walkTimer);
    walkTimer = window.setTimeout(() => runner.classList.remove('walking'), ms);
  };

  const groupValid = () => {
    const n = Number(groupInput.value);
    return groupInput.value.trim() !== '' && Number.isInteger(n) && n >= 2 && n <= 2000;
  };
  const answered = (): Record<Question, boolean> => {
    const d = new FormData(form);
    return {
      style: !!d.get('style'),
      group: groupValid(),
      city: String(d.get('city') || '').trim() !== '',
    };
  };

  function paintRoute(finished = false) {
    const a = answered();
    const count = QUESTIONS.filter((q) => a[q]).length;
    QUESTIONS.forEach((q, i) => route.querySelector(`[data-cp="${i}"]`)?.classList.toggle('done', a[q]));
    route.querySelector(`[data-cp="${QUESTIONS.length}"]`)?.classList.toggle('done', finished);
    // One checkpoint along for each answered question; the flag once the request is ready.
    const at = finished ? QUESTIONS.length : count;
    if (lastAt >= 0 && at !== lastAt) walk(1700);
    lastAt = at;
    route.style.setProperty('--p', String(at / QUESTIONS.length));
    status.textContent = finished ? 'Request ready to send' : count === QUESTIONS.length ? 'All three answered. Ready to continue.' : `${count} of ${QUESTIONS.length} answered`;
    if (count === QUESTIONS.length && hint.classList.contains('warn')) {
      hint.classList.remove('warn');
      hint.textContent = 'Ready when you are.';
    }
  }

  form.addEventListener('input', (e) => {
    const name = (e.target as HTMLInputElement).name;
    walk(1200);
    if (name === 'group' && groupInput.getAttribute('aria-invalid') === 'true' && groupValid()) {
      groupInput.removeAttribute('aria-invalid');
      groupErr.hidden = true;
    }
    paintRoute();
  });
  groupInput.addEventListener('blur', () => {
    const bad = groupInput.value.trim() !== '' && !groupValid();
    if (bad) groupInput.setAttribute('aria-invalid', 'true');
    else groupInput.removeAttribute('aria-invalid');
    groupErr.hidden = !bad;
  });

  const choose = (name: 'style', value: string) => {
    const radio = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${CSS.escape(value)}"]`);
    if (!radio) return false;
    radio.checked = true;
    return true;
  };

  // "Plan a Scout Hunt" and the other package buttons open the planner and preselect their answer
  document.addEventListener('click', (e) => {
    const target = e.target as Element;
    if (target.closest('a[href="#plan"]')) plannerFields.open = true;
    const link = target.closest<HTMLElement>('[data-pick-style]');
    if (!link) return;
    if (!result.hidden) showForm();
    if (choose('style', link.dataset.pickStyle || '')) paintRoute();
  });

  function summaryRows(): [string, string][] {
    const d = new FormData(form);
    const text = (key: string) => String(d.get(key) || '').trim();
    const rows: [string, string][] = [
      ['Style', text('style')],
      ['Group', `About ${Number(d.get('group'))} people`],
      ['City', text('city')],
    ];
    const date = text('date');
    if (date) {
      const [y, m, day] = date.split('-').map(Number);
      rows.push(['Preferred date', new Date(y, m - 1, day).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })]);
    }
    const note = text('note');
    if (note) rows.push(['Note', note]);
    // optional contact fields exist only on /plan/
    ([['company', 'Company'], ['name', 'Name'], ['email', 'Email']] as const).forEach(([key, label]) => {
      const value = text(key);
      if (value) rows.push([label, value]);
    });
    return rows;
  }
  function emailDraft() {
    const rows = summaryRows();
    const city = rows.find(([k]) => k === 'City')?.[1] || '';
    const body = `Hi Mike,\n\nI’d like to plan a Stampede.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`;
    return `mailto:${email}?subject=${encodeURIComponent(`Stampede inquiry: ${city}`)}&body=${encodeURIComponent(body)}`;
  }

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function showForm() {
    plannerFields.open = true;
    result.hidden = true;
    form.hidden = false;
    copyMsg.textContent = '';
    paintRoute(false);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    plannerFields.open = true;
    const a = answered();
    const missing = QUESTIONS.filter((q) => !a[q]);
    if (missing.length) {
      if (!a.group && groupInput.value.trim() !== '') {
        groupInput.setAttribute('aria-invalid', 'true');
        groupErr.hidden = false;
      }
      hint.classList.add('warn');
      hint.textContent = 'Still to answer: ' + missing.map((q) => NAMES[q]).join(', ') + '.';
      form.querySelector<HTMLElement>(`[name="${missing[0]}"]`)?.focus();
      return;
    }
    summary.innerHTML = summaryRows().map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    const draft = emailDraft();
    sendLink.href = draft;
    form.hidden = true;
    result.hidden = false;
    paintRoute(true);
    result.focus({ preventScroll: true });
    result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    // Hand the request to the visitor's email app. Nothing is sent until they press Send.
    window.location.href = draft;
  });

  document.querySelector('[data-edit]')?.addEventListener('click', () => {
    showForm();
    form.querySelector('input')?.focus();
  });
  document.querySelector('[data-restart]')?.addEventListener('click', () => {
    form.reset();
    groupErr.hidden = true;
    groupInput.removeAttribute('aria-invalid');
    hint.classList.remove('warn');
    hint.textContent = defaultHint;
    showForm();
    form.querySelector('input')?.focus();
  });
  document.querySelector('[data-copy-summary]')?.addEventListener('click', async () => {
    const text = `Stampede hunt request (to ${email})\n` + summaryRows().map(([k, v]) => `${k}: ${v}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      copyMsg.textContent = 'Summary copied.';
    } catch {
      copyMsg.textContent = 'Copying is blocked in this window. Select the summary above and copy it by hand.';
    }
  });

  // /plan/ links from city pages and the old site carry ?city=, ?style= (or ?package=)
  if (form.dataset.presets === 'url') {
    const params = new URLSearchParams(location.search);
    const PACKAGES: Record<string, string> = { scout: 'Scout Hunt', 'remote-expedition': 'Remote Hunt', 'guided-expedition': 'Guided Hunt' };
    // Older links say style=Scout, Remote Expedition or Guided Expedition; read them as today's names.
    const OLD_STYLES: Record<string, string> = { Scout: 'Scout Hunt', 'Remote Expedition': 'Remote Hunt', 'Guided Expedition': 'Guided Hunt' };
    const asked = params.get('style') || '';
    const style = OLD_STYLES[asked] || asked || PACKAGES[params.get('package') || ''];
    if (style) choose('style', style);
    const city = (params.get('city') || '').trim().slice(0, 100);
    if (city) {
      (form.elements.namedItem('city') as HTMLInputElement).value = city;
      const help = document.getElementById('city-help');
      if (help) help.hidden = false;
    }
  }
  paintRoute();
}
