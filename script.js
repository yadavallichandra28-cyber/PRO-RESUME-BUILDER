/* Pro Resume Builder — state, steps, live preview, save/load, PDF export */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const KEY = 'pro-resume-builder-v1';

const THEMES = [
  { id: 'classic', name: 'Classic', note: 'Centered header, clean single column.' },
  { id: 'sidebar', name: 'Sidebar', note: 'Colored side panel with photo and contact.' },
  { id: 'editorial', name: 'Editorial', note: 'Bold name with a strong top rule.' }
];

/* Repeating sections: [field, placeholder, optional 'area'] */
const LISTS = {
  experience:     { label: 'Experience',     add: '+ Add Experience',    fields: [['role', 'Job title'], ['company', 'Company'], ['period', 'Dates (e.g. 2022 – Present)'], ['details', 'One achievement per line', 'area']] },
  internships:    { label: 'Internships',    add: '+ Add Internship',    fields: [['role', 'Role'], ['company', 'Organization'], ['period', 'Dates'], ['details', 'One task or result per line', 'area']] },
  education:      { label: 'Education',      add: '+ Add Education',     fields: [['degree', 'Degree / course'], ['school', 'College / school'], ['period', 'Years (e.g. 2023 – 2027)']] },
  projects:       { label: 'Projects',       add: '+ Add Project',       fields: [['name', 'Project name'], ['link', 'Link (optional)'], ['details', 'What it does and what you built', 'area']] },
  certifications: { label: 'Certifications', add: '+ Add Certification', fields: [['name', 'Certification'], ['issuer', 'Issued by'], ['year', 'Year']] },
  languages:      { label: 'Languages',      add: '+ Add Language',      fields: [['name', 'Language'], ['level', 'Level (e.g. Fluent)']] }
};

const fresh = () => ({
  step: 1,
  level: 'fresher',
  theme: 'classic',
  design: { font: "'Inter', sans-serif", size: '14px', pad: '34px', accent: '#1f5eff' },
  info: { name: '', title: '', email: '', code: '+91', phone: '', city: '', link: '', photo: '', summary: '', skills: '', cover: '' },
  lists: Object.fromEntries(Object.keys(LISTS).map(k => [k, [{}]]))
});
let state = fresh();

/* ---------- Helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const filled = k => state.lists[k].filter(x => Object.values(x).some(v => v && String(v).trim()));
const bullets = t => t && t.trim()
  ? `<ul>${t.split('\n').filter(l => l.trim()).map(l => `<li>${esc(l.replace(/^[-•*]\s*/, ''))}</li>`).join('')}</ul>` : '';
const section = (title, body) => body ? `<section><h3>${title}</h3>${body}</section>` : '';
const entry = (a, b, c, extra = '') =>
  `<div class="entry"><div class="row"><b>${esc(a)}</b><span>${esc(c)}</span></div>${b ? `<div class="sub">${esc(b)}</div>` : ''}${extra}</div>`;

/* ---------- Resume blocks ---------- */
function blocks() {
  const i = state.info;
  return {
    summary: section('Summary', i.summary.trim() ? `<p>${esc(i.summary)}</p>` : ''),
    experience: section('Experience', filled('experience').map(x => entry(x.role, x.company, x.period, bullets(x.details))).join('')),
    internships: section('Internships', filled('internships').map(x => entry(x.role, x.company, x.period, bullets(x.details))).join('')),
    education: section('Education', filled('education').map(x => entry(x.degree, x.school, x.period)).join('')),
    projects: section('Projects', filled('projects').map(x => entry(x.name, x.link, '', bullets(x.details))).join('')),
    skills: section('Skills', i.skills.trim() ? `<div class="chips">${i.skills.split(',').map(s => s.trim()).filter(Boolean).map(s => `<span>${esc(s)}</span>`).join('')}</div>` : ''),
    certifications: section('Certifications', filled('certifications').map(x => entry(x.name, x.issuer, x.year)).join('')),
    languages: section('Languages', filled('languages').map(x => `<div>${esc(x.name)}${x.level ? ` — ${esc(x.level)}` : ''}</div>`).join(''))
  };
}

/* Freshers lead with education and projects; experienced people lead with work history. */
const ORDER = {
  fresher:     ['summary', 'education', 'projects', 'internships', 'skills', 'certifications', 'experience', 'languages'],
  experienced: ['summary', 'experience', 'internships', 'projects', 'education', 'skills', 'certifications', 'languages']
};

function paperHTML() {
  const i = state.info, b = blocks(), d = state.design;
  const contact = [i.email, i.phone && `${i.code} ${i.phone}`, i.city, i.link].filter(Boolean).map(esc);
  const style = `--accent:${d.accent};--font:${d.font};--fs:${d.size};--pad:${d.pad}`;
  const name = esc(i.name || 'Your Name'), title = i.title ? `<div class="title">${esc(i.title)}</div>` : '';
  let out;

  if (state.theme === 'sidebar') {
    const sideKeys = ['skills', 'languages', 'certifications'];
    const side = `<div class="side">${i.photo ? `<img src="${i.photo}" alt="">` : ''}
      <h3>Contact</h3>${contact.map(c => `<div>${c}</div>`).join('')}
      ${sideKeys.map(k => b[k]).join('')}</div>`;
    const main = `<div class="main"><h1>${name}</h1>${title}
      ${ORDER[state.level].filter(k => !sideKeys.includes(k)).map(k => b[k]).join('')}</div>`;
    out = `<div class="paper t-sidebar" style="${style}">${side}${main}</div>`;
  } else {
    out = `<div class="paper t-${state.theme}" style="${style}">
      <div class="head"><h1>${name}</h1>${title}<div class="contact">${contact.join(' | ')}</div></div>
      ${ORDER[state.level].map(k => b[k]).join('')}</div>`;
  }
  if (i.cover.trim()) {
    out += `<div class="paper t-${state.theme}" style="${style}"><h1>${name}</h1>${title}
      <h3>Cover Letter</h3><div class="cover">${esc(i.cover)}</div></div>`;
  }
  return out;
}

/* ---------- Render ---------- */
function fit(el) {
  const wrap = el.parentElement;
  const w = wrap.clientWidth - 24;
  el.style.zoom = w > 0 && w < 794 ? (w / 794).toFixed(3) : 1;
}
function render() {
  const html = paperHTML();
  ['#preview', '#preview2'].forEach(s => { const el = $(s); el.innerHTML = html; fit(el); });
}

/* ---------- Form ---------- */
function drawList(k) {
  const cfg = LISTS[k];
  $('#l-' + k).innerHTML = state.lists[k].map((it, n) => `<div class="item">
    ${cfg.fields.map(([f, ph, t]) => {
      const attrs = `placeholder="${esc(ph)}" aria-label="${esc(ph)}" data-l="${k}" data-n="${n}" data-f="${f}"`;
      return t === 'area' ? `<textarea rows="3" ${attrs}>${esc(it[f])}</textarea>` : `<input ${attrs} value="${esc(it[f])}">`;
    }).join('')}
    <button type="button" class="x" data-del="${k}" data-n="${n}">Remove</button></div>`).join('');
}
function buildForm() {
  $('#lists').innerHTML = Object.entries(LISTS).map(([k, c]) =>
    `<fieldset><legend>${c.label}</legend><div id="l-${k}"></div><button type="button" class="ghost" data-add="${k}">${c.add}</button></fieldset>`).join('');
  Object.keys(LISTS).forEach(drawList);
  $('#themeCards').innerHTML = THEMES.map(t =>
    `<button type="button" class="card" data-theme="${t.id}"><div class="swatch ${t.id}"></div><b>${t.name}</b><span>${t.note}</span></button>`).join('');
}
function syncForm() {
  $$('[data-k]').forEach(el => { el.value = state.info[el.dataset.k] ?? ''; });
  $$('[data-d]').forEach(el => { el.value = state.design[el.dataset.d]; });
  Object.keys(LISTS).forEach(drawList);
  $$('[data-level]').forEach(el => el.classList.toggle('on', el.dataset.level === state.level));
  $$('[data-theme]').forEach(el => el.classList.toggle('on', el.dataset.theme === state.theme));
}

/* ---------- Steps ---------- */
function go(n) {
  state.step = n;
  $$('.step').forEach((s, idx) => { s.hidden = idx + 1 !== n; });
  $('#stepLabel').textContent = `Step ${n} of 4`;
  $('#barFill').style.width = n * 25 + '%';
  render();
  window.scrollTo({ top: 0 });
}

/* ---------- Events ---------- */
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.k) state.info[t.dataset.k] = t.value;
  else if (t.dataset.d) state.design[t.dataset.d] = t.value;
  else if (t.dataset.l) state.lists[t.dataset.l][+t.dataset.n][t.dataset.f] = t.value;
  else return;
  render();
});

document.addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.go) go(+d.go);
  else if (d.level) { state.level = d.level; syncForm(); }
  else if (d.theme) { state.theme = d.theme; syncForm(); render(); }
  else if (d.tab) {
    $('#step3').dataset.view = d.tab;
    $$('.tabs button').forEach(b => b.classList.toggle('on', b === t));
    render();
  }
  else if (d.add) { state.lists[d.add].push({}); drawList(d.add); }
  else if (d.del) {
    const arr = state.lists[d.del];
    arr.splice(+d.n, 1);
    if (!arr.length) arr.push({});
    drawList(d.del); render();
  }
});

$('#photo').addEventListener('change', e => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => { state.info.photo = r.result; render(); };
  r.readAsDataURL(f);
});
$('#photoRemove').addEventListener('click', () => { state.info.photo = ''; $('#photo').value = ''; render(); });

const say = t => { $('#msg').textContent = t; };
$('#save').addEventListener('click', () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); say('Saved on this device.'); }
  catch { say('Could not save. Remove the profile picture and try again.'); }
});
$('#load').addEventListener('click', () => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return say('Nothing saved yet. Save first, then load.');
    state = { ...fresh(), ...JSON.parse(raw) };
    syncForm(); render(); say('Loaded your saved resume.');
  } catch { say('Could not load the saved resume.'); }
});
$('#exportPdf').addEventListener('click', () => {
  document.title = (state.info.name || 'Resume').trim() + ' - Resume';
  window.print(); /* In the print dialog, choose "Save as PDF". */
});

window.addEventListener('resize', () => ['#preview', '#preview2'].forEach(s => fit($(s))));

/* ---------- Start ---------- */
buildForm();
syncForm();
go(1);
