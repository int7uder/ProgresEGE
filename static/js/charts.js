import { fmt, formatDate, longDate, getSubject, scoreMax, rulesFor, countExams, state } from './data.js';
import { escapeHtml, empty, icon, textLink } from './ui.js';

const palette = ['blue', 'mint', 'amber', 'lavender', 'rose', 'aqua'];

function line(points) {
  // Horizontal tangents keep each segment within its two recorded scores.
  let path = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const previous = points[i - 1];
    const current = points[i];
    const offset = (current.x - previous.x) * .35;
    path += ` C${previous.x + offset} ${previous.y}, ${current.x - offset} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

export function chart(exams, subject) {
  const max = scoreMax(subject) || 100;
  const records = exams.filter(item => subject || scoreMax(getSubject(item.subject_id)) === 100).reverse();
  if (!records.length) return empty('chart', 'За этот период нет результатов', 'Выбери другой период или добавь пробник.');

  const first = Date.parse(records[0].created_at);
  const last = Date.parse(records.at(-1).created_at);
  const span = last - first;
  const oneDay = formatDate(first, longDate) === formatDate(last, longDate);
  const groups = new Map();
  records.forEach((exam, index) => {
    const id = exam.subject_id;
    if (!groups.has(id)) groups.set(id, []);
    // Distinguish attempts recorded on the same day, including identical timestamps.
    const relative = oneDay ? index / Math.max(1, records.length - 1) : (Date.parse(exam.created_at) - first) / span;
    const x = records.length === 1 ? 50 : 2 + relative * 96;
    groups.get(id).push({ exam, x, y: 100 - 100 * exam.test_score / max });
  });
  const series = Array.from(groups, ([id, points], index) => ({
    name: getSubject(id)?.name ?? 'Предмет',
    tone: palette[index % palette.length],
    points,
  }));
  const axis = max === 5 ? [5, 4, 3, 2, 1, 0] : [100, 75, 50, 25, 0];
  const count = oneDay ? 1 : Math.min(5, Math.max(2, Math.floor(span / 86400000) + 1));
  const dates = Array.from({ length: count }, (_, i) => formatDate(first + span * i / Math.max(count - 1, 1)));
  const legend = series.map(({ name, tone }) =>
    `<span class="tone-${tone}"><i></i>${escapeHtml(name)}</span>`).join('');
  return `<div class="chart">
    <div class="legend">${legend}</div>
    <div class="plot">
      <div class="axis" aria-hidden="true">${axis.map(score => `<span>${score}</span>`).join('')}</div>
      <div class="field-plot" role="group" aria-label="Результаты по датам">
        <div class="grid-lines" aria-hidden="true">${axis.map(() => '<i></i>').join('')}</div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${series.map(({ points, tone }) => `<path class="tone-${tone}" d="${line(points)}"
            stroke="var(--tone)" stroke-width="3" vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round"/>`).join('')}
        </svg>
        ${series.map(({ name, tone, points }) => points.map(({ x, y, exam }) => {
          const label = `${escapeHtml(name)}, ${formatDate(exam.created_at, longDate)}, ${exam.test_score} из ${max}`;
          return `<a class="point tone-${tone}" style="left:${x}%;top:${y}%" aria-label="${label}" href="#/exam/${exam.id}">
            <span class="tooltip ${x < 24 ? 'start' : x > 76 ? 'end' : ''}">${fmt(exam.test_score)} / ${max} · ${formatDate(exam.created_at)}</span>
          </a>`;
        }).join('')).join('')}
      </div>
      <div class="dates" aria-hidden="true">${dates.map(date => `<span>${date}</span>`).join('')}</div>
    </div>
  </div>`;
}

function aggregate(exams, subject) {
  const limits = rulesFor(subject)?.limits ?? [];
  const totals = limits.map((max, index) => ({ number: index + 1, max, count: 0, sum: 0 }));
  for (const exam of exams) {
    for (const task of state.details.get(exam.id)?.tasks ?? []) {
      const row = totals[task.number - 1];
      if (!row || task.score == null) continue;
      row.sum += task.score;
      row.count++;
    }
  }
  return totals.filter(row => row.count && row.max > 0).map(row => ({
    ...row, rate: row.sum / (row.count * row.max),
  }));
}

function taskLine(row, full) {
  const rate = Math.round(row.rate * 100);
  const tone = row.rate >= .8 ? 'mint' : row.rate < .5 ? 'amber' : 'blue';
  return `<div class="task-line tone-${tone}">
    <span>Задание ${row.number}</span>
    ${full ? `<small>${fmt(row.sum / row.count)} из ${row.max}</small>` : ''}
    <div class="track"><i style="width:${rate}%"></i></div><b>${rate}%</b>
  </div>`;
}

function insights(rows) {
  const strongest = rows.filter(row => row.rate >= .8).sort((a, b) => b.rate - a.rate);
  const practice = rows.filter(row => row.rate < .8).sort((a, b) => a.rate - b.rate);
  function group(title, list, iconName, tone, fallback) {
    return `<div class="insight tone-${tone}"><h3>${icon(iconName)}${title}</h3>
      ${list.length ? list.slice(0, 3).map(row => taskLine(row, false)).join('') : `<p>${fallback}</p>`}
    </div>`;
  }
  return group('Что повторить', practice, 'focus', 'amber', 'Во всех заданиях набрано не менее 80% баллов.') +
    group('Сильные стороны', strongest, 'check', 'mint', 'Здесь появятся задания с результатом от 80%.');
}

export function analysis(exams, subject, full) {
  if (!exams.length) return empty('target', 'Пока нет данных для разбора', 'Здесь появятся сильные стороны и задания для повторения.');
  const entries = exams.map(exam => state.details.get(exam.id));
  const missing = entries.filter(entry => !entry || entry.phase === 'loading').length;
  if (missing) return `<div class="skeleton" role="status">Загружаем задания · ${exams.length - missing} из ${exams.length}</div>`;
  const errors = entries.filter(entry => entry.phase === 'error');
  const notice = errors.length ? `<div class="notice" role="alert">
    <p>Не удалось загрузить ${countExams(errors.length)}. ${escapeHtml(errors[0].message)}</p>
    <button class="text-link" data-action="retry-analysis">Повторить</button></div>` : '';
  const rows = aggregate(exams, subject);
  if (!rows.length) return notice || empty('file', 'Баллы по заданиям недоступны');
  const coverage = `<p class="caption">${countExams(exams.length - errors.length)} · Доля баллов от максимума</p>`;
  if (!full) return `${notice}${coverage}${insights(rows)}${textLink('Все задания', `subject/${subject.id}/detail`)}`;

  const filter = state.taskFilter;
  const filtered = rows.filter(row => filter === 'all' || (filter === 'strong' ? row.rate >= .8 : row.rate < .8));
  const choices = [['all', 'Все'], ['practice', 'Повторить'], ['strong', 'Сильные']];
  return `${notice}<div class="analysis-top">${coverage}
    <div class="segmented" role="group" aria-label="Успешность заданий">
      ${choices.map(([value, name]) => `<button data-task-filter="${value}" aria-pressed="${value === filter}">${name}</button>`).join('')}
    </div></div>
    <p class="caption">Сильные задания — от 80% баллов. Остальные стоит повторить.</p>
    ${filtered.length ? `<div class="task-list">
      <div class="task-line task-labels"><span>Задание</span><small>В среднем</small><span>Успешность</span></div>
      ${filtered.map(row => taskLine(row, true)).join('')}</div>` : empty('check', 'В этой группе заданий нет')}`;
}

export function taskBreakdown(exam) {
  const entry = state.details.get(exam.id);
  if (!entry || entry.phase === 'loading') return '<div class="skeleton" role="status">Загружаем баллы…</div>';
  if (entry.phase === 'error') {
    return `<div class="notice" role="alert"><p>${escapeHtml(entry.message)}</p>
      <button class="text-link" data-action="retry-analysis">Повторить</button></div>`;
  }
  if (!entry.tasks.length) return empty('file', 'Баллы по заданиям недоступны');
  const limits = rulesFor(getSubject(exam.subject_id))?.limits;
  return `<div class="task-results">${entry.tasks.map(task => {
    const max = limits?.[task.number - 1];
    const tone = max == null || task.score == null ? 'blue' : task.score === max ? 'mint' : task.score === 0 ? 'rose' : 'amber';
    return `<div class="task-result tone-${tone}"><span>№ ${task.number}</span>
      <strong>${fmt(task.score)}${max ? ` <small>/ ${max}</small>` : ''}</strong></div>`;
  }).join('')}</div>
  ${limits ? `<div class="legend"><span class="tone-mint"><i></i>Максимум</span>
    <span class="tone-amber"><i></i>Часть баллов</span><span class="tone-rose"><i></i>Ноль баллов</span></div>` : ''}`;
}
