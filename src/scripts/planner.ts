// Hunt planner (homepage #plan and /plan/).
// Four required answers move Atlas along the route; the travelled line turns solid blue.
// He moves only when an answer is complete: a style picked, the group box left with a valid
// number, a city picked from the suggestions or the city box left filled in, a date chosen.
// Submitting builds an email draft to Mike with the answers and opens it in the visitor's
// email app (mailto:) when they press the button for it, the same no-backend mechanism the
// previous /plan/ page used.
import { contact } from '@/content/contact';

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
  const sendLink = $<HTMLAnchorElement>('send-email');
  const email = form.dataset.email || contact.email;
  // Stampede is team building only (owner, December 12), so there is no occasion question.
  // The date is required (owner, December 13); only the note is optional.
  const QUESTIONS = ['style', 'group', 'city', 'date'] as const;
  // What each checkpoint on the route reads, in question order.
  const STOPS = ['the hunt', 'the group', 'the city', 'the date'];
  type Question = (typeof QUESTIONS)[number];
  const NAMES: Record<Question, string> = { style: 'what we take care of', group: 'size of the stampede', city: 'the city', date: 'the date' };
  const runner = route.querySelector<HTMLElement>('.runner');
  const goButton = document.getElementById('plan-go');
  // Atlas walks in place while someone fills in the current question, then strolls to the next
  // checkpoint once it is answered (owner, December 13). Reduce Motion keeps him still (CSS).
  let walkTimer = 0;
  let lastAt = -1;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let chargeTimers: number[] = [];
  const stopCharge = () => {
    chargeTimers.forEach((t) => window.clearTimeout(t));
    chargeTimers = [];
    runner?.classList.remove('charging');
    route.classList.remove('charge-run');
  };
  const chargeTo = (at: number) => {
    stopCharge();
    window.clearTimeout(walkTimer);
    runner?.classList.remove('walking', 'dancing', 'ready');
    runner?.classList.add('charging');
    route.classList.remove('zoom');
    chargeTimers = [
      window.setTimeout(() => {
        runner?.classList.remove('charging');
        route.classList.add('charge-run');
        route.style.setProperty('--p', String(at / QUESTIONS.length));
      }, 650),
      window.setTimeout(() => {
        route.classList.remove('charge-run');
        chargeTimers = [];
      }, 650 + 1700),
    ];
  };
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
  const filled = (): Record<Question, boolean> => {
    const d = new FormData(form);
    return {
      style: !!d.get('style'),
      group: groupValid(),
      city: String(d.get('city') || '').trim() !== '',
      date: String(d.get('date') || '') !== '',
    };
  };
  // An answer counts once it is complete (see the top of this file), not while it is being typed.
  const committed = new Set<Question>();
  const answered = (): Record<Question, boolean> => {
    const f = filled();
    for (const q of QUESTIONS) if (!f[q]) committed.delete(q);
    return {
      style: f.style && committed.has('style'),
      group: f.group && committed.has('group'),
      city: f.city && committed.has('city'),
      date: f.date && committed.has('date'),
    };
  };
  const commit = (q: Question) => {
    if (filled()[q]) committed.add(q);
  };

  function paintRoute(finished = false) {
    const a = answered();
    const count = QUESTIONS.filter((q) => a[q]).length;
    QUESTIONS.forEach((q, i) => route.querySelector(`[data-cp="${i}"]`)?.classList.toggle('done', a[q]));
    route.querySelector(`[data-cp="${QUESTIONS.length}"]`)?.classList.toggle('done', finished);
    // One checkpoint along for each answered question; the flag once the request is ready.
    // Atlas only moves along a clear path: he stops at the first stop still unchecked, however
    // many are checked beyond it. Checked stops further on make him dance in place; once the gap
    // fills he zooms across all of them at once.
    const open = QUESTIONS.findIndex((q) => !a[q]);
    const at = finished ? QUESTIONS.length : open < 0 ? QUESTIONS.length : open;
    const blocked = !finished && open >= 0 && count > open;
    // With the very next stop already checked he stops dancing and crouches, ready to dash.
    const ready = blocked && open + 1 < QUESTIONS.length && a[QUESTIONS[open + 1]];
    runner?.classList.toggle('dancing', blocked && !ready);
    runner?.classList.toggle('ready', ready);
    // The answer that clears his path to the finish: he winds up first, then runs, slow at the
    // start and faster all the way to the flag.
    const charge = lastAt >= 0 && lastAt < QUESTIONS.length && at === QUESTIONS.length && !reduceMotion.matches;
    if (charge) chargeTo(at);
    else {
      if (lastAt >= 0 && at !== lastAt) {
        stopCharge();
        route.classList.toggle('zoom', Math.abs(at - lastAt) > 1);
        walk(Math.abs(at - lastAt) > 1 ? 900 : 1700);
      }
      if (!chargeTimers.length) route.style.setProperty('--p', String(at / QUESTIONS.length));
    }
    lastAt = at;
    goButton?.classList.toggle('is-ready', count === QUESTIONS.length);
    status.textContent = finished
      ? 'Request ready to send'
      : count === QUESTIONS.length
        ? 'All four answered. Ready to continue.'
        : blocked
          ? `${count} of ${QUESTIONS.length} answered. Atlas is waiting on ${STOPS[open]}.`
          : `${count} of ${QUESTIONS.length} answered`;
    if (count === QUESTIONS.length && hint.classList.contains('warn')) {
      hint.classList.remove('warn');
      hint.textContent = 'Ready when you are.';
    }
  }

  form.addEventListener('input', (e) => {
    const name = (e.target as HTMLInputElement).name;
    walk(1200);
    if (name === 'style') commit('style');
    if (name === 'group' && groupInput.getAttribute('aria-invalid') === 'true' && groupValid()) {
      groupInput.removeAttribute('aria-invalid');
      groupErr.hidden = true;
    }
    paintRoute();
  });
  // Leaving a box (or pressing Enter in it) completes that answer.
  form.addEventListener('change', (e) => {
    const name = (e.target as HTMLInputElement).name as Question;
    if (QUESTIONS.includes(name)) {
      commit(name);
      paintRoute();
    }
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
    committed.add(name);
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
      ['Hunt', text('style')],
      ['Group', `About ${Number(d.get('group'))} people`],
      ['City', text('city')],
    ];
    const date = text('date');
    if (date) {
      const [y, m, day] = date.split('-').map(Number);
      rows.push(['Date', new Date(y, m - 1, day).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })]);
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
    paintRoute(false);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    plannerFields.open = true;
    for (const q of QUESTIONS) commit(q);
    const a = answered();
    const missing = QUESTIONS.filter((q) => !a[q]);
    if (missing.length) {
      if (!a.group && groupInput.value.trim() !== '') {
        groupInput.setAttribute('aria-invalid', 'true');
        groupErr.hidden = false;
      }
      hint.classList.add('warn');
      hint.textContent = 'Still to answer: ' + missing.map((q) => NAMES[q]).join(', ') + '.';
      (missing[0] === 'date' ? document.getElementById('date-btn') : form.querySelector<HTMLElement>(`[name="${missing[0]}"]`))?.focus();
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
    // Nothing opens by itself (owner, December 13): the visitor reviews the request and presses
    // "Open email to Mike" to hand it to their email app. Nothing is sent until they press Send.
  });

  document.querySelector('[data-edit]')?.addEventListener('click', () => {
    showForm();
    form.querySelector('input')?.focus();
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
      committed.add('city');
      const help = document.getElementById('city-help');
      if (help) help.hidden = false;
    }
  }
  paintRoute();

  // City suggestions as you type: featured cities first, then the bundled US places, then
  // Open-Meteo's free geocoder for smaller towns (the same lookup the cities page and the HuntStack demo use). Picking one fills in
  // "City, ST" and completes the answer, so Atlas walks on.
  const cityInput = form.elements.namedItem('city') as HTMLInputElement | null;
  const cityList = document.getElementById('city-suggest') as HTMLUListElement | null;
  if (cityInput && cityList) {
    const STATES: Record<string, string> = {
      Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE',
      'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA',
      Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN',
      Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
      'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR',
      Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT',
      Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY',
    };
    const featured: string[] = JSON.parse(form.dataset.cities || '[]');
    const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    let hits: string[] = [];
    let active = -1;
    let timer = 0;
    let lookup: AbortController | null = null;

    const pick = (label: string) => {
      cityInput.value = label;
      show([]);
      committed.add('city');
      paintRoute();
      walk(1700);
    };
    const show = (next: string[]) => {
      hits = next.slice(0, 6);
      active = -1;
      cityList.replaceChildren(
        ...hits.map((label, i) => {
          const li = document.createElement('li');
          li.id = `city-suggest-${i}`;
          li.setAttribute('role', 'option');
          li.setAttribute('aria-selected', 'false');
          li.textContent = label;
          li.addEventListener('mousedown', (e) => {
            e.preventDefault();
            pick(label);
          });
          return li;
        }),
      );
      cityList.hidden = hits.length === 0;
      cityInput.setAttribute('aria-expanded', String(!cityList.hidden));
      cityInput.removeAttribute('aria-activedescendant');
    };
    const mark = (i: number) => {
      active = i;
      [...cityList.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
      if (i >= 0) cityInput.setAttribute('aria-activedescendant', `city-suggest-${i}`);
    };
    // Every US place of 3,000 people or more ships with the site (public/us-places.txt, largest
    // first), fetched the first time the box is used, so suggestions work even where the geocoder
    // below cannot be reached.
    let places: string[] = [];
    let placesLoad: Promise<void> | null = null;
    const loadPlaces = () =>
      (placesLoad ??= fetch(form.dataset.places || '/us-places.txt')
        .then((r) => (r.ok ? r.text() : ''))
        .then((t) => {
          places = t.split('\n').filter((l) => l && !l.startsWith('#'));
        })
        .catch(() => {}));
    cityInput.addEventListener('focus', () => void loadPlaces(), { once: true });
    const search = async (raw: string) => {
      const q = norm(raw);
      await loadPlaces();
      if (norm(cityInput.value) !== q) return;
      const seenLocal = new Set<string>();
      const local = [...featured, ...places].filter((c) => {
        const k = norm(c);
        if (!k.startsWith(q) || seenLocal.has(k)) return false;
        seenLocal.add(k);
        return true;
      });
      show(local);
      if (local.length >= 6) return;
      if (q.length < 2) return;
      lookup?.abort();
      lookup = new AbortController();
      const stop = window.setTimeout(() => lookup?.abort(), 3000);
      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(raw.split(',')[0].trim())}&count=10&language=en&format=json&countryCode=US`;
        const data = await (await fetch(url, { signal: lookup.signal })).json();
        if (norm(cityInput.value) !== q) return;
        const seen = new Set(local.map(norm));
        const more: string[] = [];
        for (const r of (data.results ?? []) as { name: string; admin1?: string }[]) {
          const state = (r.admin1 && STATES[r.admin1]) || '';
          const label = state ? `${r.name}, ${state}` : r.name;
          if (!seen.has(norm(label))) {
            seen.add(norm(label));
            more.push(label);
          }
        }
        show([...local, ...more]);
      } catch {
        // No lookup: the bundled matches stay, and the city is taken as typed.
      } finally {
        window.clearTimeout(stop);
      }
    };
    cityInput.addEventListener('input', () => {
      window.clearTimeout(timer);
      if (!cityInput.value.trim()) return show([]);
      timer = window.setTimeout(() => search(cityInput.value), 220);
    });
    cityInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); mark((active + 1) % hits.length); }
      else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); mark((active - 1 + hits.length) % hits.length); }
      else if (e.key === 'Enter' && active >= 0 && hits[active]) { e.preventDefault(); pick(hits[active]); }
      else if (e.key === 'Escape') show([]);
    });
    cityInput.addEventListener('blur', () => window.setTimeout(() => show([]), 120));
  }

  // The date wheels: three scroll-snapped columns (month, day, year) under the date button, like the
  // iPhone's picker. The chosen date lands in the hidden "date" input as YYYY-MM-DD; Done completes
  // the answer, so Atlas walks on. No dates before today (the visitor's local date).
  const dateHidden = form.elements.namedItem('date') as HTMLInputElement;
  const dateBtn = document.getElementById('date-btn') as HTMLButtonElement | null;
  const datePop = document.getElementById('date-wheels') as HTMLElement | null;
  if (dateBtn && datePop) {
    const ROW = 40;
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const years = [0, 1, 2].map((n) => today.getFullYear() + n);
    const wheel = (k: string) => datePop.querySelector<HTMLElement>(`[data-wheel="${k}"]`)!;
    const wheels = { month: wheel('month'), day: wheel('day'), year: wheel('year') };
    const pick = { month: today.getMonth(), day: today.getDate() - 1, year: 0 };
    const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
    const fill = (el: HTMLElement, labels: string[]) => {
      el.replaceChildren(
        ...labels.map((label, i) => {
          const li = document.createElement('div');
          li.className = 'wheel-item';
          li.setAttribute('role', 'option');
          li.textContent = label;
          li.addEventListener('click', () => go(el, i));
          return li;
        }),
      );
    };
    fill(wheels.month, MONTHS);
    fill(wheels.year, years.map(String));
    const fillDays = () => {
      const n = daysIn(years[pick.year], pick.month);
      if (wheels.day.children.length !== n) fill(wheels.day, Array.from({ length: n }, (_, i) => String(i + 1)));
      if (pick.day > n - 1) pick.day = n - 1;
    };
    fillDays();
    const mark = () => {
      for (const [k, el] of Object.entries(wheels)) {
        const at = pick[k as keyof typeof pick];
        [...el.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === at)));
      }
    };
    const go = (el: HTMLElement, i: number, smooth = true) => el.scrollTo({ top: i * ROW, behavior: smooth ? 'smooth' : 'instant' });
    const chosen = () => new Date(years[pick.year], pick.month, pick.day + 1);
    // Never before today: a month and day already past this year means next year (March, picked in
    // December, is next March); anything still in the past becomes today. Checked on Done only, so
    // spinning one wheel never throws the others.
    const clamp = () => {
      if (chosen() >= today) return;
      if (pick.year < years.length - 1) pick.year += 1;
      fillDays();
      if (chosen() < today) {
        pick.year = 0;
        pick.month = today.getMonth();
        fillDays();
        pick.day = today.getDate() - 1;
      }
      for (const [k, el] of Object.entries(wheels)) go(el, pick[k as keyof typeof pick], false);
      mark();
    };
    const settle = (k: keyof typeof pick) => {
      const el = wheels[k];
      const i = Math.max(0, Math.min(el.children.length - 1, Math.round(el.scrollTop / ROW)));
      if (pick[k] === i) return;
      pick[k] = i;
      if (k !== 'day') {
        fillDays();
        go(wheels.day, pick.day, false);
      }
      mark();
    };
    for (const k of Object.keys(wheels) as (keyof typeof pick)[]) {
      const el = wheels[k];
      let t = 0;
      el.addEventListener('scroll', () => {
        window.clearTimeout(t);
        t = window.setTimeout(() => settle(k), 90);
      }, { passive: true });
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const next = Math.max(0, Math.min(el.children.length - 1, pick[k] + (e.key === 'ArrowDown' ? 1 : -1)));
        go(el, next);
      });
    }
    const label = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const open = (show: boolean) => {
      datePop.hidden = !show;
      dateBtn.setAttribute('aria-expanded', String(show));
      if (show) {
        mark();
        for (const [k, el] of Object.entries(wheels)) go(el, pick[k as keyof typeof pick], false);
        walk(1200);
        wheels.month.focus({ preventScroll: true });
      }
    };
    dateBtn.addEventListener('click', () => open(datePop.hidden));
    datePop.querySelector('.date-done')?.addEventListener('click', () => {
      clamp();
      const d = chosen();
      dateHidden.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dateBtn.textContent = label(d);
      dateBtn.classList.add('has-date');
      open(false);
      dateBtn.focus();
      committed.add('date');
      paintRoute();
    });
    datePop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        open(false);
        dateBtn.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (!datePop.hidden && !(e.target as Element).closest('.date-field')) open(false);
    });
  }
}
