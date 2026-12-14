import { state, getSubject, rulesFor, scoreMax, activeSubjects, readDraft, fmt } from './data.js';
import { escapeHtml, themes, brand, button, header, icon, empty, backLink, scaleNotice } from './ui.js';

export function authPage() {
  const register = state.authMode === 'register';
  const notice = state.notice ? `<p class="notice" role="status">${icon('info')}${escapeHtml(state.notice)}</p>` : '';
  return `<main class="auth" id="main" tabindex="-1">
    <div class="auth-bar">${brand()}${themes()}</div>
    <div class="auth-inner">
      <section class="intro">
        <h1>Подготовка к ЕГЭ<br><span>под контролем</span></h1>
        <p>Записывай результаты пробников, отслеживай рост баллов и узнавай, что стоит повторить.</p>
      </section>
      <section class="auth-card" aria-labelledby="authTitle">
        <h2 id="authTitle">${register ? 'Создать аккаунт' : 'Вход в кабинет'}</h2>
        <p class="auth-switch">${register ? 'Уже есть аккаунт?' : 'Нет аккаунта?'}
          <button type="button" class="text-link" data-action="auth-mode">${register ? 'Войти' : 'Зарегистрироваться'}</button>
        </p>
        ${notice}
        <form id="authForm" novalidate>
          <label class="field"><span>Имя пользователя</span>
            <span class="input-shell">${icon('user')}
              <input name="name" autocomplete="username" autocapitalize="off" spellcheck="false"
                aria-describedby="authError" required placeholder="${register ? 'Придумай имя' : 'Введи имя'}">
            </span>
          </label>
          <div class="field">
            <label for="password">Пароль</label>
            <span class="input-shell">${icon('lock')}
              <input name="password" id="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}"
                required aria-describedby="authError" placeholder="${register ? 'Придумай пароль' : 'Введи пароль'}">
              <button class="icon-button" type="button" data-action="password" aria-label="Показать пароль" aria-controls="password">${icon('eye')}</button>
            </span>
          </div>
          <p class="form-error" id="authError" role="alert"></p>
          <button class="button button--primary auth-submit" type="submit">${register ? 'Зарегистрироваться' : 'Войти'}${icon('arrow')}</button>
        </form>
        <div class="separator">или</div>
        <button class="button button--secondary demo-link" type="button" data-action="demo">${icon('play')}Посмотреть демо</button>
      </section>
    </div>
  </main>`;
}

export function addPage(id) {
  const selected = activeSubjects();
  const available = selected.filter(subject => rulesFor(subject)?.canRecord);
  const subject = id ? available.find(item => item.id === Number(id))
    : available.find(item => item.id === Number(state.addSubject)) ?? available[0];
  const title = header('Добавить пробник');
  if (!subject) {
    const message = selected.length ? 'Запись по этому предмету недоступна' : 'Сначала выбери предмет';
    return title + empty('book', message, '', button('К предметам', 'subjects', 'arrow'));
  }

  const { limits } = rulesFor(subject);
  const draft = readDraft(subject.id);
  const total = limits.reduce((sum, max) => sum + max, 0);
  const maxScore = scoreMax(subject);
  const tasks = limits.map((max, index) => {
    const number = index + 1;
    const name = `task_number_${number}`;
    return `<label class="task-input">
      <span>№ ${number}</span>
      <span class="score-field">
        <input type="text" inputmode="numeric" name="${name}" data-max="${max}" autocomplete="off"
          value="${escapeHtml(draft[name])}" placeholder="0" aria-label="Задание ${number}, максимум ${max}"
          enterkeyhint="${number < limits.length ? 'next' : 'done'}" aria-describedby="examError">
        <small>/ ${max}</small>
      </span>
    </label>`;
  }).join('');
  return `${backLink('Все пробники', 'history')}${title}
    <form id="examForm" data-subject="${subject.id}" novalidate>
      <section class="panel form-grid">
        <label class="field">Предмет
          <span class="select-wrap"><select id="addSubject">${available.map(item =>
            `<option value="${item.id}" ${item === subject ? 'selected' : ''}>${escapeHtml(item.name)}</option>`
          ).join('')}</select>${icon('down')}</span>
        </label>
        <label class="field">Время решения, мин
          <input name="runtime" inputmode="numeric" type="text" data-max="2147483647" autocomplete="off"
            value="${escapeHtml(draft.runtime)}" placeholder="Необязательно" aria-describedby="examError">
        </label>
      </section>
      ${scaleNotice(subject)}
      <section class="panel">
        <div class="panel-head"><div><h2>Баллы по заданиям</h2><p class="caption">Пустые поля считаются нулями.</p></div>
          <div class="filters score-actions">
            <button type="button" class="text-link" data-action="undo-scores" hidden>Отменить</button>
            <button type="button" class="text-link" data-action="fill-scores">Все на максимум</button>
            <button type="button" class="remove" data-action="clear-scores">Очистить</button>
          </div>
        </div>
        <div class="task-inputs">${tasks}</div>
      </section>
      <div class="panel form-footer">
        <div class="totals" aria-live="polite">
          <div><small>Первичные баллы</small><strong><output id="primaryTotal">0</output> / ${total}</strong></div>
          <div><small>${maxScore === 5 ? 'Оценка' : 'Тестовый балл'}</small><strong><output id="testTotal">—</output> / ${maxScore}</strong></div>
        </div>
        <button class="button button--primary" type="submit" ${state.savingAccount === state.data ? 'disabled' : ''}>${icon('check')}Сохранить пробник</button>
        <p class="form-error" id="examError" role="alert"></p>
      </div>
    </form>`;
}

export function updateScores(form) {
  let total = 0;
  let invalid = null;
  for (const field of form.querySelectorAll('input[data-max]')) {
    const value = Number(field.value);
    const valid = /^\d*$/.test(field.value) && value <= Number(field.dataset.max);
    field.setAttribute('aria-invalid', !valid);
    if (!valid && !invalid) invalid = field;
    if (valid && field.name !== 'runtime') total += value;
  }
  const rules = rulesFor(getSubject(form.dataset.subject));
  form.querySelector('#primaryTotal').value = invalid ? '—' : fmt(total);
  form.querySelector('#testTotal').value = invalid ? '—' : fmt(rules.scale[total]);
  const error = form.querySelector('#examError');
  if (!invalid) {
    error.textContent = '';
    return true;
  }
  error.textContent = invalid.name === 'runtime'
    ? 'Укажи время в минутах целым неотрицательным числом.'
    : `Задание ${invalid.name.split('_').at(-1)} — введи целое число от 0 до ${invalid.dataset.max}.`;
  return false;
}
