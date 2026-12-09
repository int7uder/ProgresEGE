import { examRules as bundledExamRules } from './catalog.js?v=5';

const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
const DAY = 86_400_000;
const TOKEN_KEY = 'progresege_token';
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const periodLabels = { 30: '30 дней', 90: '90 дней', all: 'Всё время' };

const icons = {
  logo: '<path d="M4 17l5-5 4 2 7-9m-6 0h6v6"/>',
  home: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.5"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="14" width="6.5" height="6.5" rx="1.5"/>',
  book: '<path d="M12 6.5v14m0-14c-2.7-2.2-6-2.7-9-1.6v13.8c3-1.1 6.3-.6 9 1.8 2.7-2.4 6-2.9 9-1.8V4.9c-3-1.1-6.3-.6-9 1.6Z"/>',
  history: '<path d="M3 11a9 9 0 1 1 2.7 7.4M3 4v7h7m2-4v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  logout: '<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8m-6 0h6v6"/>',
  trophy: '<path d="M8 21h8m-4-5v5M7 4h10v6a5 5 0 0 1-10 0V4ZM7 6H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
  file: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6m-6 4h6m-6 4h4"/>',
  chart: '<path d="M3 4v16h18M8 15v-4m5 4V8m5 7V5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  eyeOff: '<path d="m3 3 18 18M10.6 6.1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.7 3.7M6.5 7.5A17 17 0 0 0 2 12s3.5 6 10 6c1 0 2-.15 2.9-.45"/>',
  search: '<circle cx="10.8" cy="10.8" r="5.8"/><path d="m15 15 5 5"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-16-2 20"/>',
  math: '<path d="M18 5H6l6 7-6 7h12"/>',
  language: '<path d="m3 17 5-11 5 11M5 13h6m3 0h7m-1 0c0 3-2 5-5 6m4-2 2 2"/>',
  atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
  leaf: '<path d="M20 4c-9 0-15 4-15 10a5 5 0 0 0 5 5c6 0 10-6 10-15ZM4 20l9-9"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 19v-2a6 6 0 0 1 12 0v2m1-14a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
};

const subjectMarks = {
  'Русский язык': ['lavender', 'book'],
  'Информатика': ['mint', 'code'],
  'Физика': ['blue', 'atom'],
  'Математика (профиль)': ['lavender', 'math'],
  'Математика (база)': ['blue', 'math'],
  'Обществознание': ['rose', 'people'],
  'История': ['amber', 'history'],
  'Литература': ['rose', 'book'],
  'Химия': ['lavender', 'atom'],
  'Биология': ['mint', 'leaf'],
  'География': ['blue', 'globe'],
};
const lineColors = ['#6047d9', '#1d997e', '#e08045', '#3975c9', '#b64a84', '#846139'];

const state = {
  token: storage(TOKEN_KEY),
  data: null,
  phase: 'loading',
  loadError: '',
  authMode: 'login',
  notice: '',
  demo: new URLSearchParams(location.search).has('demo'),
  details: new Map(),
  drafts: new Map(),
  periods: { overview: '30', history: 'all', subject: 'all' },
  chartSubject: '',
  historySubject: '',
  subjectSearch: '',
  addSubject: null,
  savingAccount: null,
};

function storage(key, value) {
  try {
    if (value === undefined) return sessionStorage.getItem(key);
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // The app also works when the browser blocks storage.
  }
  return null;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function icon(name, classes = '') {
  return `<svg class="icon ${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function button(label, href, mark, variant = 'button--primary') {
  return `<a class="button ${variant}" href="#/${href}">${mark ? icon(mark) : ''}${label}</a>`;
}

function brand() {
  return `<a class="brand" href="#/overview" aria-label="ProgresEGE — обзор">
    <img src="/static/img/favicon.svg" width="36" height="36" alt="">
    <span>Progres<span class="brand-accent">EGE</span></span>
  </a>`;
}

function subjectIcon(subject) {
  const [tone, mark] = subjectMarks[subject?.name] ?? ['amber', 'language'];
  return `<span class="subject-icon tone-${tone}">${icon(mark)}</span>`;
}

function fmt(value) {
  return value == null ? '—' : numberFormat.format(value);
}

function formatDate(value, formatter = shortDate) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = formatter.format(date);
  return formatter === shortDate ? formatted.replace(/\.$/, '') : formatted;
}

function formatRuntime(minutes) {
  if (!minutes) return '—';
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} ч ${minutes % 60} мин` : `${minutes} мин`;
}

function plural(value, forms) {
  const last = value % 10;
  const lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  return last === 1 ? forms[0] : last >= 2 && last <= 4 ? forms[1] : forms[2];
}

function countExams(value) {
  return `${value} ${plural(value, ['пробник', 'пробника', 'пробников'])}`;
}

function route() {
  return location.hash.replace(/^#\/?/, '').split('/');
}

function navigate(path) {
  if (location.hash === `#/${path}`) render();
  else location.hash = `#/${path}`;
}

function getSubject(id) {
  return state.data.subjects.find(subject => String(subject.id) === String(id));
}

function activeSubjects() {
  return state.data.subjects.filter(subject => subject.active);
}

function getExam(id) {
  return state.data.exams.find(exam => String(exam.id) === String(id));
}

function examsFor(subjectId, period = 'all') {
  const cutoff = period === 'all' ? -Infinity : Date.now() - Number(period) * DAY;
  return state.data.exams.filter(exam =>
    (!subjectId || String(exam.subject_id) === String(subjectId)) &&
    +new Date(exam.created_at) >= cutoff
  );
}

function sortExams(exams) {
  return exams.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at) || b.id - a.id);
}

function rulesFor(subject) {
  const rules = state.demo ? bundledExamRules : state.data?.examRules;
  return rules && Object.hasOwn(rules, subject?.name) ? rules[subject.name] : null;
}

function scoreMax(subject) {
  const scale = Object.values(rulesFor(subject)?.scale ?? {});
  return scale.length ? Math.max(...scale) : null;
}

function showToast(message, error = false) {
  toast.classList.toggle('toast--error', error);
  toast.hidden = false;
  toast.textContent = message;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
    toast.textContent = '';
  }, 4500);
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function api(path, { method = 'GET', body, cache } = {}) {
  const token = state.token;
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(path, { method, headers, body: JSON.stringify(body), cache });
  } catch {
    throw new RequestError(0, 'Нет связи с сервером. Проверь подключение и попробуй снова.');
  }
  if (response.ok) return response.status === 204 ? null : response.json();

  if (response.status === 401 && token === state.token && token && path !== '/login') {
    resetSession('Сеанс закончился. Войди снова, чтобы продолжить.');
  }
  const messages = {
    401: path === '/login' ? 'Проверь имя пользователя и пароль.' : 'Войди снова, чтобы продолжить.',
    403: 'Сервер отклонил запрос. Проверь, выбран ли предмет.',
    404: 'Запись не найдена.',
    422: 'Проверь введённые данные.',
  };
  throw new RequestError(
    response.status,
    messages[response.status] || 'Сервер не смог обработать запрос. Попробуй позже.',
  );
}

function resetSession(notice = '') {
  state.token = null;
  storage(TOKEN_KEY, null);
  state.demo = false;
  state.data = null;
  state.details.clear();
  state.authMode = 'login';
  state.phase = 'ready';
  state.notice = notice;
  state.chartSubject = '';
  state.historySubject = '';
  state.subjectSearch = '';
  state.addSubject = null;
  state.savingAccount = null;
  render();
}

async function loadExamRules() {
  try {
    return await api('/exam-rules', { cache: 'no-store' });
  } catch (error) {
    if (error.status !== 404) throw error;
    return null;
  }
}

async function loadAccount() {
  const token = state.token;
  state.phase = 'loading';
  render();
  try {
    const [user, catalog, selected, exams, examRules] = await Promise.all([
      api('/profile'), api('/subjects/available'), api('/subjects'), api('/exams'), loadExamRules(),
    ]);
    if (state.token !== token || state.demo) return;
    const activeIds = new Set(selected.subjects.map(subject => subject.id));
    state.data = {
      user,
      subjects: catalog.subjects.map(subject => ({ ...subject, active: activeIds.has(subject.id) })),
      exams: sortExams(exams),
      examRules: examRules ?? {
        ...bundledExamRules,
        'История': { ...bundledExamRules['История'], canRecord: false },
        'Математика (профиль)': { ...bundledExamRules['Математика (профиль)'], canRecord: false },
      },
      usesLegacyRules: examRules === null,
    };
    state.phase = 'ready';
  } catch (error) {
    if (state.token !== token) return;
    state.phase = 'error';
    state.loadError = error.message;
  }
  render();
}

function loadDetails(id) {
  if (state.details.has(id) || state.demo) return;
  const entry = { phase: 'loading' };
  state.details.set(id, entry);
  api(`/exams/${id}`).then(
    tasks => Object.assign(entry, { phase: 'ready', tasks }),
    error => Object.assign(entry, { phase: 'error', message: error.message }),
  ).finally(() => {
    if (state.details.get(id) === entry) renderDetails();
  });
}

function demoAnswers(limits, primary, seed) {
  const scores = limits.map(() => 0);
  const order = limits.map((_, index) => index)
    .sort((a, b) => (a * 13 + seed * 11) % limits.length - (b * 13 + seed * 11) % limits.length);
  for (const index of order) {
    scores[index] = Math.min(limits[index], primary);
    primary -= scores[index];
  }
  return scores.map((score, index) => ({ number: index + 1, score }));
}

function startDemo() {
  const active = ['Русский язык', 'Информатика', 'Физика'];
  const subjects = Object.keys(bundledExamRules).map((name, index) => ({
    id: index + 1, name, active: active.includes(name),
  }));
  const schedule = [
    { name: active[0], days: [27, 21, 15, 11, 6, 1], points: [34, 37, 36, 40, 42, 44] },
    { name: active[1], days: [26, 20, 14, 8, 3], points: [15, 18, 19, 21, 24] },
    { name: active[2], days: [24, 18, 12, 5], points: [18, 24, 23, 30] },
  ];
  state.demo = true;
  state.phase = 'ready';
  state.details.clear();
  state.chartSubject = '';
  state.historySubject = '';
  state.subjectSearch = '';
  state.addSubject = null;
  state.periods.overview = '30';
  const exams = [];
  for (const series of schedule) {
    const subject = subjects.find(item => item.name === series.name);
    const rules = rulesFor(subject);
    for (const [index, days] of series.days.entries()) {
      const id = exams.length + 1;
      const primary = series.points[index];
      exams.push({
        id, subject_id: subject.id, runtime: 155 + (id * 17) % 70,
        primary_score: primary, test_score: rules.scale[primary],
        created_at: new Date(Date.now() - days * DAY).toISOString(),
      });
      state.details.set(id, { phase: 'ready', tasks: demoAnswers(rules.limits, primary, id) });
    }
  }
  state.data = { user: { id: 'demo', name: 'Саша' }, subjects, exams: sortExams(exams) };
}

function endDemo() {
  const url = new URL(location.href);
  url.searchParams.delete('demo');
  url.hash = '';
  history.replaceState(null, '', url);
  state.demo = false;
  state.data = null;
  state.details.clear();
  if (state.token) loadAccount();
  else resetSession();
}

function empty(mark, title, description = '', action = '') {
  return `<div class="empty">
    <span class="empty-icon">${icon(mark)}</span>
    <h3>${title}</h3>
    ${description ? `<p>${description}</p>` : ''}
    ${action}
  </div>`;
}

function panel(title, subtitle, content, action = '', classes = '') {
  return `<section class="panel ${classes}">
    <div class="panel-header">
      <div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      ${action}
    </div>
    ${content}
  </section>`;
}

function pageHeading(title, description, action = '') {
  return `<div class="page-heading">
    <div><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>
    ${action}
  </div>`;
}

function breadcrumbs(section, detail) {
  return `<div class="breadcrumbs"><span>Кабинет</span>${icon('right')}<strong>${section}</strong>
    ${detail ? `${icon('right')}<span>${detail}</span>` : ''}
  </div>`;
}

function shell(content, section, detail = '') {
  const name = state.data.user.name;
  const nav = [
    ['overview', 'Обзор', 'home'],
    ['subjects', 'Предметы', 'book'],
    ['history', 'Пробники', 'history'],
  ];
  return `<div class="layout">
    <aside class="sidebar">
      ${brand()}
      <nav class="navigation" aria-label="Разделы кабинета">
        ${nav.map(([href, label, mark]) => `<a class="nav-link" href="#/${href}" ${section === label ? 'aria-current="page"' : ''}>
          ${icon(mark)}<span>${label}</span>
        </a>`).join('')}
      </nav>
      <button class="nav-link sidebar-exit" data-action="exit">${icon('logout')}<span>${state.demo ? 'Выйти из демо' : 'Выйти'}</span></button>
    </aside>
    <div class="workspace">
      <header class="topbar">
        ${breadcrumbs(section, detail)}
        <div class="top-user">
          ${state.demo ? '<span class="demo-badge"><i></i> Демо-режим</span>' : ''}
          <span class="avatar" aria-hidden="true">${escapeHtml(Array.from(name.trim())[0]?.toUpperCase() || 'У')}</span>
          <span class="profile-name">${escapeHtml(name)}</span>
        </div>
      </header>
      <main class="content" id="main" tabindex="-1">${content}</main>
    </div>
  </div>`;
}

function hero() {
  const hasSubject = activeSubjects().some(subject => rulesFor(subject)?.canRecord);
  return `<section class="hero">
    <div class="hero-text">
      <h2>${hasSubject ? 'Запиши следующий<br>пробник' : 'Начни с выбора<br>предметов'}</h2>
      <p>${hasSubject ? 'Отметь баллы по заданиям и посмотри, как меняется твой результат.' : 'Выбери, что сдаёшь, и сохрани первый результат. Так появится точка отсчёта.'}</p>
      ${hasSubject ? button('Добавить пробник', 'add', 'plus', 'button--hero') : button('Выбрать предметы', 'subjects', 'arrow', 'button--hero')}
    </div>
    <img class="hero-art" src="/static/img/progress.webp" alt="" width="780" height="520" fetchpriority="high">
  </section>`;
}

function metric(title, value, caption, mark, tone) {
  return `<div class="metric">
    <div class="metric-content"><h2>${title}</h2><strong>${value}</strong><p>${caption}</p></div>
    <span class="metric-icon tone-${tone}">${icon(mark)}</span>
  </div>`;
}

function overview() {
  const { user, exams } = state.data;
  const selected = activeSubjects();
  const hundred = exams.filter(exam => scoreMax(getSubject(exam.subject_id)) === 100);
  const best = hundred.reduce((highest, exam) => !highest || exam.test_score > highest.test_score ? exam : highest, null);
  const period = state.periods.overview;
  const chartExams = examsFor(state.chartSubject, period);
  const chartSubjects = state.data.subjects.filter(subject => exams.some(exam => exam.subject_id === subject.id));
  const graphOptions = `<div class="filters">
    ${chartSubjects.length > 1 ? subjectSelect('chartSubject', state.chartSubject, chartSubjects, 'Шкала до 100') : ''}
    ${periodSelect('overview')}
  </div>`;
  return shell(`
    ${pageHeading(`Привет, ${escapeHtml(user.name)}!`, 'Здесь собраны твои результаты и динамика подготовки к ЕГЭ.')}
    ${hero()}
    <div class="metrics">
      ${metric('Пробники', fmt(exams.length), 'За всё время', 'file', 'lavender')}
      ${metric('Лучший балл', best ? `${fmt(best.test_score)} <small>/ 100</small>` : '—', best ? escapeHtml(getSubject(best.subject_id)?.name ?? '') : 'По 100-балльной шкале', 'trophy', 'mint')}
      ${metric('Мои предметы', fmt(selected.length), 'В подготовке', 'book', 'amber')}
    </div>
    <div class="dashboard-grid">
      ${panel('Динамика баллов', '', chart(chartExams, getSubject(state.chartSubject) ?? (chartSubjects.length === 1 ? chartSubjects[0] : null)), graphOptions, 'chart-panel')}
      ${panel('Мои предметы', '', subjectSummary(selected), button('Все', 'subjects', 'right', 'button--text button--reverse'), 'subjects-panel')}
    </div>
    ${panel('Последние пробники', '', examTable(exams.slice(0, 5), 'Здесь появятся твои результаты.'), button('Вся история', 'history', 'arrow', 'button--text button--reverse'))}
  `, 'Обзор');
}

function subjectSummary(subjects) {
  if (!subjects.length) return empty('book', 'Выбери, что сдаёшь', '', button('К предметам', 'subjects', 'arrow', 'button--secondary'));
  return `<div class="subject-summary">${subjects.slice(0, 5).map(subject => {
    const exams = examsFor(subject.id);
    const latest = exams[0];
    const max = scoreMax(subject);
    return `<a class="subject-summary-row" href="#/subject/${subject.id}">
      ${subjectIcon(subject)}
      <span class="summary-label"><strong>${escapeHtml(subject.name)}</strong><small>${countExams(exams.length)}</small></span>
      <span class="summary-score">${fmt(latest?.test_score)}${latest && max ? `<small> / ${max}</small>` : ''}</span>
    </a>`;
  }).join('')}</div>`;
}

function periodSelect(key) {
  return `<label class="select-wrap"><span class="visually-hidden">Период</span>
    <select data-period="${key}">
      ${['30', '90', 'all'].map(value => `<option value="${value}" ${state.periods[key] === value ? 'selected' : ''}>${periodLabels[value]}</option>`).join('')}
    </select>
  </label>`;
}

function subjectSelect(id, value, subjects, firstLabel = '') {
  return `<label class="select-wrap"><span class="visually-hidden">Предмет</span>
    <select id="${id}">
      ${firstLabel ? `<option value="">${firstLabel}</option>` : ''}
      ${subjects.map(subject => `<option value="${subject.id}" ${String(subject.id) === String(value) ? 'selected' : ''}>${escapeHtml(subject.name)}</option>`).join('')}
    </select>
  </label>`;
}

function chart(exams, focusSubject) {
  const max = scoreMax(focusSubject) || 100;
  const plotExams = exams.filter(exam => focusSubject || scoreMax(getSubject(exam.subject_id)) === 100);
  if (!plotExams.length) return empty('chart', 'Пока нет результатов', 'Сохрани пробник или выбери другой период.');

  const groups = new Map();
  for (const exam of [...plotExams].reverse()) {
    if (!groups.has(exam.subject_id)) groups.set(exam.subject_id, []);
    groups.get(exam.subject_id).push(exam);
  }
  const low = +new Date(plotExams.at(-1).created_at);
  const high = +new Date(plotExams[0].created_at);
  const range = high - low;
  const tickCount = Math.min(5, Math.floor(range / DAY) + 1);
  const ticks = tickCount === 1 ? [low] : Array.from({ length: tickCount },
    (_, index) => low + range * index / (tickCount - 1));
  const axis = max === 5 ? [5, 4, 3, 2, 1, 0] : [100, 75, 50, 25, 0];
  const x = exam => range ? 2 + 96 * (+new Date(exam.created_at) - low) / range : 50;
  const y = exam => 100 - 100 * exam.test_score / max;
  const series = [...groups].map(([id, items], index) => {
    const subject = getSubject(id);
    return { items, name: subject?.name ?? 'Предмет', color: lineColors[index % lineColors.length] };
  });
  return `<div class="chart">
    <div class="chart-legend">${series.map(item => `<span><i style="--series:${item.color}"></i>${escapeHtml(item.name)}</span>`).join('')}</div>
    <div class="chart-frame">
      <div class="chart-axis" aria-hidden="true">${axis.map(value => `<span>${value}</span>`).join('')}</div>
      <div class="chart-field" aria-label="Баллы по датам">
        <div class="chart-grid" aria-hidden="true">${axis.map(() => '<i></i>').join('')}</div>
        <svg class="chart-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${series.map(item => `<polyline points="${item.items.map(exam => `${x(exam)},${y(exam)}`).join(' ')}"
            stroke="${item.color}" vector-effect="non-scaling-stroke" fill="none" stroke-width="2.5"
            stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
        </svg>
        ${series.map(item => item.items.map(exam => {
          const label = `${item.name}, ${formatDate(exam.created_at, longDate)} — ${exam.test_score} из ${max}`;
          return `<a class="chart-point" style="--x:${x(exam)}%;--y:${y(exam)}%;--series:${item.color}"
            aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}" href="#/exam/${exam.id}"></a>`;
        }).join('')).join('')}
      </div>
      <div class="chart-ticks" aria-hidden="true">${ticks.map(value => `<span>${formatDate(value)}</span>`).join('')}</div>
    </div>
  </div>`;
}

function examTable(exams, emptyMessage) {
  if (!exams.length) return empty('file', 'Нет пробников', emptyMessage);
  return `<div class="table-wrap">
    <table class="exam-table">
      <thead><tr><th scope="col">Предмет</th><th scope="col">Дата записи</th><th scope="col">Результат</th><th scope="col">Время</th><th scope="col"><span class="visually-hidden">Действия</span></th></tr></thead>
      <tbody>${exams.map(exam => {
        const subject = getSubject(exam.subject_id);
        const name = escapeHtml(subject?.name ?? 'Предмет');
        const max = scoreMax(subject);
        return `<tr>
          <td><a class="table-subject" href="#/exam/${exam.id}">${subjectIcon(subject)}<span>${name}</span></a></td>
          <td>${formatDate(exam.created_at, longDate)}</td>
          <td><span class="score-badge">${fmt(exam.test_score)}${max ? ` <small>/ ${max}</small>` : ''}</span></td>
          <td>${formatRuntime(exam.runtime)}</td>
          <td><a class="icon-button" href="#/exam/${exam.id}" aria-label="Открыть пробник по предмету ${name}">${icon('right')}</a></td>
        </tr>`;
      }).join('')}</tbody>
    </table>
  </div>`;
}

function subjectsPage() {
  return shell(`
    ${pageHeading('Предметы', 'Выбери экзамены, к которым готовишься.')}
    ${state.data.usesLegacyRules ? '<p class="notice">Сервер не отдаёт правила экзаменов. Чтобы добавить пробник по истории или профильной математике, обнови серверную часть.</p>' : ''}
    <div class="subject-tools">
      <label class="search-field">${icon('search')}<span class="visually-hidden">Поиск по предметам</span>
        <input id="subjectSearch" type="search" placeholder="Поиск по предметам" value="${escapeHtml(state.subjectSearch)}">
      </label>
    </div>
    <div id="subjectCatalog">${subjectCatalog()}</div>
  `, 'Предметы');
}

function subjectCatalog() {
  const search = state.subjectSearch.trim().toLocaleLowerCase('ru');
  const results = state.data.subjects.filter(subject => subject.name.toLocaleLowerCase('ru').includes(search));
  if (!results.length) return empty('search', 'Предметы не найдены', 'Попробуй изменить запрос.');
  return [true, false].map(active => {
    const subjects = results.filter(subject => subject.active === active);
    if (!subjects.length) return '';
    return `<section class="subject-section">
      <h2>${active ? 'Мои предметы' : 'Доступные предметы'}</h2>
      <div class="subject-cards">${subjects.map(subjectCard).join('')}</div>
    </section>`;
  }).join('');
}

function subjectCard(subject) {
  const exams = examsFor(subject.id);
  const latest = exams[0];
  const max = scoreMax(subject);
  const action = subject.active
    ? button('Статистика', `subject/${subject.id}`, 'right', 'button--text button--reverse') + hideSubjectButton(subject.id)
    : `<button class="button button--secondary" type="button" data-activate="${subject.id}">${icon('plus')} Выбрать</button>`;
  return `<article class="subject-card">
    <div class="subject-card-head">
      ${subjectIcon(subject)}
      ${!rulesFor(subject)?.canRecord ? '<span class="status-badge">Запись недоступна</span>' : ''}
    </div>
    <h3>${escapeHtml(subject.name)}</h3>
    <p>${countExams(exams.length)}${latest ? ` · Последний результат ${fmt(latest.test_score)}${max ? ` / ${max}` : ''}` : ''}</p>
    <div class="subject-card-action filters">${action}</div>
  </article>`;
}

function hideSubjectButton(id) {
  return `<button class="button button--secondary" type="button" data-deactivate="${id}">Убрать из моих предметов</button>`;
}

function restrictionNote(subject) {
  if (rulesFor(subject)?.canRecord) return '';
  return `<p class="notice">${icon('info')}<span>По этому предмету пока нельзя сохранить новый пробник. Предыдущие результаты доступны в истории.</span></p>`;
}

function subjectPage(subject) {
  if (!subject) return notFound('Предмет не найден', 'subjects', 'Предметы');
  const period = state.periods.subject;
  const exams = examsFor(subject.id, period);
  const max = scoreMax(subject);
  const scores = exams.map(exam => exam.test_score);
  const best = scores.length ? Math.max(...scores) : null;
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
  const addExam = rulesFor(subject)?.canRecord ? button('Добавить пробник', `add/${subject.id}`, 'plus') : '';
  const action = subject.active
    ? `<div class="filters">${addExam}${hideSubjectButton(subject.id)}</div>`
    : `<button class="button button--primary" data-activate="${subject.id}">${icon('plus')} Выбрать предмет</button>`;
  return shell(`
    <div class="back-link">${button('К предметам', 'subjects', 'back', 'button--text')}</div>
    ${pageHeading(escapeHtml(subject.name), '', action)}
    ${restrictionNote(subject)}
    <div class="metrics">
      ${metric('Пробники', fmt(exams.length), periodLabels[period], 'file', 'lavender')}
      ${metric(max === 5 ? 'Лучшая оценка' : 'Лучший балл', fmt(best), max ? `Шкала до ${max}` : '', 'trophy', 'mint')}
      ${metric(max === 5 ? 'Средняя оценка' : 'Средний балл', fmt(average), periodLabels[period], 'chart', 'amber')}
    </div>
    <div class="dashboard-grid">
      ${panel(max === 5 ? 'Динамика оценок' : 'Динамика баллов', '', chart(exams, subject), periodSelect('subject'), 'chart-panel')}
      ${panel('Что повторить', 'По последним 5 пробникам за период', '<div id="taskSummary"></div>')}
    </div>
    ${panel('Пробники по предмету', '', examTable(exams, 'По этому предмету за выбранный период записей ещё нет.'))}
  `, 'Предметы', escapeHtml(subject.name));
}

function historyPage() {
  const subjects = state.data.subjects.filter(subject => state.data.exams.some(exam => exam.subject_id === subject.id));
  const exams = examsFor(state.historySubject, state.periods.history);
  return shell(`
    ${pageHeading('Пробники', 'История сохранённых результатов.', button('Добавить пробник', 'add', 'plus'))}
    ${panel('Все результаты', countExams(exams.length), examTable(exams, 'Сохрани результат или измени фильтры.'), `<div class="filters">
      ${subjectSelect('historySubject', state.historySubject, subjects, 'Все предметы')}
      ${periodSelect('history')}
    </div>`)}
  `, 'Пробники');
}

function scoreWithMax(score, max) {
  return `${fmt(score)}${max == null ? '' : ` <small>/ ${max}</small>`}`;
}

function examPage(exam) {
  if (!exam) return notFound('Пробник не найден', 'history', 'Пробники');
  const subject = getSubject(exam.subject_id);
  const limits = rulesFor(subject)?.limits;
  const primaryMax = limits?.reduce((sum, score) => sum + score, 0);
  return shell(`
    <div class="back-link">${button('К пробникам', 'history', 'back', 'button--text')}</div>
    ${pageHeading(escapeHtml(subject?.name ?? 'Результат пробника'), formatDate(exam.created_at, longDate), `<button class="button button--danger" data-action="confirm-delete">${icon('trash')} Удалить</button>`)}
    <div class="metrics">
      ${metric(scoreMax(subject) === 5 ? 'Оценка' : 'Тестовый балл', scoreWithMax(exam.test_score, scoreMax(subject)), 'Итог пробника', 'trophy', 'mint')}
      ${metric('Первичный балл', scoreWithMax(exam.primary_score, primaryMax), 'Сумма по заданиям', 'file', 'lavender')}
      ${metric('Время решения', formatRuntime(exam.runtime), '', 'clock', 'amber')}
    </div>
    ${panel('Баллы по заданиям', '', '<div id="examTasks" aria-live="polite"></div>')}
    <dialog id="deleteDialog" data-exam="${exam.id}" aria-labelledby="deleteTitle">
      <form method="dialog">
        <h2 id="deleteTitle">Удалить пробник?</h2>
        <p>Результат и баллы по заданиям будут удалены из истории.</p>
        <div class="dialog-actions">
          <button class="button button--secondary" value="cancel" autofocus>Отмена</button>
          <button class="button button--danger-solid" type="button" data-action="delete">Удалить пробник</button>
        </div>
        <p id="deleteError" class="form-error" role="alert"></p>
      </form>
    </dialog>
  `, 'Пробники', 'Результат');
}

function taskBreakdown(exam) {
  const entry = state.details.get(exam.id);
  if (!entry || entry.phase === 'loading') return '<p class="inline-status" role="status">Загружаем баллы по заданиям…</p>';
  if (entry.phase === 'error') {
    return `<div class="inline-status"><p>${escapeHtml(entry.message)}</p>
      <button class="button button--secondary" data-retry-details="${exam.id}">Повторить</button></div>`;
  }
  if (!entry.tasks.length) return empty('file', 'Баллы по заданиям недоступны');
  const limits = rulesFor(getSubject(exam.subject_id))?.limits;
  return `<div class="task-results">${entry.tasks.map(task => {
    const max = limits?.[task.number - 1];
    const tone = max == null ? 'neutral' : task.score === max ? 'good' : task.score === 0 ? 'bad' : 'partial';
    return `<div class="task-result task-result--${tone}">
      <span>№ ${task.number}</span><strong>${scoreWithMax(task.score, max)}</strong>
    </div>`;
  }).join('')}</div>
  ${limits ? '<div class="task-legend"><span>Максимум</span><span>Часть баллов</span><span>Ноль баллов</span></div>' : ''}`;
}

function weakTasks(exams, subject) {
  if (!exams.length) return empty('chart', 'Пока нет данных', 'Сохрани пробник, чтобы увидеть, где теряешь баллы.');
  const entries = exams.map(exam => state.details.get(exam.id));
  if (entries.some(entry => !entry || entry.phase === 'loading')) return '<p class="inline-status" role="status">Сравниваем баллы по заданиям…</p>';
  const tasks = entries.filter(entry => entry.phase === 'ready').flatMap(entry => entry.tasks);
  const limits = rulesFor(subject)?.limits;
  if (!tasks.length || !limits) return '<p class="inline-status">Баллы по заданиям недоступны.</p>';
  const totals = new Map();
  for (const task of tasks) {
    const max = limits[task.number - 1];
    if (!max) continue;
    const total = totals.get(task.number) ?? { score: 0, max: 0 };
    total.score += task.score;
    total.max += max;
    totals.set(task.number, total);
  }
  const weakest = [...totals].map(([number, total]) => ({
    number, rate: total.score / total.max,
  })).filter(item => item.rate < 1).sort((a, b) => a.rate - b.rate || a.number - b.number).slice(0, 3);

  if (!weakest.length) return empty('check', 'Все задания на максимум', 'По пробникам с доступными баллами.');
  return `<div class="weak-tasks">
    ${weakest.map(({ number, rate }) => `<div class="weak-task">
      <span>Задание № ${number}</span><strong>${Math.round(rate * 100)}%</strong>
      <progress value="${rate}" max="1" aria-label="Доля набранных баллов за задание № ${number}"></progress>
    </div>`).join('')}
    <p>Доля набранных баллов от максимума.</p>
  </div>`;
}

function renderDetails() {
  if (!state.data) return;
  const [page, id] = route();
  if (page === 'exam') {
    const exam = getExam(id);
    const target = document.querySelector('#examTasks');
    if (!exam || !target) return;
    loadDetails(exam.id);
    target.innerHTML = taskBreakdown(exam);
  }
  if (page === 'subject') {
    const subject = getSubject(id);
    const target = document.querySelector('#taskSummary');
    if (!subject || !target) return;
    const exams = examsFor(subject.id, state.periods.subject).slice(0, 5);
    exams.forEach(exam => loadDetails(exam.id));
    target.innerHTML = weakTasks(exams, subject);
  }
}

function draftKey(id) {
  return `progresege_draft_${state.data.user.id}_${id}`;
}

function readDraft(id) {
  const key = draftKey(id);
  try {
    return state.drafts.get(key) ?? JSON.parse(storage(key)) ?? {};
  } catch {
    return {};
  }
}

function writeDraft(form) {
  const key = draftKey(form.dataset.subject);
  const draft = Object.fromEntries(new FormData(form));
  state.drafts.set(key, draft);
  if (!state.demo) storage(key, JSON.stringify(draft));
}

function addPage(id) {
  const selected = activeSubjects();
  const available = selected.filter(subject => rulesFor(subject)?.canRecord);
  const requested = getSubject(id);
  const subject = available.find(item => String(item.id) === String(id || state.addSubject)) ?? available[0];
  const heading = pageHeading('Добавить пробник', 'Внеси первичные баллы по заданиям.');
  if (!subject || (requested?.active && !rulesFor(requested)?.canRecord)) {
    const description = selected.length ? 'Запись пробников по выбранным предметам пока недоступна.' : 'Сначала выбери предмет, чтобы открыть форму записи.';
    return shell(heading + panel('Выбери предмет', '', empty('book', description, '', button('К предметам', 'subjects', 'arrow', 'button--secondary'))), 'Пробники', 'Новый пробник');
  }
  const limits = rulesFor(subject).limits;
  const primaryMax = limits.reduce((sum, limit) => sum + limit, 0);
  const draft = readDraft(subject.id);
  return shell(`
    <div class="back-link">${button('К пробникам', 'history', 'back', 'button--text')}</div>
    ${heading}
    <form id="examForm" data-subject="${subject.id}">
      <section class="panel form-panel">
        <h2>О пробнике</h2>
        <div class="form-grid">
          <label class="field">Предмет
            <select id="addSubject">${available.map(item => `<option value="${item.id}" ${item.id === subject.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select>
          </label>
          <label class="field">Время решения, мин
            <input name="runtime" inputmode="numeric" type="number" min="0" max="2147483647" step="1" value="${escapeHtml(draft.runtime)}" placeholder="Необязательно">
          </label>
        </div>
      </section>
      <section class="panel form-panel">
        <div class="panel-header">
          <div><h2>Первичные баллы</h2><p>Пустые поля считаются нулями.</p></div>
          <button class="button button--secondary" type="button" data-action="clear-scores">Очистить баллы</button>
        </div>
        <div class="task-inputs">${limits.map((max, index) => {
          const number = index + 1;
          const name = `task_number_${number}`;
          return `<label class="task-input">
            <span>№ ${number} <small>из ${max}</small></span>
            <input type="number" name="${name}" min="0" max="${max}" step="1" inputmode="numeric"
              value="${escapeHtml(draft[name])}" placeholder="0" aria-label="Задание ${number}, максимум ${max}">
          </label>`;
        }).join('')}</div>
        <div class="form-footer">
          <span>Первичные баллы <output id="primaryTotal" aria-live="polite">0</output><small> / ${primaryMax}</small></span>
          <button class="button button--primary" type="submit" ${state.savingAccount === state.data ? 'disabled' : ''}>${icon('check')} Сохранить пробник</button>
        </div>
        <p class="form-error" id="examError" role="alert"></p>
      </section>
    </form>
  `, 'Пробники', 'Новый пробник');
}

function notFound(title, href, section) {
  return shell(panel(title, '', empty('file', 'Проверь ссылку или вернись к списку.', '', button('Вернуться', href, 'back', 'button--secondary'))), section);
}

function authPage() {
  const register = state.authMode === 'register';
  const notice = state.notice ? `<p class="notice">${icon('info')}<span>${escapeHtml(state.notice)}</span></p>` : '';
  return `<main class="auth-layout" id="main" tabindex="-1">
    <section class="auth-visual">
      ${brand()}
      <div class="auth-intro">
        <h1>Твой прогресс<br>в подготовке к ЕГЭ</h1>
        <p>Сохраняй результаты пробников, следи за баллами и находи задания, которые стоит повторить.</p>
      </div>
      <img class="auth-art" src="/static/img/progress.webp" width="780" height="520" alt="" fetchpriority="high">
    </section>
    <section class="auth-content" aria-labelledby="authTitle">
      <div class="auth-form-wrap">
        <h2 id="authTitle">${register ? 'Создать аккаунт' : 'Войти в кабинет'}</h2>
        <p class="auth-instructions">${register ? 'Выбери имя пользователя и пароль.' : 'Введи имя пользователя и пароль.'}</p>
        ${notice}
        <form id="authForm">
          <label class="field">Имя пользователя
            <input name="name" autocomplete="username" autocapitalize="off" spellcheck="false" required placeholder="Твоё имя пользователя">
          </label>
          <label class="field">Пароль
            <span class="password-field">
              <input name="password" id="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" required placeholder="Твой пароль">
              <button class="icon-button" type="button" data-action="password" aria-label="Показать пароль" aria-controls="password">${icon('eye')}</button>
            </span>
          </label>
          <p class="form-error" id="authError" role="alert"></p>
          <button class="button button--primary auth-submit" type="submit">${register ? 'Зарегистрироваться' : 'Войти'}${icon('arrow')}</button>
        </form>
        <p class="auth-switch">${register ? 'Уже есть аккаунт?' : 'Впервые здесь?'}
          <button class="text-button" data-action="auth-mode">${register ? 'Войти' : 'Создать аккаунт'}</button>
        </p>
        <div class="demo-link"><button class="button button--secondary" data-action="demo">${icon('chart')} Посмотреть демо</button></div>
      </div>
    </section>
  </main>`;
}

function render() {
  if (state.phase === 'loading') {
    app.innerHTML = '<main class="boot" id="main" tabindex="-1"><p role="status">Загружаем кабинет…</p></main>';
    return;
  }
  if (state.phase === 'error') {
    app.innerHTML = `<main class="boot" id="main" tabindex="-1">
      <div class="panel boot-panel">${brand()}<h1>Кабинет не загрузился</h1><p>${escapeHtml(state.loadError)}</p>
        <div class="filters"><button class="button button--primary" data-action="reload">Повторить</button>
        <button class="button button--secondary" data-action="exit">Выйти</button></div>
      </div>
    </main>`;
    return;
  }
  if (!state.data) {
    app.innerHTML = authPage();
    return;
  }
  const [page, id] = route();
  const pages = {
    subjects: subjectsPage,
    subject: () => subjectPage(getSubject(id)),
    history: historyPage,
    exam: () => examPage(getExam(id)),
    add: () => addPage(id),
  };
  app.innerHTML = Object.hasOwn(pages, page) ? pages[page]() : overview();
  renderDetails();
  const examForm = document.querySelector('#examForm');
  if (examForm) updatePrimary(examForm);
}

function updatePrimary(form) {
  const values = [...form.querySelectorAll('input[name^="task_number_"]')];
  const sum = values.reduce((total, input) => total + (input.valueAsNumber || 0), 0);
  form.querySelector('#primaryTotal').value = sum;
}

function renderFilter(control) {
  const selector = control.id ? `#${control.id}` : `[data-period="${control.dataset.period}"]`;
  render();
  document.querySelector(selector)?.focus({ preventScroll: true });
}

async function updateSubjectSelection(id, button, active) {
  const account = state.data;
  const subject = getSubject(id);
  if (!subject || subject.active === active) return;
  button.disabled = true;
  try {
    if (!state.demo) {
      try {
        const action = active ? 'activate' : 'deactivate';
        await api(`/subjects/${subject.id}/${action}`, { method: 'PATCH' });
      } catch (error) {
        if (!active || error.status !== 404) throw error;
        await api('/subjects', { method: 'POST', body: { subject_id: subject.id } });
      }
    }
    if (account !== state.data) return;
    subject.active = active;
    navigate(active ? `subject/${subject.id}` : 'subjects');
    showToast(active ? 'Предмет добавлен' : 'Предмет убран из списка. Пробники сохранены.');
  } catch (error) {
    if (account === state.data) {
      showToast(error.message, true);
    }
  } finally {
    button.disabled = false;
  }
}

async function deleteExam(button) {
  const dialog = button.closest('dialog');
  const exam = getExam(dialog.dataset.exam);
  const account = state.data;
  button.disabled = true;
  try {
    if (!state.demo) await api(`/exams/${exam.id}`, { method: 'DELETE' });
    if (account !== state.data) return;
    state.data.exams = state.data.exams.filter(item => item.id !== exam.id);
    state.details.delete(exam.id);
    if (!examsFor(exam.subject_id).length) {
      if (state.historySubject === String(exam.subject_id)) state.historySubject = '';
      if (state.chartSubject === String(exam.subject_id)) state.chartSubject = '';
    }
    dialog.close();
    navigate('history');
    showToast('Пробник удалён');
  } catch (error) {
    dialog.querySelector('#deleteError').textContent = error.status >= 500 ? 'Сервер не смог удалить пробник. Запись осталась в истории.' : error.message;
  } finally {
    button.disabled = false;
  }
}

async function submitAuth(form, fields) {
  const body = { name: fields.get('name'), password: fields.get('password') };
  if (!body.name.trim()) throw new Error('Введи имя пользователя.');
  if (state.authMode === 'register') {
    try {
      await api('/register', { method: 'POST', body });
    } catch (error) {
      if (error.status >= 500) throw new Error('Не удалось создать аккаунт. Попробуй другое имя или войди, если аккаунт уже есть.');
      throw error;
    }
  }
  const data = await api('/login', { method: 'POST', body });
  if (!form.isConnected || state.demo) return;
  state.token = data.access_token;
  state.notice = '';
  storage(TOKEN_KEY, state.token);
  await loadAccount();
  document.querySelector('#main')?.focus({ preventScroll: true });
}

async function submitExam(form, fields) {
  const subject = getSubject(form.dataset.subject);
  const rules = rulesFor(subject);
  const account = state.data;
  if (!subject?.active || !rules?.canRecord) throw new Error('Запись пробников по этому предмету недоступна.');
  const tasks = rules.limits.map((_, index) => ({
    number: index + 1, score: Number(fields.get(`task_number_${index + 1}`)),
  }));
  const answers = Object.fromEntries(tasks.map(task => [`task_number_${task.number}`, task.score]));
  const runtime = Number(fields.get('runtime'));
  const key = draftKey(subject.id);
  let id;
  if (state.demo) {
    const primary = tasks.reduce((sum, task) => sum + task.score, 0);
    id = Math.max(0, ...state.data.exams.map(exam => exam.id)) + 1;
    state.data.exams.unshift({
      id, subject_id: subject.id, runtime, primary_score: primary,
      test_score: rules.scale[primary], created_at: new Date().toISOString(),
    });
    state.details.set(id, { phase: 'ready', tasks });
  } else {
    const result = await api('/exams', { method: 'POST', body: { subject_id: subject.id, runtime, answers } });
    if (account !== state.data) return;
    id = result.exam_id;
  }
  state.drafts.delete(key);
  storage(key, null);

  if (!state.demo) {
    try {
      const exams = await api('/exams');
      if (account !== state.data) return;
      state.data.exams = sortExams(exams);
    } catch (error) {
      if (account === state.data) {
        state.phase = 'error';
        state.loadError = 'Пробник сохранён. Не удалось обновить историю.';
        navigate(`exam/${id}`);
      }
      return;
    }
  }
  navigate(`exam/${id}`);
  showToast(state.demo ? 'Пробник добавлен в демо' : 'Пробник сохранён');
}

document.addEventListener('click', event => {
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    document.querySelector('#main')?.focus();
    return;
  }

  const button = event.target.closest('button');
  if (!button) return;
  const { action, activate, deactivate, retryDetails } = button.dataset;
  if (activate) updateSubjectSelection(activate, button, true);
  if (deactivate) updateSubjectSelection(deactivate, button, false);
  if (retryDetails) {
    state.details.delete(Number(retryDetails));
    renderDetails();
  }
  switch (action) {
    case 'auth-mode': {
      const name = document.querySelector('#authForm [name="name"]').value;
      state.authMode = state.authMode === 'register' ? 'login' : 'register';
      state.notice = '';
      render();
      const input = document.querySelector('#authForm [name="name"]');
      input.value = name;
      input.focus();
      break;
    }
    case 'password': {
      const field = document.querySelector('#password');
      const reveal = field.type === 'password';
      field.type = reveal ? 'text' : 'password';
      button.innerHTML = icon(reveal ? 'eyeOff' : 'eye');
      button.setAttribute('aria-label', reveal ? 'Скрыть пароль' : 'Показать пароль');
      break;
    }
    case 'demo':
      startDemo();
      navigate('overview');
      break;
    case 'exit':
      if (state.demo) endDemo();
      else {
        history.replaceState(null, '', location.pathname + location.search);
        resetSession();
      }
      break;
    case 'reload':
      loadAccount();
      break;
    case 'clear-scores': {
      const form = button.closest('form');
      form.querySelectorAll('input[name^="task_number_"]').forEach(input => { input.value = ''; });
      writeDraft(form);
      updatePrimary(form);
      break;
    }
    case 'confirm-delete':
      document.querySelector('#deleteDialog').showModal();
      break;
    case 'delete':
      deleteExam(button);
      break;
  }
});

document.addEventListener('input', event => {
  const input = event.target;
  const form = input.closest('#examForm');
  if (form) {
    writeDraft(form);
    updatePrimary(form);
  }
  if (input.id === 'subjectSearch') {
    state.subjectSearch = input.value;
    document.querySelector('#subjectCatalog').innerHTML = subjectCatalog();
  }
});

document.addEventListener('change', event => {
  const control = event.target;
  if (control.dataset.period) {
    state.periods[control.dataset.period] = control.value;
    renderFilter(control);
  }
  if (control.id === 'historySubject' || control.id === 'chartSubject') {
    state[control.id] = control.value;
    renderFilter(control);
  }
  if (control.id === 'addSubject') {
    state.addSubject = control.value;
    navigate(`add/${control.value}`);
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id !== 'authForm' && form.id !== 'examForm') return;
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  const account = form.id === 'examForm' ? state.data : null;
  if (button.disabled || (account && state.savingAccount === account)) return;
  if (account) state.savingAccount = account;
  button.disabled = true;
  const error = form.querySelector('.form-error');
  error.textContent = '';
  try {
    const fields = new FormData(form);
    if (form.id === 'authForm') await submitAuth(form, fields);
    else await submitExam(form, fields);
  } catch (exception) {
    if (error.isConnected) error.textContent = exception.message;
    else if (account && state.data === account) showToast(exception.message, true);
  } finally {
    if (account && state.savingAccount === account) {
      state.savingAccount = null;
      const currentButton = document.querySelector('#examForm button[type="submit"]');
      if (currentButton) currentButton.disabled = false;
    }
    button.disabled = false;
  }
});

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
  document.querySelector('#main')?.focus({ preventScroll: true });
});

if (state.demo) {
  startDemo();
  render();
} else if (state.token) {
  loadAccount();
} else {
  state.phase = 'ready';
  render();
}
