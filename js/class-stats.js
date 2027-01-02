import './main.js';
import { submissionsApi, exercisesApi, studentsApi, resource } from './api.js';

const examsApi = resource('exams');
const $ = (id) => document.getElementById(id);
const WEAK_BELOW = 5;
const BANDS = [
  { label: 'Yếu (dưới 5)', min: 0 },
  { label: 'Trung bình (5 đến dưới 6.5)', min: 5 },
  { label: 'Khá (6.5 đến dưới 8)', min: 6.5 },
  { label: 'Giỏi (từ 8)', min: 8 },
];
const LEVELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };

function element(tag, text, className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}

function bar(label, value, ratio) {
  const row = element('div', '', 'bar-row');
  const head = element('div', '', 'bar-label');
  head.append(element('span', label), element('strong', value));
  const track = element('div', '', 'bar-track');
  track.setAttribute('aria-hidden', 'true');
  const fill = element('div', '', 'bar-fill');
  fill.style.width = `${Math.round(ratio * 100)}%`;
  track.append(fill);
  row.append(head, track);
  return row;
}

const empty = (text) => element('p', text, 'muted');

function card(label, value) {
  const box = element('div', '', 'card');
  box.append(element('span', value, 'stat-value'), element('span', label, 'muted'));
  return box;
}

const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;

function questionRates(subs, exercises, exams) {
  const rates = new Map();
  const add = (text, right) => {
    const r = rates.get(text) || { right: 0, total: 0 };
    rates.set(text, { right: r.right + (right ? 1 : 0), total: r.total + 1 });
  };
  subs.forEach((s) => {
    if (s.examId) {
      const exam = exams.find((x) => String(x.id) === String(s.examId));
      if (!exam || !s.answers) return;
      exam.questions.forEach((q, i) => { if (q.options) add(q.text, s.answers[i] === q.answer); });
    } else {
      const ex = exercises.find((x) => String(x.id) === String(s.exerciseId));
      if (ex?.type === 'choice' && typeof s.score === 'number') add(ex.question, s.score >= WEAK_BELOW);
    }
  });
  return [...rates].map(([text, r]) => ({ text, ...r, ratio: r.right / r.total }))
    .sort((a, b) => a.ratio - b.ratio);
}

function render({ subs, exercises, exams, students }) {
  const graded = subs.filter((s) => s.status === 'graded' && typeof s.score === 'number');
  const scores = graded.map((s) => s.score);

  $('summary').replaceChildren(
    card('Bài đã nộp', String(subs.length)),
    card('Bài chờ chấm', String(subs.filter((s) => s.status === 'pending').length)),
    card('Điểm trung bình', scores.length ? average(scores).toFixed(1) : '—'),
  );

  const counts = BANDS.map((b, i) => scores.filter((v) => v >= b.min && v < (BANDS[i + 1]?.min ?? Infinity)).length);
  $('scores').replaceChildren(...(scores.length
    ? BANDS.map((b, i) => bar(b.label, `${counts[i]} bài`, counts[i] / scores.length))
    : [empty('Chưa có bài nào được chấm.')]));

  const levelKeys = [...Object.keys(LEVELS), ''];
  $('levels').replaceChildren(...(exercises.length
    ? levelKeys.map((key) => {
      const count = exercises.filter((x) => (LEVELS[x.difficulty] ? x.difficulty : '') === key).length;
      return bar(LEVELS[key] || 'Chưa đặt', `${count} câu`, count / exercises.length);
    })
    : [empty('Chưa có câu hỏi nào.')]));

  const rates = questionRates(subs, exercises, exams);
  $('questions').replaceChildren(...(rates.length
    ? rates.map((q) => bar(q.text, `${Math.round(q.ratio * 100)}% (${q.right}/${q.total})`, q.ratio))
    : [empty('Chưa có dữ liệu làm trắc nghiệm.')]));

  const byStudent = new Map();
  graded.forEach((s) => byStudent.set(String(s.studentId), [...(byStudent.get(String(s.studentId)) || []), s.score]));
  const weak = [...byStudent].filter(([, list]) => average(list) < WEAK_BELOW);
  if (!weak.length) {
    $('weak').replaceChildren(empty('Chưa có sinh viên nào cần cảnh báo.'));
    return;
  }
  const ul = document.createElement('ul');
  weak.forEach(([id, list]) => {
    const name = students.find((s) => String(s.id) === id)?.name || `Học sinh ${id}`;
    ul.append(element('li', `⚠ ${name}: trung bình ${average(list).toFixed(1)} điểm (${list.length} bài)`));
  });
  $('weak').replaceChildren(ul);
}

async function load() {
  $('content').hidden = true;
  $('status').replaceChildren(element('div', '', 'skeleton'));
  try {
    const [subs, exercises, exams, students] = await Promise.all([
      submissionsApi.list(), exercisesApi.list(), examsApi.list(), studentsApi.list(),
    ]);
    render({ subs, exercises, exams, students });
    $('status').replaceChildren();
    $('content').hidden = false;
  } catch {
    const box = element('div', 'Không tải được dữ liệu thống kê. ', 'state error');
    const retry = element('button', 'Thử lại', 'btn btn-secondary');
    retry.type = 'button';
    retry.onclick = load;
    box.append(retry);
    $('status').replaceChildren(box);
  }
}

load();
