// Page behaviour. The 3D floor loads separately, and the page works without it.
if (location.protocol === 'http:' && location.hostname.endsWith('.workers.dev')) location.protocol = 'https:';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
let floor = null;

/* Current section in the rail */
const links = $$('.rail a');
const targets = links.map((a) => $(a.hash));
let current;
function mark() {
  const y = innerHeight * 0.5;
  let now = null;
  targets.forEach((s, i) => { if (s.getBoundingClientRect().top <= y) now = links[i]; });
  if (now === current) return;
  current?.removeAttribute('aria-current'); now?.setAttribute('aria-current', 'true'); current = now;
  const rail = $('.rail'), left = now ? now.offsetLeft - rail.offsetLeft - rail.clientWidth / 2 + now.offsetWidth / 2 : 0;
  rail.scrollTo({ left, behavior: reduced ? 'auto' : 'smooth' });
}

/* Scroll position to a place on the floor. Each stop holds still while its ticket is read. */
const stops = $$('[data-stop]');
const clamp = (v) => Math.min(1, Math.max(0, v));
function where() {
  const y = innerHeight / 2, tall = innerWidth <= 900, R = stops.map((s) => s.getBoundingClientRect());
  const c = R.map((r, i) => r.top + (tall && !i ? r.height - y : r.height * 0.5));
  // How far each stop holds: on wide screens, the whole time its ticket is pinned
  const hold = (i, gap) => (tall && stops[i].id !== 'career' ? gap * 0.28 : Math.max(0, (R[i].height - innerHeight) / 2) + innerHeight * 0.06);
  if (y <= c[0]) return 0;
  for (let i = 0; i < c.length - 1; i++) if (y < c[i + 1]) {
    const gap = c[i + 1] - c[i], a = c[i] + hold(i, gap), b = c[i + 1] - hold(i + 1, gap), u = clamp((y - a) / Math.max(1, b - a));
    return i + u * u * (3 - 2 * u);
  }
  return c.length - 1;
}

/* Result numbers count along with the model */
const tallies = $$('.tally').map((el) => {
  const [ends, unit = ''] = el.dataset.count.split('|');
  return { box: el.parentElement, now: $('.now', el), unit, ends: ends.split(';').map((e) => e.split(',').map(Number)), stop: el.closest('.stop').id };
});
function count(name, v) {
  tallies.forEach((t) => {
    if (t.stop !== name) return;
    t.now.textContent = [...new Set(t.ends.map(([a, b]) => Math.round(a + (b - a) * v)))].join('–') + t.unit;
    t.box.classList.toggle('early', v === 0); t.box.classList.toggle('done', v === 1);
  });
}

/* Before and after. The floor opens on "before", and scrolling through a station takes it to "after". */
const STORIES = ['queue', 'payroll', 'hours', 'catering', 'launches', 'career'].map((name) => ({ name, stop: $('#' + name), ticket: $('#' + name + ' .ticket'), v: -1, held: null }));
/* The career route reads its facts from the job list further down */
const ROUTE = [['r-phoenix', 'Phoenix'], ['r-facto', 'Facto'], ['r-skilledforce', 'SkilledForce'], ['r-onescreen', 'OneScreen'], ['r-associate', 'AIO App'], ['r-coopable', 'Coopable'], ['r-aio', 'AIO App, senior']].map(([id, name]) => {
  const d = $('#' + id), b = document.createElement('button'); b.type = 'button'; b.textContent = name;
  $('#route').append(b);
  return { id, b, title: $('.job b', d).textContent, firm: $('.job span', d).textContent, dates: $('.dates', d).textContent, best: $('.best', d).textContent };
});
function visit(i) {
  const j = ROUTE[i], card = $('#stopcard');
  ROUTE.forEach((r, k) => { r.b.setAttribute('aria-pressed', String(k === i)); r.b.classList.toggle('past', k < i); });
  $('b', card).textContent = j.title; $('.firm', card).textContent = `${j.firm}, ${j.dates}`; $('.best', card).textContent = j.best; $('a', card).hash = j.id;
  const strip = $('#route'); if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: j.b.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + j.b.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
}
ROUTE.forEach((r, i) => r.b.addEventListener('click', () => { const s = STORIES.find((x) => x.name === 'career'); s.held = scrollY; show(s, i); }));
const scrub = $('#scrub'), launched = $('#launched');
function press(name, value) { $$(`[data-switch=${name}] button`).forEach((b) => b.setAttribute('aria-pressed', String(b.value === String(value)))); }
function progress(s) {
  const r = s.stop.getBoundingClientRect();
  if (s.name === 'career') return Math.min(6, Math.floor(7 * clamp(-r.top / Math.max(1, r.height - innerHeight))));
  const top = s.ticket.getBoundingClientRect().top / innerHeight;
  // Catering has three stages instead of a before and after
  if (s.name === 'catering') return Math.min(2, Math.floor(3 * (innerWidth <= 900 ? clamp((0.7 - top) / 0.45) : clamp(-r.top / Math.max(1, r.height - innerHeight)))));
  if (innerWidth <= 900) return clamp((0.68 - top) / 0.22);
  return clamp((-r.top / Math.max(1, r.height - innerHeight) - 0.18) / 0.5);
}
function show(s, v) {
  s.v = v;
  if (s.name === 'launches') { const n = Math.round(v * 42); scrub.value = n; launched.textContent = n; floor?.set('launches', n); }
  else if (s.name === 'career') { visit(v); floor?.set(s.name, v); }
  else if (s.name === 'catering') { press(s.name, v); floor?.set(s.name, v); }
  else { press(s.name, v); /* neither is marked while the number is still counting */ count(s.name, v); floor?.set(s.name, v); }
}
function tell() {
  STORIES.forEach((s) => {
    // A visitor's own choice stays until they scroll on
    if (s.held !== null) { if (Math.abs(scrollY - s.held) < innerHeight * 0.2) return; s.held = null; }
    const p = progress(s);
    if (p !== s.v) show(s, p);
  });
}
$$('[data-switch] button').forEach((b) => b.addEventListener('click', () => {
  const n = b.closest('[data-switch]').dataset.switch, s = STORIES.find((x) => x.name === n);
  if (s) { s.held = scrollY; show(s, +b.value); } else { press(n, b.value); floor?.set(n, +b.value); }
}));
scrub.addEventListener('input', () => { const s = STORIES.find((x) => x.name === 'launches'); s.held = scrollY; show(s, scrub.value / 42); });

// Pin each ticket in the middle of the space under the rail, or by its foot if it is taller than that
function seat() {
  const bar = $('.top').offsetHeight;
  $$('.stop .ticket').forEach((t) => { const h = t.offsetHeight; t.style.setProperty('--seat', Math.min(Math.max(bar + 24, (innerHeight + bar - h) / 2), innerHeight - h - 16) + 'px'); t.style.setProperty('--low', innerHeight - h - 12 + 'px'); });
}

/* Labels on the overview */
const PINS = [['queue', 'Queue', '320 tickets to 208'], ['payroll', 'Payroll', '50–60% to 95%'], ['hours', 'Hours', 'Menus: 6–7h to 2–4h'], ['catering', 'Catering', 'In progress'], ['launches', 'Launches', '0 to 42 open']];
const pins = PINS.map(([id, label, note]) => {
  const a = document.createElement('a'); a.href = '#' + id; a.textContent = label;
  const s = document.createElement('small'); s.textContent = note; a.append(s); $('#pins').append(a); return a;
});
function placePins(t) {
  const phone = innerWidth <= 900, show = t < 0.12 && (!phone || scrollY > innerHeight * 0.45), box = $('#pins');
  box.style.visibility = show ? 'visible' : 'hidden';
  if (!show) return;
  const top = $('.hero').getBoundingClientRect().top;
  pins.forEach((a, i) => {
    const [x, y] = floor.pin(PINS[i][0]), w = a.offsetWidth;
    a.style.transform = `translate(${Math.min(innerWidth - w - 8, Math.max(8, x - w / 2))}px,${y - top - a.offsetHeight}px)`;
  });
}

/* Where the model sits on screen, clear of the text */
function frame(name, W, H) {
  if (W <= 900) return name === 'overview' ? { cx: 0.5, cy: 0.92 + drop(W, H), w: 0.96, h: 0.6 } : { cx: 0.5, cy: 0.3, w: 0.94, h: 0.3 };
  const text = Math.min(W * 0.05, 80) + (name === 'overview' ? Math.min(430, W * 0.36) : 440), left = text / W, w = 1 - left;
  return { cx: left + w / 2 + (name === 'overview' ? 0.025 : 0), cy: 0.54, w: w * (name === 'overview' ? 0.99 : 0.88), h: 0.74 };
}

// On phones and narrow windows the model starts below the introduction, however short the window, and rises as you scroll
function drop(W, H) { const foot = $('.intro').getBoundingClientRect().bottom + scrollY; return clamp((foot + 20 + Math.min(W * 0.33, H * 0.3)) / H - 0.92); }
const slide = () => (innerWidth <= 900 ? Math.min(1, scrollY / (innerHeight * 0.75)) * (0.38 + drop(innerWidth, innerHeight)) : 0);

let ticking = false;
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; mark(); tell(); if (floor) { floor.slide(slide()); floor.go(where()); } });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { floor?.resize(); seat(); onScroll(); });
seat(); document.fonts?.ready.then(seat);
mark(); tell();

async function start() {
  if (navigator.connection?.saveData) { root.classList.add('flat-floor'); return; }
  try {
    await Promise.all([document.fonts.load('700 40px "Barlow Condensed"'), document.fonts.load('600 16px Barlow')]);
    const { createFloor } = await import('./floor.js');
    const canvas = $('#floor');
    floor = createFloor({ canvas, reduced, frame });
    floor.onframe = placePins;
    // Start from the state this scroll position calls for, with no catch-up animation
    STORIES.forEach((s) => { show(s, progress(s)); floor.set(s.name, s.name === 'launches' ? Math.round(s.v * 42) : s.v, true); });
    floor.slide(slide());
    floor.jump(where());
    if (where() === 0) floor.open();
    root.classList.add('live');
    canvas.addEventListener('webglcontextlost', () => { floor = null; root.classList.remove('live'); root.classList.add('flat-floor'); $('#pins').hidden = true; });
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => {
      floor?.look(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
      if (e.target.id === 'career') e.target.style.cursor = floor?.job(e.clientX, e.clientY) >= 0 ? 'pointer' : '';
      if (e.target.id === 'top') e.target.style.cursor = floor?.hit(e.clientX, e.clientY) ? 'pointer' : '';
    }, { passive: true });
    $('#career').addEventListener('click', (e) => { const n = e.target.id === 'career' ? floor?.job(e.clientX, e.clientY) : -1; if (n >= 0) location.hash = ROUTE[n].id; });
    $('#top').addEventListener('click', (e) => { const n = e.target.id === 'top' && floor?.hit(e.clientX, e.clientY); if (n) $('#' + n).scrollIntoView(); });
  } catch (e) { console.warn('3D floor unavailable, showing the still version.', e); root.classList.add('flat-floor'); }
}
start();

/* Links to a job open its details */
function reveal(hash) { const d = hash.startsWith('#r-') && $(hash); if (d && 'open' in d) d.open = true; }
addEventListener('hashchange', () => reveal(location.hash));
document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#r-"]'); if (a) reveal(a.hash); });
reveal(location.hash);

/* Hire me for */
const FIT = [
  ['Operations', [['50–60% → 95%', 'Payroll completed on time across 19 restaurants.', '#payroll'], ['320 → 208', 'Open tickets after a Jira dashboard set the order of work.', '#queue'], ['+32%', 'Tasks completed per week in a team of 10.', '#r-skilledforce']],
    'Faizan Tariq is a Senior Operations Associate who leads an eight-member team and builds the tools that keep it on time: on-time payroll from 50–60% to 95%, open tickets down 35%, and 32% more tasks completed per week in a team he previously managed.'],
  ['Implementation', [['42 open', 'Restaurants launched as a team since August 2026, with zero churn.', '#launches'], ['3–4 a week', 'Each taken live in two to three weeks.', '#launches'], ['ERPNext', 'Rollout for five users: migration, testing and training.', '#r-onescreen']],
    'Faizan Tariq leads restaurant launches at AIO App: an eight-member team that takes 3–4 restaurants live per week, with 42 launched since August 2026 and zero churn. He also configured and supported an ERPNext rollout.'],
  ['Automation', [['5h → 1–3h', 'Per approval cycle, with n8n and Python.', '#hours'], ['3 weeks', 'To build a payroll dashboard with automated alerts.', '#payroll'], ['3 → 12', 'Pizza clients after I designed and coded the ordering interface.', '#r-associate']],
    'Faizan Tariq finds where time is lost and automates it: approvals from five hours to one to three with n8n and Python, and a payroll alert dashboard that helped raise on-time payroll from 50–60% to 95%.'],
  ['Business analysis', [['Lead', 'Main point of contact for a new Catering Module.', '#catering'], ['6–7h → 2–4h', 'To build a menu, after my research and feature requests.', '#hours'], ['UAT', 'Plus data migration on a production ERPNext rollout.', '#r-onescreen']],
    'Faizan Tariq turns operational problems into product requirements. He leads a new Catering Module, and wrote the feature requests that cut menu creation from 6–7 hours to 2–4.'],
  ['Supply chain', [['95%', 'Of deliveries on time across five regional vendors.', '#r-onescreen'], ['ERPNext', 'Inventory, stock, shipping and tracking for five users.', '#r-onescreen'], ['350', 'Dealerships reported on daily, with monthly and quarterly forecasts.', '#r-coopable']],
    'Faizan Tariq is an industrial engineer with supply chain systems experience: an ERPNext rollout across inventory, stock and shipping, and five regional vendors with 95% of deliveries on time.']
];
const picks = $('#picks'), fit = $('#fit');
function choose(i) {
  const [, proof, pitch] = FIT[i];
  [...picks.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
  const list = document.createElement('ul'); list.className = 'proof';
  proof.forEach(([big, text, href]) => {
    const li = document.createElement('li'), b = document.createElement('b'), a = document.createElement('a');
    b.textContent = big; a.textContent = text; a.href = href; li.append(b, a); list.append(li);
  });
  const p = document.createElement('p'); p.className = 'pitch'; p.textContent = pitch;
  const c = document.createElement('button'); c.className = 'btn small'; c.type = 'button'; c.textContent = 'Copy summary';
  c.addEventListener('click', () => copy(pitch, 'Summary copied'));
  fit.replaceChildren(list, p, c);
}
FIT.forEach(([name], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => choose(i)); picks.append(b); });
choose(0);

/* Copy */
let hush;
async function copy(text, done) {
  const say = $('#say');
  try { await navigator.clipboard.writeText(text); say.textContent = done; } catch { say.textContent = 'Couldn’t copy. Select the text instead.'; }
  say.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => say.classList.remove('on'), 2200);
}
$('#copy').addEventListener('click', () => copy('ftariq377@gmail.com', 'Email copied'));

/* CV */
const cv = $('#cv');
$$('[data-cv]').forEach((b) => b.addEventListener('click', () => {
  $$('img[data-src]', cv).forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  cv.showModal(); root.classList.add('lock');
}));
$('#cv-close').addEventListener('click', () => cv.close());
cv.addEventListener('click', (e) => { if (e.target === cv) cv.close(); });
cv.addEventListener('close', () => root.classList.remove('lock'));
