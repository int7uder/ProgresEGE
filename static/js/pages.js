import {
  state, fmt, longDate, formatDate, formatRuntime, countExams, examsFor, getSubject, activeSubjects,
  scoreMax, summary, rulesFor, periodLabels,
} from './data.js';
import {
  escapeHtml, icon, button, empty, header, panel, metric, addLink, textLink, backLink, subjectIcon,
  periodSelect, subjectSelect, notFound, scaleNotice,
} from './ui.js';
import { chart } from './charts.js';

function score(value, max) {
  return fmt(value) + (value != null && max ? ` <small>/ ${max}</small>` : '');
}

function change(delta) {
  if (delta == null) return '';
  const trend = delta > 0 ? 'gain' : delta < 0 ? 'loss' : 'same';
  return `<span class="change ${trend}" aria-label="Изменение к прошлому пробнику ${delta}">
    ${delta === 0 ? icon('minus') : icon('trend')}${delta > 0 ? '+' : ''}${fmt(delta)}</span>`;
}

function examTable(exams, message) {
  if (!exams.length) return empty('file', 'Нет пробников', message);
  return `<div class="exam-list">
    <div class="exam-labels"><span>Предмет</span><span>Дата записи</span><span>Время</span><span>Результат</span></div>
    ${exams.map(exam => {
      const subject = getSubject(exam.subject_id);
      return `<a class="exam-row" href="#/exam/${exam.id}">
        <span class="exam-name">${subjectIcon(subject)}<strong>${escapeHtml(subject?.name ?? 'Предмет')}</strong></span>
        <span class="exam-date">${formatDate(exam.created_at, longDate)}</span>
        <span class="exam-time">${formatRuntime(exam.runtime)}</span>
        <b>${score(exam.test_score, scoreMax(subject))}</b>${icon('right')}
      </a>`;
    }).join('')}
  </div>`;
}

function subjectSummary(selected) {
  if (!selected.length) return empty('book', 'Выбери предметы', 'Прошлые пробники хранятся в истории.', textLink('К предметам', 'subjects'));
  return `<div class="subject-list">${selected.slice(0, 5).map(subject => {
    const exams = examsFor(subject.id);
    const latest = exams[0]?.test_score;
    const max = scoreMax(subject);
    return `<a class="subject-row" href="#/subject/${subject.id}">
      ${subjectIcon(subject)}
      <span class="summary-label"><strong>${escapeHtml(subject.name)}</strong><small>${countExams(exams.length)}</small></span>
      <span class="summary-score">${score(latest, max)}${change(summary(exams).delta)}</span>
      ${icon('right')}
    </a>`;
  }).join('')}</div>`;
}

function analysisTarget(subject, mode) {
  return `<div id="taskSummary" data-subject="${subject.id}" data-mode="${mode}" aria-live="polite"></div>`;
}

function welcome(selected) {
  const canAdd = selected.some(item => rulesFor(item)?.canRecord);
  const title = canAdd ? 'Добавь первый пробник' : 'Какие предметы ты сдаёшь?';
  const hint = canAdd ? 'Внеси баллы по заданиям, чтобы увидеть первый разбор и начать следить за прогрессом.'
    : 'Выбери предметы, по которым готовишься к ЕГЭ. Позже список можно изменить.';
  return `<section class="welcome"><div><h2>${title}</h2><p>${hint}</p>${addLink()}</div></section>
    ${selected.length ? panel('Мои предметы', subjectSummary(selected), textLink('Все предметы', 'subjects')) : ''}`;
}

export function overview() {
  const { user, exams, subjects } = state.data;
  const selected = activeSubjects();
  const greeting = `Привет, ${escapeHtml(user.name)}!`;
  if (!exams.length) return header(greeting) + welcome(selected);

  const withData = subjects.filter(subject => exams.some(exam => exam.subject_id === subject.id));
  const hundred = exams.filter(exam => scoreMax(getSubject(exam.subject_id)) === 100);
  const comparable = hundred.length ? hundred : exams.filter(exam => scoreMax(getSubject(exam.subject_id)) === 5);
  const grades = !hundred.length && comparable.length > 0;
  const { best, average } = summary(comparable);
  const focus = getSubject(state.chartSubject) ?? (withData.length === 1 || !hundred.length ? withData[0] : null);
  const period = state.periods.overview;
  const filters = `<div class="filters">
    ${withData.length > 1 ? subjectSelect('chartSubject', focus?.id ?? '', withData, 'Шкала до 100') : ''}
    ${periodSelect('overview')}</div>`;
  const latest = getSubject(exams[0].subject_id);
  const review = focus || latest;
  return `${header(greeting, addLink(), 'Обзор подготовки к ЕГЭ')}
    <div class="metrics">
      ${metric(grades ? 'Средняя оценка' : 'Средний балл', fmt(average), grades ? 'По шкале до 5' : 'По шкале до 100', 'chart', 'blue')}
      ${metric(grades ? 'Лучшая оценка' : 'Лучший балл', fmt(best?.test_score), escapeHtml(getSubject(best?.subject_id)?.name ?? ''), 'trophy', 'amber')}
      ${metric('Пробники', fmt(exams.length), 'За всё время', 'file', 'lavender')}
      ${metric('Мои предметы', fmt(selected.length), 'В подготовке', 'book', 'mint')}
    </div>
    <div class="dashboard">
      ${panel(scoreMax(focus) === 5 ? 'Динамика оценок' : 'Динамика баллов', chart(examsFor(focus?.id, period), focus), filters, 'chart-panel')}
      ${panel('Мои предметы', subjectSummary(selected), textLink('Все', 'subjects'), 'subjects-panel')}
      ${panel('Последние пробники', examTable(exams.slice(0, 5)), textLink('Вся история', 'history'))}
      ${review ? panel('Разбор заданий', `<h3 class="subheading">${escapeHtml(review.name)} · до 5 последних работ</h3>${analysisTarget(review, 'overview')}`) : ''}
    </div>`;
}

export function subjectsPage() {
  return header('Предметы', `<label class="search">${icon('search')}<span class="visually-hidden">Поиск по предметам</span>
    <input id="subjectSearch" type="search" placeholder="Поиск по предметам" value="${escapeHtml(state.subjectSearch)}">
  </label>`) + (state.data.usesLegacyRules ? '<p class="notice">Правила экзаменов не получены (HTTP 404). Для истории и профильной математики запись недоступна.</p>' : '') +
    `<div id="subjectCatalog">${subjectCatalog()}</div>`;
}

export function subjectCatalog() {
  const search = state.subjectSearch.trim().toLocaleLowerCase('ru');
  const results = state.data.subjects.filter(subject => subject.name.toLocaleLowerCase('ru').includes(search));
  if (!results.length) return empty('search', 'Предметы не найдены', 'Попробуй изменить запрос.');
  return [true, false].map(active => {
    const subjects = results.filter(subject => subject.active === active);
    if (!subjects.length) return '';
    return `<section class="catalog-group"><h2>${active ? 'Мои предметы' : 'Доступные предметы'}</h2>
      <div class="subject-cards">${subjects.map(subjectCard).join('')}</div></section>`;
  }).join('');
}

function subjectCard(subject) {
  const exams = examsFor(subject.id);
  const latest = exams[0]?.test_score;
  const rules = rulesFor(subject);
  const label = escapeHtml(subject.name);
  const grading = rules?.canRecord ? `Шкала до ${scoreMax(subject)}` : 'Запись недоступна';
  const info = exams.length ? `${countExams(exams.length)} · Последний результат ${fmt(latest)}` : grading;
  const body = `${subjectIcon(subject)}<span class="summary-label"><strong>${label}</strong><small>${info}</small></span>`;
  if (!subject.active) return `<button type="button" class="subject-card" data-activate="${subject.id}" aria-label="Выбрать предмет ${label}">
    ${body}<span class="plus">${icon('plus')}</span></button>`;
  return `<article class="subject-card selected">
    <a class="subject-heading" href="#/subject/${subject.id}">${body}</a>
    <div class="card-actions">${textLink('Статистика', `subject/${subject.id}`)}
      <button class="remove" data-deactivate="${subject.id}" aria-label="Убрать ${label} из моих предметов">Убрать</button>
    </div></article>`;
}

export function statsPage(subject, detail) {
  const options = state.data.subjects.filter(item => item.active || item.id === subject?.id || examsFor(item.id).length);
  if (!subject) return header('Статистика') + empty('book', 'Выбери предмет для статистики', '', button('К предметам', 'subjects', 'arrow'));
  const period = state.periods.subject;
  const exams = examsFor(subject.id, period);
  const max = scoreMax(subject);
  const { best, average, delta } = summary(exams);
  const name = escapeHtml(subject.name);
  const add = rulesFor(subject)?.canRecord ? addLink(subject.id) : '';
  const action = subject.active ? add : `<button class="button button--primary" data-activate="${subject.id}">${icon('plus')} Выбрать предмет</button>`;
  const history = panel('История пробников', examTable(exams, 'По этому предмету за выбранный период записей ещё нет.'), `<span class="caption">${countExams(exams.length)}</span>`);
  const base = `#/subject/${subject.id}`;
  const toolbar = `<div class="toolbar">
    <div class="filters">${subjectIcon(subject)}${subjectSelect('statsSubject', subject.id, options)}${periodSelect('subject')}</div>
    <div class="segmented" role="group" aria-label="Режим статистики">
      <a href="${base}" ${detail ? '' : 'aria-current="page"'}>Кратко</a>
      <a href="${base}/detail" ${detail ? 'aria-current="page"' : ''}>Подробно</a>
    </div></div>`;
  const title = header('Статистика', action);
  const restriction = rulesFor(subject)?.canRecord ? scaleNotice(subject) : `<p class="notice">${name} · Сервер пока не принимает новые пробники. История доступна.</p>`;
  if (!exams.length) return title + toolbar + restriction + empty('chart', 'За этот период нет пробников',
    examsFor(subject.id).length ? 'Выбери другой период.' : 'После первой записи появятся график и разбор заданий.');
  const metrics = `<div class="metrics">
    ${metric('Последний результат', score(exams[0].test_score, max), `${change(delta)} ${formatDate(exams[0].created_at)}`, 'trend', 'blue')}
    ${metric(max === 5 ? 'Средняя оценка' : 'Средний балл', fmt(average), periodLabels[period], 'chart', 'lavender')}
    ${metric(max === 5 ? 'Лучшая оценка' : 'Лучший балл', fmt(best.test_score), formatDate(best.created_at), 'trophy', 'amber')}
    ${metric('Пробники', fmt(exams.length), periodLabels[period], 'file', 'mint')}</div>`;
  const body = detail ? panel('Результаты по заданиям', analysisTarget(subject, 'detail')) :
    `<div class="dashboard">
      ${panel(max === 5 ? 'Динамика оценок' : 'Динамика баллов', chart(exams, subject), '', 'chart-panel')}
      ${panel('Разбор заданий', analysisTarget(subject, 'summary'))}
    </div>`;
  return title + toolbar + restriction + metrics + body + history;
}

export function historyPage() {
  const subjects = state.data.subjects.filter(subject => examsFor(subject.id).length);
  const exams = examsFor(state.historySubject, state.periods.history);
  const filters = `<div class="filters">
    ${subjectSelect('historySubject', state.historySubject, subjects, 'Все предметы')}${periodSelect('history')}
  </div>`;
  return header('Пробники', addLink()) + panel(`История · ${countExams(exams.length)}`,
    examTable(exams, 'Добавь результат или измени фильтры.'), filters);
}

export function examPage(exam) {
  if (!exam) return notFound('Пробник не найден', 'history');
  const subject = getSubject(exam.subject_id);
  const limits = rulesFor(subject)?.limits;
  const max = scoreMax(subject);
  const name = escapeHtml(subject?.name ?? 'Пробник');
  const primaryMax = limits?.reduce((sum, limit) => sum + limit, 0);
  const remove = `<button class="button button--danger" data-action="confirm-delete">${icon('trash')}Удалить</button>`;
  return `${backLink('Все пробники', 'history')}
    ${header(name, remove, formatDate(exam.created_at, longDate))}
    <div class="metrics three">
      ${metric(max === 5 ? 'Оценка' : 'Тестовый балл', score(exam.test_score, max), 'Итог пробника', 'trophy', 'mint')}
      ${metric('Первичный балл', score(exam.primary_score, primaryMax), 'Сумма по заданиям', 'file', 'blue')}
      ${metric('Время решения', formatRuntime(exam.runtime), exam.runtime ? '' : 'Не указано', 'clock', 'lavender')}
    </div>
    ${scaleNotice(subject)}
    ${panel('Баллы по заданиям', '<div id="examTasks" aria-live="polite"></div>',
      subject ? textLink('Статистика', `subject/${subject.id}`) : '')}
    <dialog id="deleteDialog" data-exam="${exam.id}" aria-labelledby="deleteTitle">
      <form method="dialog">
        <h2 id="deleteTitle">Удалить пробник?</h2>
        <p>${name} · ${formatDate(exam.created_at, longDate)}. Вернуть результат и баллы по заданиям будет нельзя.</p>
        <p id="deleteError" class="form-error" role="alert"></p>
        <div class="dialog-actions">
          <button class="button button--secondary" value="cancel" autofocus>Отмена</button>
          <button class="button button--danger-solid" type="button" data-action="delete">Удалить пробник</button>
        </div>
      </form>
    </dialog>`;
}
