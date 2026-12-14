import { examRules as bundledExamRules } from './catalog.js?v=5';

const DAY = 86_400_000;
export const TOKEN_KEY = 'progresege_token';
const numberFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });
export const longDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
export const periodLabels = { 30: '30 дней', 90: '90 дней', all: 'Всё время' };

export const state = {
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
  taskFilter: 'all',
  chartSubject: '',
  historySubject: '',
  subjectSearch: '',
  addSubject: null,
  savingAccount: null,
};

export function storage(key, value) {
  try {
    if (value === undefined) return sessionStorage.getItem(key);
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // The app also works when the browser blocks storage.
  }
  return null;
}

export function fmt(value) {
  return value == null ? '—' : numberFormat.format(value);
}

export function formatDate(value, formatter = shortDate) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const formatted = formatter.format(date);
  return formatter === shortDate ? formatted.replace(/\.$/, '') : formatted;
}

export function formatRuntime(minutes) {
  if (!minutes) return '—';
  const hours = Math.floor(minutes / 60);
  if (!hours) return `${minutes} мин`;
  return minutes % 60 ? `${hours} ч ${minutes % 60} мин` : `${hours} ч`;
}

function plural(value, forms) {
  const last = value % 10;
  const lastTwo = value % 100;
  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  return last === 1 ? forms[0] : last >= 2 && last <= 4 ? forms[1] : forms[2];
}

export function countExams(value) {
  return `${value} ${plural(value, ['пробник', 'пробника', 'пробников'])}`;
}

export function route() {
  return location.hash.replace(/^#\/?/, '').split('/');
}

export function getSubject(id) {
  return state.data.subjects.find(subject => String(subject.id) === String(id));
}

export function activeSubjects() {
  return state.data.subjects.filter(subject => subject.active);
}

export function getExam(id) {
  return state.data.exams.find(exam => String(exam.id) === String(id));
}

export function examsFor(subjectId, period = 'all') {
  const cutoff = period === 'all' ? -Infinity : Date.now() - Number(period) * DAY;
  return state.data.exams.filter(exam =>
    (!subjectId || String(exam.subject_id) === String(subjectId)) &&
    (period === 'all' || +new Date(exam.created_at) >= cutoff)
  );
}

export function sortExams(exams) {
  return exams.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at) || b.id - a.id);
}

export function rulesFor(subject) {
  const rules = state.demo ? bundledExamRules : state.data?.examRules;
  return rules && Object.hasOwn(rules, subject?.name) ? rules[subject.name] : null;
}

export function scoreMax(subject) {
  const scale = Object.values(rulesFor(subject)?.scale ?? {});
  return scale.length ? Math.max(...scale) : null;
}


export function summary(exams) {
  const scores = exams.map(exam => exam.test_score);
  const total = scores.reduce((sum, score) => sum + score, 0);
  const best = exams.reduce((leader, exam) =>
    !leader || leader.test_score < exam.test_score ? exam : leader, null);
  return {
    best,
    average: scores.length ? total / scores.length : null,
    delta: scores.length > 1 ? scores[0] - scores[1] : null,
  };
}

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function errorMessage(status, data, path) {
  const messages = {
    'Incorrect username or password': 'Неверное имя пользователя или пароль.',
    'Invalid or expired token': 'Сеанс закончился. Войди снова.',
    'User not found': 'Пользователь не найден.',
    'Subject not found': 'Предмет не найден.',
    'User subject not found': 'Предмет ещё не выбран.',
    'Exam not found': 'Пробник не найден.',
    'Not Found': 'Запись не найдена.',
    'You have not selected this subject': 'Сначала добавь предмет в свой список.',
    'Answer model for this subject is not configured': 'Сервер пока не принимает результаты по этому предмету.',
  };
  let detail = data?.detail;
  if (Array.isArray(detail)) {
    detail = detail.map(issue => {
      const field = String(issue.loc?.at(-1) ?? '').replace('task_number_', 'Задание № ');
      return [field, issue.msg].filter(Boolean).join(' — ');
    }).join('. ');
  }
  if (detail && typeof detail === 'string') {
    return Object.hasOwn(messages, detail) ? messages[detail] : `${detail} (HTTP ${status})`;
  }
  if (status === 401 && path === '/login') return 'Неверное имя пользователя или пароль.';
  if (path === '/register' && status >= 500) {
    return `Ошибка регистрации (HTTP ${status}). Если имя уже занято, выбери другое или войди в аккаунт.`;
  }
  return `Сервер вернул ошибку HTTP ${status}. Попробуй ещё раз.`;
}

export async function api(path, { method = 'GET', body, cache } = {}) {
  const token = state.token;
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let response;
  let raw;
  try {
    response = await fetch(path, { method, headers, body: JSON.stringify(body), cache, signal: controller.signal });
    raw = await response.text();
  } catch {
    const issue = controller.signal.aborted ? 'Сервер долго не отвечает.' : 'Нет связи с сервером.';
    const hint = method === 'POST' && path === '/exams'
      ? 'Перед повторной отправкой обнови историю и проверь, сохранился ли пробник.'
      : 'Проверь подключение и попробуй снова.';
    throw new RequestError(0, `${issue} ${hint}`);
  } finally {
    clearTimeout(timer);
  }

  let data = null;
  try {
    if (raw) data = JSON.parse(raw);
  } catch {
    if (response.ok) throw new RequestError(response.status, 'Сервер прислал данные в неизвестном формате.');
  }
  if (response.ok) return data;
  if (response.status === 401 && token && token === state.token && path !== '/login') {
    document.dispatchEvent(new Event('sessionexpired'));
  }
  throw new RequestError(response.status, errorMessage(response.status, data, path));
}

export async function fetchAccount() {
  const [user, catalog, selected, exams, examRules] = await Promise.all([
    api('/profile'), api('/subjects/available'), api('/subjects'), api('/exams'), loadExamRules(),
  ]);
  const activeIds = new Set(selected.subjects.map(subject => subject.id));
  return {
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
}

async function loadExamRules() {
  try {
    return await api('/exam-rules', { cache: 'no-store' });
  } catch (error) {
    if (error.status !== 404) throw error;
    return null;
  }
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

export function startDemo() {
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

export function draftKey(id) {
  return `progresege_draft_${state.data.user.id}_${id}`;
}

export function readDraft(id) {
  const key = draftKey(id);
  try {
    return state.drafts.get(key) ?? JSON.parse(storage(key)) ?? {};
  } catch {
    return {};
  }
}

export function writeDraft(form) {
  const key = draftKey(form.dataset.subject);
  const draft = Object.fromEntries(new FormData(form));
  state.drafts.set(key, draft);
  if (!state.demo) storage(key, JSON.stringify(draft));
}
