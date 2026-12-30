// Skills with proof, the automation demo and the question box.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const button = (text, act) => { const b = make('button', '', text); b.type = 'button'; b.addEventListener('click', act); return b; };

/* ---------- Skills, with proof ---------- */
const JOBS = {
  aio: ['Senior Operations Associate', 'AIO App'], associate: ['Operations Associate', 'AIO App'], coopable: ['Financial Reporting & Billing Operations', 'Coopable'],
  onescreen: ['Supply Chain Analyst', 'OneScreen'], skilledforce: ['Operations Lead', 'SkilledForce'], facto: ['Investments Associate', 'Facto Investments'],
  phoenix: ['Business Analyst Intern', 'The Phoenix Practice'], education: ['BSc Industrial Engineering', 'Özyeğin University']
};
// Every line restates a fact from the CV. A skill with no recorded example stays in the plain list below.
const SKILLS = [
  ['Automation', {
    'n8n': { onescreen: 'Automated approvals, cutting each cycle from five hours to 1–3.' },
    'Python': { onescreen: 'Automated approvals with n8n, cutting each cycle from five hours to 1–3.', phoenix: 'Modelled pricing, discounts and service costs for a new clinic.' },
    'Dashboards': { aio: 'Built a web dashboard that tracked 72 prospect demo accounts.', associate: 'Built the Jira dashboard (320 open tickets to 208) and the payroll dashboard (50–60% on time to 95%).' }
  }],
  ['Operations', {
    'Implementation and go-live': { aio: 'Lead a team that takes 3–4 restaurants live per week, with 42 since August 2026.', onescreen: 'Configured and supported an ERPNext rollout for five users, with guidance from senior staff.' },
    'Process improvement': { associate: 'Cut menu creation from 6–7 hours to 2–4 with research and feature requests.', onescreen: 'Cut approval cycles from five hours to 1–3.', skilledforce: 'Raised tasks completed per week by 32%.' },
    'Quality assurance': { aio: 'Own pre-launch checks across POS, kiosks, online ordering and KitchenHub.', coopable: 'Validated 8–10 Excel reports a day.' },
    'KPI reporting': { coopable: 'Reported daily on 350 U.S. dealerships.', skilledforce: 'Ran KPI tracking and weekly reporting for a team of 10.' },
    'Escalations': { aio: 'Escalation point for assigned live accounts, resolving issues for at-risk clients.' },
    'Vendor coordination': { onescreen: 'Coordinated five regional vendors, with 95% of deliveries on time.' },
    'Cost control': { skilledforce: 'Cut departmental operating expenses by 15% by removing redundant software.' }
  }],
  ['Systems', {
    'POS systems': { aio: 'Check every restaurant’s POS before it goes live.', associate: 'Designed and coded a pizza-ordering interface for POS, kiosk and online.' },
    'KitchenHub': { aio: 'Check KitchenHub integrations before every launch.' },
    'ERPNext': { onescreen: 'Configured inventory, stock, shipping, tracking, roles and workflow controls.' },
    'Jira': { associate: 'Built the dashboard that put the ticket backlog in order. Open tickets fell 35%.' },
    'Notion': { aio: 'Mapped the new Catering Module’s structure visually.' },
    'Shopify': { onescreen: 'Maintained catalogues for U.S. online ordering.' },
    'GoHighLevel': { skilledforce: 'Used it for workload allocation, KPI tracking and weekly reporting.' },
    'Hubstaff': { skilledforce: 'Used it for workload allocation, KPI tracking and weekly reporting.' }
  }],
  ['Analysis', {
    'Advanced Excel': { coopable: 'Built claims and marketing-fund forecasts with XLOOKUP, SUMIF and moving averages.', skilledforce: 'Managed budgets and reconciliation.', education: 'Used Excel Solver in the final-year capstone.' },
    'Forecasting': { coopable: 'Forecast claims and marketing funds by dealership, monthly and quarterly.' },
    'Requirements gathering': { aio: 'Research U.S. catering workflows and define features with product managers.', associate: 'Wrote the feature requests behind a full revamp of the menu tool.' },
    'Process mapping': { aio: 'Mapped the Catering Module’s structure in Notion.', coopable: 'Documented the reporting and billing workflows end to end.' },
    'User acceptance testing': { onescreen: 'Ran it for a production ERPNext rollout.' },
    'Data migration': { onescreen: 'Completed it for a production ERPNext rollout.' },
    'Simulation': { education: 'Modelled server capacity and data transfer in Arena, in a team of six.' }
  }],
  ['People', {
    'Team leadership': { aio: 'Lead a team that has grown from four to eight.', skilledforce: 'Managed a team of 10 serving 62 active U.S. clients.' },
    'Mentoring': { aio: 'Mentor a junior colleague on the Catering Module.' },
    'Training': { associate: 'Onboarded and trained three interns.', onescreen: 'Trained end users on ERPNext.' },
    'Stakeholder management': { aio: 'Personally manage key accounts.', associate: 'Agreed ticket priorities with the Head of Operations, product managers, and the AI and engineering teams.', facto: 'Presented findings to three client accounts alongside senior staff.' }
  }]
];
const PROOF = Object.assign({}, ...SKILLS.map(([, s]) => s));

const map = make('div', 'map'), chips = make('div', 'map-skills'), jobs = make('ul', 'map-jobs');
const NS = 'http://www.w3.org/2000/svg', wires = document.createElementNS(NS, 'svg');
wires.setAttribute('aria-hidden', 'true'); wires.classList.add('wires');
const rows = Object.entries(JOBS).map(([id, [title, firm]]) => {
  const li = make('li'), a = make('a'), p = make('p');
  a.href = '#r-' + id; a.append(make('b', '', title), make('span', '', firm)); li.append(a, p); jobs.append(li);
  return { id, li, p };
});
let chosen = null;
function wire() {
  wires.replaceChildren();
  if (!chosen || getComputedStyle(wires).display === 'none') return;
  const o = map.getBoundingClientRect(), c = chosen.getBoundingClientRect(), x = c.right - o.left, y = c.top + c.height / 2 - o.top;
  wires.setAttribute('viewBox', `0 0 ${o.width} ${o.height}`);
  rows.filter((r) => r.li.classList.contains('on')).forEach((r) => {
    const b = r.li.getBoundingClientRect(), X = b.left - o.left, Y = b.top + 26 - o.top, m = Math.max(40, (X - x) / 2), p = document.createElementNS(NS, 'path');
    p.setAttribute('d', `M${x} ${y}C${x + m} ${y} ${X - m} ${Y} ${X} ${Y}`); p.setAttribute('pathLength', '1'); wires.append(p);
  });
}
function prove(name, chip) {
  const was = chip.getBoundingClientRect().top, narrow = matchMedia('(max-width:900px)').matches;
  chosen = chip;
  $$('button', chips).forEach((b) => b.setAttribute('aria-pressed', String(b === chip)));
  rows.forEach((r) => { const t = PROOF[name][r.id]; r.li.classList.toggle('on', !!t); r.p.textContent = t || ''; });
  // On small screens the proof opens right under the chosen skill's group
  if (narrow) chip.closest('.group').after(jobs); else if (jobs.parentElement !== map) map.append(jobs);
  const shift = chip.getBoundingClientRect().top - was;
  if (shift) scrollBy({ top: shift, behavior: 'instant' });
  wire();
}
SKILLS.forEach(([group, set]) => {
  const g = make('div', 'group'), h = make('h3', '', group), w = make('div', 'chips');
  Object.keys(set).forEach((n) => { const b = button(n, () => prove(n, b)); b.setAttribute('aria-pressed', 'false'); w.append(b); });
  g.append(h, w); chips.append(g);
});
map.append(chips, wires, jobs);
$('#skill-list').replaceWith(map, make('p', 'also', 'Also: Claude Code for AI-assisted development, GitHub, Asana and Google Sheets. Languages: English (IELTS Academic 7.5), Urdu (native) and Turkish (basic).'));
prove('Process improvement', $$('button', chips).find((b) => b.textContent === 'Process improvement'));
new ResizeObserver(wire).observe(map);
addEventListener('resize', () => { if (chosen) prove(chosen.textContent, chosen); });

/* ---------- Run an automation ---------- */
// Simplified steps. Only the two totals on the page are real figures.
const STEPS = [
  ['Request', 'Request sent', 'Request sent'],
  ['Check', 'Waiting for someone to check the details', 'Details checked automatically'],
  ['Alert', 'Waiting for someone to tell the approver', 'Approver alerted automatically'],
  ['Decide', 'Waiting for the approver to notice it', 'Approver makes the decision'],
  ['Record', 'Waiting for someone to update the record', 'Record updated automatically']
];
const flow = $('#flow'), say = $('#flow-say'), run = $('#flow-run');
const nodes = STEPS.map(([name]) => { const li = make('li'); li.append(make('span', 'dot'), make('b', '', name)); $('#flow-steps').append(li); return li; });
let trip = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function reset() { trip++; nodes.forEach((n) => { n.className = ''; }); run.textContent = 'Run'; }
$$('#flow-mode button').forEach((b) => b.addEventListener('click', () => {
  flow.dataset.mode = b.value; $$('#flow-mode button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  reset(); say.textContent = b.value === 'on' ? 'Automation is on. Press Run.' : 'Automation is off. Press Run and watch it wait.';
}));
run.addEventListener('click', async () => {
  reset(); const id = trip, on = flow.dataset.mode === 'on'; run.textContent = 'Restart';
  for (let i = 0; i < STEPS.length; i++) {
    const [, off, auto] = STEPS[i], manual = !on && i > 0;
    nodes[i].className = manual ? 'stuck' : 'busy'; say.textContent = (on ? auto : off) + '.';
    await wait(manual ? 1700 : on && i === 3 ? 1100 : 550);
    if (id !== trip) return;
    nodes[i].className = 'done';
    await wait(300);
    if (id !== trip) return;
  }
  $(`[data-for=${flow.dataset.mode}]`, flow).classList.add('shown');
  say.textContent = on ? 'Done. Each approval cycle took 1–3 hours.' : 'Done, after four waits. Each approval cycle took about five hours. Now switch the automation on.';
  run.textContent = 'Run again';
});

/* ---------- Ask my portfolio ---------- */
// [example question, words that point to it, answer, proof link, link text]
const MAIL = 'mailto:ftariq377@gmail.com';
const ANSWERS = [
  ['Have you led a team?', /\b(led|lead|leads|leading|leader|leadership|manag(e|ed|er|ing) (a |any )?(team|people|staff)|team|direct reports|managers?|supervis\w*)\b/, 'Yes. I lead an eight-member team at AIO App that has grown from four. Before that, I managed a team of 10 at SkilledForce.', '#r-aio', 'See my current role'],
  ['What have you automated?', /\b(automat\w*|workflows?|scripts?|scripting|bots?)\b/, 'I automated an approval workflow at OneScreen with n8n and Python, which cut each cycle from five hours to 1–3. I also built a payroll dashboard with automated alerts for pay cycles, paydays and approval deadlines.', '#automation', 'Run the automation'],
  ['What’s your best result?', /\b(best|biggest|proud\w*|achievements?|accomplish\w*|results?|impact|strengths?|why (should|hire)|hire you)\b/, 'On-time payroll rose from 50–60% to 95% across 19 U.S. restaurants, after I built a dashboard that sends automated alerts. My team has also launched 42 restaurants since August 2026 with zero churn.', '#payroll', 'See the payroll story'],
  ['Can you relocate?', /\b(relocat\w*|move|moving|abroad|locat\w*|based|where (are|do) you|live|country|remote|work in|time ?zones?)\b/, 'I’m based in Islamabad and open to relocation. I’m also used to working across time zones: I’ve supported U.S. clients from Pakistan.', '#contact', 'Contact me'],
  ['When can you start?', /\b(start|notice|availab\w*|join|how soon)\b/, 'My notice period is one month.', '#contact', 'Contact me'],
  ['Can you code?', /\b(cod(e|ed|ing)|program\w*|develop(er|ment)?|software|technical|tech|engineer\w*|build|built|ai|claude|artificial intelligence)\b/, 'I build working tools. I’ve automated a workflow in Python, built web dashboards, and designed and coded a pizza-ordering interface. Pizza clients grew from 3 to 12 after it launched. I use Claude Code for AI-assisted development.', '#r-associate', 'See that role'],
  ['Do you have supply chain experience?', /\b(supply|logistics?|vendors?|suppliers?|procurement|inventory|warehous\w*|deliver(y|ies)|erp)\b/, 'Yes. At OneScreen I configured and supported an ERPNext rollout covering inventory, stock and shipping, with guidance from senior staff. I also coordinated five regional vendors, with 95% of deliveries on time.', '#r-onescreen', 'See that role'],
  ['How many years of experience do you have?', /\b(years?|how long|experienced?|background|about (you|yourself)|who are you|yourself)\b/, 'I have over two years in software implementation, process improvement and reporting, and a degree in Industrial Engineering.', '#career', 'Follow my career path'],
  ['What did you study?', /\b(stud(y|ied|ies)|degree|education|universit\w*|college|school|graduat\w*|qualifications?|scholarship|bachelor\w*)\b/, 'I have a BSc in Industrial Engineering from Özyeğin University in Istanbul, taught in English, with a 40% merit scholarship.', '#r-education', 'See my education'],
  ['Which languages do you speak?', /\b(languages?|speak|english|urdu|turkish|ielts|fluent)\b/, 'I speak fluent English (IELTS Academic 7.5), native Urdu and basic Turkish.', '#skills', 'See my skills'],
  ['How do you work with data?', /\b(data|reports?|reporting|analy\w*|excel|spreadsheets?|forecast\w*|dashboards?|kpis?|metrics)\b/, 'At Coopable I produced and validated 8–10 Excel reports a day covering 350 U.S. dealerships, and built monthly and quarterly forecasts. At AIO App I built the dashboards for tickets, payroll and demo accounts.', '#r-coopable', 'See that role'],
  ['Have you worked with clients?', /\b(clients?|customers?|accounts?|retention|churn|stakeholders?|present\w*)\b/, 'Yes. I personally manage key accounts at AIO App and act as an escalation point for assigned live accounts. The 42 restaurants my team has launched have had zero churn. At Facto Investments, I presented to three client accounts alongside senior staff.', '#r-aio', 'See my current role'],
  ['How do you handle problems?', /\b(problems?|challeng\w*|difficult|solv\w*|priorit\w*|tickets?|backlog|pressure|approach)\b/, 'I make the problem visible first. When hardware and software issues sat in one messy backlog, I built a Jira dashboard showing status and priority, then agreed with the other teams what to fix first. Open tickets fell from 320 to 208.', '#queue', 'See the ticket story'],
  ['What are you working on now?', /\b(now|current\w*|today|catering|product|new project|working on)\b/, 'I lead AIO App’s new Catering Module as its main point of contact: researching how U.S. restaurants run catering, mapping the module in Notion and defining features with product managers.', '#catering', 'See the Catering Module'],
  ['How do you launch a client?', /\b(launch\w*|implement\w*|onboard\w*|go.?live|roll.?outs?|restaurants?)\b/, 'Each launch goes from post-onboarding to live in two to three weeks. Nothing opens until POS, kiosks, online ordering and KitchenHub pass my checks. My team takes 3–4 restaurants live per week.', '#launches', 'See the launches'],
  ['How do I contact you?', /\b(contact|e-?mail|phone|call|reach|linkedin|cv|resume|interview)\b/, 'Email me at ftariq377@gmail.com or call +92 333 5566750. My CV is behind the “View CV” button at the top.', '#contact', 'Go to contact'],
  // Best answered in person
  [null, /\b(visas?|sponsor\w*|work (permit|authori[sz]ation)|right to work|salar(y|ies)|pay (do|are) you|compensation|expect\w*|gaps?|why did you leave|references?)\b/, 'That’s one to discuss directly. Email me and I’ll give you a clear answer.', MAIL, 'Email me', 5]
];
const ask = $('#ask'), out = $('#ask-out'), field = $('#ask-in');
function answer(q) {
  const t = q.toLowerCase().replace(/[’‘]/g, "'"), has = (w) => new RegExp('(^|[^a-z0-9])' + w.replace(/[^a-z0-9 ]/g, '.') + '($|[^a-z0-9])').test(t);
  const hits = ANSWERS.map(([, re, , , , w = 1], i) => [(t.match(new RegExp(re.source, 'g')) || []).length * w, -i, i]).filter((h) => h[0]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const exact = ANSWERS.findIndex(([e]) => e && e.toLowerCase().replace(/’/g, "'") === t.trim());
  // A named skill is answered from the same proof as the skills map
  const skill = Object.keys(PROOF).find((n) => has(n.toLowerCase())) || (has('excel') && 'Advanced Excel') || (has('pos') && 'POS systems');
  if (exact < 0 && skill && !(hits[0]?.[0] >= 5)) {
    const lines = Object.entries(PROOF[skill]).map(([id, line]) => [JOBS[id][1], line, '#r-' + id]);
    return { text: `Yes. Here’s my experience with ${/^(n8n|Python|POS|Kitchen|ERP|Jira|Notion|Shopify|GoHigh|Hubstaff)/.test(skill) ? skill : (skill === 'KPI reporting' ? skill : skill === 'Advanced Excel' ? 'Excel' : skill[0].toLowerCase() + skill.slice(1))}:`, lines };
  }
  const i = exact >= 0 ? exact : hits[0]?.[2];
  if (i === undefined) return { text: 'I don’t have a prepared answer to that. Email me and I’ll reply myself, or try one of the questions above.', href: MAIL, link: 'Email me' };
  const [, , text, href, link] = ANSWERS[i];
  return { text, href, link };
}
function link(text, href) {
  const a = make('a', '', text); a.href = href;
  if (href[0] === '#') a.addEventListener('click', () => ask.close());
  return a;
}
function reply(q) {
  const r = answer(q), box = [make('p', 'ask-q', q), make('p', 'ask-a', r.text)];
  if (r.lines) { const ul = make('ul'); r.lines.forEach(([firm, line, href]) => { const li = make('li'); li.append(link(firm, href), document.createTextNode(': ' + line)); ul.append(li); }); box.push(ul); }
  else { const p = make('p'); p.append(link(r.link, r.href)); box.push(p); }
  out.replaceChildren(...box);
}
$('#ask-form').addEventListener('submit', (e) => { e.preventDefault(); const q = field.value.trim(); if (q) reply(q); else field.focus(); });
ANSWERS.slice(0, 6).forEach(([q]) => $('#ask-try').append(button(q, () => { field.value = q; reply(q); })));
$$('[data-ask]').forEach((b) => b.addEventListener('click', () => { ask.showModal(); document.documentElement.classList.add('lock'); field.focus(); }));
$('#ask-close').addEventListener('click', () => ask.close());
ask.addEventListener('click', (e) => { if (e.target === ask) ask.close(); });
ask.addEventListener('close', () => document.documentElement.classList.remove('lock'));
