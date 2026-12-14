import { state, periodLabels, activeSubjects, rulesFor, route, scoreMax, getSubject } from './data.js';

const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  moon: '<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>',
  system: '<rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M12 17v3m-4 0h8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 6 0 0 1 15 0"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10M12 14v3"/>',
  play: '<circle cx="12" cy="12" r="9.25"/><path d="m10 8.5 5.5 3.5-5.5 3.5Z" fill="currentColor" stroke-width="1"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  focus: '<path d="M9 18h6m-5 3h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7Z"/>',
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
  'Русский язык': ['blue', 'book'],
  'Информатика': ['mint', 'code'],
  'Физика': ['amber', 'atom'],
  'Математика (профиль)': ['lavender', 'math'],
  'Математика (база)': ['blue', 'math'],
  'Обществознание': ['rose', 'people'],
  'История': ['amber', 'history'],
  'Литература': ['rose', 'book'],
  'Химия': ['lavender', 'atom'],
  'Биология': ['mint', 'leaf'],
  'География': ['blue', 'globe'],
};
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function icon(name, classes = '') {
  return `<svg class="icon ${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

export function button(label, href, mark, variant = 'button--primary') {
  return `<a class="button ${variant}" href="#/${href}">${mark ? icon(mark) : ''}${label}</a>`;
}

export function brand() {
  return `<a class="brand" href="#/overview" aria-label="ProgresEGE — обзор">
    <img src="/static/img/favicon.svg?v=6" width="36" height="36" alt="">
    <span>Progres<span class="brand-accent">EGE</span></span>
  </a>`;
}

export function subjectIcon(subject) {
  const [tone, mark] = subjectMarks[subject?.name] ?? ['amber', 'language'];
  return `<span class="subject-icon tone-${tone}">${icon(mark)}</span>`;
}

export function empty(mark, title, description = '', action = '') {
  return `<div class="empty">
    <span class="empty-icon">${icon(mark)}</span>
    <h3>${title}</h3>
    ${description ? `<p>${description}</p>` : ''}
    ${action}
  </div>`;
}

export function periodSelect(key) {
  return `<label class="select-wrap"><span class="visually-hidden">Период</span>
    <select data-period="${key}">
      ${['30', '90', 'all'].map(value => `<option value="${value}" ${state.periods[key] === value ? 'selected' : ''}>${periodLabels[value]}</option>`).join('')}
    </select>${icon('down')}
  </label>`;
}

export function subjectSelect(id, value, subjects, firstLabel = '') {
  return `<label class="select-wrap"><span class="visually-hidden">Предмет</span>
    <select id="${id}">
      ${firstLabel ? `<option value="">${firstLabel}</option>` : ''}
      ${subjects.map(subject => `<option value="${subject.id}" ${String(subject.id) === String(value) ? 'selected' : ''}>${escapeHtml(subject.name)}</option>`).join('')}
    </select>${icon('down')}
  </label>`;
}


export function themes() {
  const modes = [['light', 'Светлая', 'sun'], ['system', 'Как в системе', 'system'], ['dark', 'Тёмная', 'moon']];
  return `<div class="themes" role="group" aria-label="Тема оформления">
    ${modes.map(([choice, name, mark]) => `<button type="button" data-scheme="${choice}"
      aria-pressed="${document.documentElement.dataset.preference === choice}" aria-label="${name}" title="${name}">${icon(mark)}</button>`).join('')}
  </div>`;
}

export function header(title, action = '', description = '') {
  return `<div class="heading"><div><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>${action}</div>`;
}

export function panel(title, content, tools = '', classes = '') {
  return `<section class="panel ${classes}">
    <div class="panel-head"><h2>${title}</h2>${tools}</div>${content}
  </section>`;
}

export function metric(title, value, caption, mark, tone) {
  return `<div class="metric">
    <span class="metric-icon tone-${tone}">${icon(mark)}</span>
    <div><h2>${title}</h2><strong>${value}</strong><p>${caption}</p></div>
  </div>`;
}

export function scaleNotice(subject) {
  const rules = rulesFor(subject);
  if (!rules?.canRecord) return '';
  const total = rules.limits.reduce((sum, max) => sum + max, 0);
  const ceiling = rules.scale[total];
  const max = scoreMax(subject);
  if (ceiling == null || ceiling >= max) return '';
  return `<p class="notice">${icon('info')}<span>По текущей шкале сервера максимум за все задания
    (${total} из ${total}) даёт ${ceiling} из ${max} тестовых баллов.</span></p>`;
}

export function addLink(id = '') {
  if (!id && !activeSubjects().some(item => rulesFor(item)?.canRecord)) {
    return button('Выбрать предметы', 'subjects', 'book');
  }
  return button('Добавить пробник', id ? `add/${id}` : 'add', 'plus');
}

export function textLink(label, path) {
  return `<a class="text-link" href="#/${path}">${label}${icon('right')}</a>`;
}

export function backLink(label, path) {
  return `<a class="back" href="#/${path}">${icon('back')}${label}</a>`;
}

export function shell(content) {
  const [page, id] = route();
  const subject = page === 'subject' ? getSubject(id) : null;
  const addPath = subject?.active && rulesFor(subject)?.canRecord ? `add/${id}` : 'add';
  const current = ({ exam: 'history', add: 'add', subject: 'stats' })[page] || page || 'overview';
  const name = state.data.user.name;
  const nav = [
    ['overview', 'Обзор', 'home'],
    ['subjects', 'Предметы', 'book'],
    ['add', 'Добавить', 'plus'],
    ['stats', 'Статистика', 'chart'],
    ['history', 'Пробники', 'history'],
  ];
  return `<header class="topbar">
    <div class="bar-inner">
      ${brand()}
      <nav class="navigation" aria-label="Основная навигация">
        ${nav.map(([key, label, mark]) => `<a href="#/${key === 'add' ? addPath : key}" class="nav-${key}" ${current === key ? 'aria-current="page"' : ''}>
          ${icon(mark)}<span>${label}</span>
        </a>`).join('')}
      </nav>
      <div class="profile-tools">
        ${state.demo ? '<span class="demo-label">Демо</span>' : ''}
        <details class="profile">
          <summary aria-label="Меню профиля"><span class="avatar">${escapeHtml(Array.from(name.trim())[0]?.toUpperCase() || 'У')}</span>
            <span class="user-name">${escapeHtml(name)}</span>${icon('down')}</summary>
          <div class="profile-popover">
            <strong>${escapeHtml(name)}</strong>
            ${state.demo ? '<p>Демо-режим. Изменения действуют до обновления страницы.</p>' : ''}
            <div class="theme-row">Тема ${themes()}</div>
            <button type="button" data-action="exit">${icon('logout')}${state.demo ? 'Выйти из демо' : 'Выйти из аккаунта'}</button>
          </div>
        </details>
      </div>
    </div>
  </header>
  <main class="content" id="main" tabindex="-1">${content}</main>`;
}

export function notFound(title, href) {
  return empty('file', title, 'Проверь ссылку или вернись к списку.', button('Вернуться', href, 'back', 'button--secondary'));
}
