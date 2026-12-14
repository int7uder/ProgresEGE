import {
  state, TOKEN_KEY, storage, route, activeSubjects, examsFor, getSubject, getExam, rulesFor, sortExams,
  api, fetchAccount, startDemo, draftKey, writeDraft,
} from './data.js';
import { escapeHtml, icon, shell, brand, notFound } from './ui.js';
import { overview, subjectsPage, subjectCatalog, statsPage, historyPage, examPage } from './pages.js';
import { authPage, addPage, updateScores } from './forms.js';
import { analysis, taskBreakdown } from './charts.js';

const app = document.querySelector('#app');
const toast = document.querySelector('#toast');

function navigate(path) {
  if (location.hash === `#/${path}`) render();
  else location.hash = `#/${path}`;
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

function resetSession(notice = '') {
  toast.hidden = true;
  state.token = null;
  storage(TOKEN_KEY, null);
  state.demo = false;
  state.data = null;
  state.details.clear();
  state.drafts.clear();
  state.periods = { overview: '30', history: 'all', subject: 'all' };
  state.taskFilter = 'all';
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

async function loadAccount(newAccount = false) {
  const token = state.token;
  state.phase = 'loading';
  render();
  try {
    const data = await fetchAccount();
    if (state.token !== token || state.demo) return;
    if (newAccount) {
      for (const subject of data.subjects) subject.firstChoice = !subject.active;
    }
    state.data = data;
    state.phase = 'ready';
  } catch (error) {
    if (state.token !== token || state.demo) return;
    state.phase = 'error';
    state.loadError = error.message;
  }
  render();
}

function loadDetails(id) {
  const existing = state.details.get(id);
  if (existing) return existing.promise;
  if (state.demo) return;
  const entry = { phase: 'loading' };
  state.details.set(id, entry);
  entry.promise = api(`/exams/${id}`).then(tasks => {
    if (!Array.isArray(tasks)) throw new Error('Сервер не вернул список заданий.');
    Object.assign(entry, { phase: 'ready', tasks });
  }).catch(error => Object.assign(entry, { phase: 'error', message: error.message }));
  return entry.promise;
}

async function renderDetails() {
  const target = document.querySelector('#examTasks, #taskSummary');
  if (!target || !state.data) return;
  const { mode } = target.dataset;
  const subject = getSubject(target.dataset.subject);
  const exam = mode ? null : getExam(route()[1]);
  let records = [exam];
  if (mode === 'overview') records = examsFor(subject.id).slice(0, 5);
  else if (mode) records = examsFor(subject.id, state.periods.subject);
  const draw = () => {
    target.innerHTML = mode ? analysis(records, subject, mode === 'detail') : taskBreakdown(exam);
  };
  draw();
  const pending = records.filter(record => !state.details.has(record.id) || state.details.get(record.id).phase === 'loading');
  // The API exposes one request per exam. Limit traffic and stop queuing when the view changes.
  for (let i = 0; i < pending.length; i += 4) {
    await Promise.all(pending.slice(i, i + 4).map(record => loadDetails(record.id)));
    if (!target.isConnected) return;
    draw();
  }
}

function pageContent() {
  const [page, id, mode] = route();
  switch (page) {
    case 'subjects': return subjectsPage();
    case 'stats': {
      const current = getSubject(state.data.exams[0]?.subject_id);
      const subject = current?.active ? current : activeSubjects()[0] ?? current;
      if (subject) history.replaceState(null, '', `#/subject/${subject.id}`);
      return statsPage(subject, false);
    }
    case 'subject': {
      const subject = getSubject(id);
      return subject ? statsPage(subject, mode === 'detail') : notFound('Предмет не найден', 'subjects');
    }
    case 'history': return historyPage();
    case 'exam': return examPage(getExam(id));
    case 'add': return addPage(id);
    default: return overview();
  }
}

function render() {
  document.body.classList.toggle('signed-in', Boolean(state.data));
  if (state.phase === 'loading') {
    app.innerHTML = `<main class="boot" id="main" tabindex="-1"><div class="boot-panel" role="status">
      ${brand()}<p class="skeleton">Загружаем кабинет…</p></div></main>`;
    return;
  }
  if (state.phase === 'error') {
    app.innerHTML = `<main class="boot" id="main" tabindex="-1">
      <div class="panel boot-panel">${brand()}<h1>Кабинет не загрузился</h1><p role="alert">${escapeHtml(state.loadError)}</p>
        <div class="filters"><button class="button button--primary" data-action="reload">Повторить</button>
        <button class="button button--secondary" data-action="exit">Выйти</button></div>
      </div>
    </main>`;
    return;
  }
  app.innerHTML = state.data ? shell(pageContent()) : authPage();
  const heading = document.querySelector('.content h1, #authTitle')?.textContent || 'Подготовка к ЕГЭ';
  document.title = `${heading} · ProgresEGE`;
  renderDetails();
  const form = document.querySelector('#examForm');
  if (form) updateScores(form);
}

function renderFilter(control) {
  const selector = control.id ? `#${control.id}` : `[data-period="${control.dataset.period}"]`;
  render();
  document.querySelector(selector)?.focus({ preventScroll: true });
}

async function updateSubjectSelection(id, button, active) {
  const account = state.data;
  const subject = getSubject(id);
  if (!subject || subject.pending || subject.active === active) return;
  subject.pending = true;
  button.disabled = true;
  try {
    if (!state.demo) {
      const assign = () => api('/subjects', { method: 'POST', body: { subject_id: subject.id } });
      if (active && subject.firstChoice) {
        await assign();
      } else {
        // For existing accounts /subjects does not list inactive choices.
        try {
          const action = active ? 'activate' : 'deactivate';
          await api(`/subjects/${subject.id}/${action}`, { method: 'PATCH' });
        } catch (error) {
          if (!active || error.status !== 404 || account !== state.data) throw error;
          await assign();
        }
      }
    }
    if (account !== state.data) return;
    subject.firstChoice = false;
    subject.active = active;
    if (active) state.subjectSearch = '';
    if (button.isConnected) navigate(active ? `subject/${subject.id}` : 'subjects');
    else if (route()[0] !== 'add') render();
    showToast(active ? 'Предмет добавлен' : 'Предмет убран из списка. Пробники сохранены.');
  } catch (error) {
    if (account === state.data) {
      showToast(error.message, true);
    }
  } finally {
    subject.pending = false;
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
    dialog.querySelector('#deleteError').textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

async function submitAuth(form, fields) {
  const body = { name: fields.get('name'), password: fields.get('password') };
  if (!body.name.trim()) {
    form.elements.name.focus();
    throw new Error('Введи имя пользователя.');
  }
  if (!body.password) {
    form.elements.password.focus();
    throw new Error('Введи пароль.');
  }
  const register = state.authMode === 'register';
  if (register) {
    await api('/register', { method: 'POST', body });
    if (!form.isConnected) return;
  }
  let data;
  try {
    data = await api('/login', { method: 'POST', body });
  } catch (error) {
    if (!register || !form.isConnected) throw error;
    state.authMode = 'login';
    state.notice = `Аккаунт создан. Войди снова. ${error.message}`;
    render();
    document.querySelector('#authForm [name="name"]').value = body.name;
    return;
  }
  if (!form.isConnected || state.demo) return;
  state.token = data.access_token;
  state.notice = '';
  storage(TOKEN_KEY, state.token);
  if (register) history.replaceState(null, '', '#/overview');
  await loadAccount(register);
  document.querySelector('#main')?.focus({ preventScroll: true });
}

async function submitExam(form, fields) {
  if (!updateScores(form)) {
    form.querySelector('[aria-invalid="true"]').focus();
    return;
  }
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
  const submittedDraft = state.drafts.get(key);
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
  if (state.drafts.get(key) === submittedDraft) {
    state.drafts.delete(key);
    if (!state.demo) storage(key, null);
  }

  if (!state.demo) {
    try {
      const exams = await api('/exams');
      if (account !== state.data) return;
      state.data.exams = sortExams(exams);
    } catch (error) {
      if (account === state.data) {
        state.phase = 'error';
        state.loadError = `Пробник сохранён. Не удалось обновить историю. ${error.message}`;
        navigate(`exam/${id}`);
      }
      return;
    }
  }
  if (form.isConnected) navigate(`exam/${id}`);
  else if (route()[0] !== 'add') render();
  showToast(state.demo ? 'Пробник добавлен в демо' : 'Пробник сохранён');
}

document.addEventListener('click', event => {
  const menu = document.querySelector('.profile[open]');
  if (menu && !menu.contains(event.target)) menu.open = false;
  if (event.target.closest('.skip-link')) {
    event.preventDefault();
    document.querySelector('#main')?.focus();
    return;
  }
  const button = event.target.closest('button');
  if (!button) return;
  const { action, activate, deactivate, taskFilter } = button.dataset;
  if (activate) updateSubjectSelection(activate, button, true);
  if (deactivate) updateSubjectSelection(deactivate, button, false);
  if (taskFilter) {
    state.taskFilter = taskFilter;
    renderDetails();
    document.querySelector(`[data-task-filter="${taskFilter}"]`)?.focus({ preventScroll: true });
  }
  switch (action) {
    case 'retry-analysis':
      for (const [id, entry] of state.details) {
        if (entry.phase === 'error') state.details.delete(id);
      }
      renderDetails();
      break;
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
      history.replaceState(null, '', '?demo');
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
    case 'fill-scores':
    case 'clear-scores': {
      const form = button.closest('form');
      const inputs = [...form.querySelectorAll('.task-input input')];
      const previous = inputs.map(input => input.value);
      inputs.forEach(input => {
        input.value = action === 'fill-scores' ? input.dataset.max : '';
      });
      const undo = form.querySelector('[data-action="undo-scores"]');
      undo.hidden = false;
      undo.onclick = () => {
        inputs.forEach((input, index) => { input.value = previous[index]; });
        undo.hidden = true;
        writeDraft(form);
        updateScores(form);
      };
      writeDraft(form);
      updateScores(form);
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
  if (form && input.matches('input')) {
    if (input.name !== 'runtime') form.querySelector('[data-action="undo-scores"]').hidden = true;
    writeDraft(form);
    updateScores(form);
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
  if (control.id === 'statsSubject') {
    navigate(`subject/${control.value}${route()[2] === 'detail' ? '/detail' : ''}`);
  }
  if (control.id === 'addSubject') {
    state.addSubject = control.value;
    navigate(`add/${control.value}`);
  }
});

document.addEventListener('keydown', event => {
  const menu = document.querySelector('.profile[open]');
  if (menu && event.key === 'Escape') {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
  const input = event.target.closest('#examForm input');
  if (!input || event.key !== 'Enter') return;
  event.preventDefault();
  const inputs = Array.from(input.form.querySelectorAll('input'));
  const next = inputs[inputs.indexOf(input) + 1];
  if (next) {
    next.focus();
    next.select();
  } else input.form.querySelector('[type=submit]').focus();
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
  form.setAttribute('aria-busy', 'true');
  const error = form.querySelector('.form-error');
  error.textContent = '';
  try {
    const fields = new FormData(form);
    if (form.id === 'authForm') await submitAuth(form, fields);
    else await submitExam(form, fields);
  } catch (exception) {
    if (error.isConnected) {
      error.textContent = account ? `${exception.message} Черновик сохранён в этой вкладке.` : exception.message;
    } else if (account && state.data === account) showToast(exception.message, true);
  } finally {
    if (account && state.savingAccount === account) {
      state.savingAccount = null;
      const currentButton = document.querySelector('#examForm button[type="submit"]');
      if (currentButton) currentButton.disabled = false;
    }
    form.removeAttribute('aria-busy');
    button.disabled = false;
  }
});

document.addEventListener('sessionexpired', () => {
  resetSession('Сеанс закончился. Войди снова, чтобы продолжить.');
});

function updateConnection() {
  document.querySelector('#offline').hidden = navigator.onLine;
}
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

window.addEventListener('hashchange', () => {
  state.taskFilter = 'all';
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
