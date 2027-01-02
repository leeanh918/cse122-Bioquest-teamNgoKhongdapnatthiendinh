import './main.js';
import { submissionsApi, exercisesApi, studentsApi, resource } from './api.js';
import { toast, confirmModal, validate, clearErrors, minLength, range } from './modules/index.js';

const examsApi = resource('exams');
const $ = (id) => document.getElementById(id);
const WEAK_BELOW = 5;
const rules = {
  score: range(0, 10, 'Nhập điểm từ 0 đến 10.'),
  feedback: minLength(5, 'Nhận xét ít nhất 5 ký tự.'),
};

let subs = [];
let exercises = [];
let exams = [];
let students = [];
let currentId = null;
let dirty = false;

function element(tag, text, className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}

const studentName = (id) => students.find((s) => String(s.id) === String(id))?.name || `Học sinh ${id}`;
const sourceOf = (s) => (s.examId
  ? exams.find((x) => String(x.id) === String(s.examId))
  : exercises.find((x) => String(x.id) === String(s.exerciseId)));
const titleOf = (s) => sourceOf(s)?.title || 'Bài đã bị xóa';

function renderList() {
  const status = $('filter').value;
  const list = subs.filter((s) => !status || s.status === status);
  if (!list.length) {
    $('list').replaceChildren(element('div', 'Không có bài nào.', 'state'));
    return;
  }
  $('list').replaceChildren(...list.map((s) => {
    const item = element('button', '', 'grade-item');
    item.type = 'button';
    item.setAttribute('aria-current', String(s.id === currentId));
    const state = s.status === 'graded' ? `Đã chấm: ${s.score ?? '—'} điểm` : 'Chờ chấm';
    item.append(element('strong', titleOf(s)), element('span', `${studentName(s.studentId)} · ${state}`, 'muted'));
    item.onclick = () => open(s);
    return item;
  }));
}

function renderWeak() {
  const totals = new Map();
  subs.filter((s) => s.status === 'graded' && typeof s.score === 'number').forEach((s) => {
    const t = totals.get(s.studentId) || { sum: 0, count: 0 };
    totals.set(s.studentId, { sum: t.sum + s.score, count: t.count + 1 });
  });
  const weak = [...totals].map(([id, t]) => ({ id, average: t.sum / t.count, count: t.count }))
    .filter((w) => w.average < WEAK_BELOW);
  if (!weak.length) {
    $('weak').replaceChildren(element('p', 'Chưa có sinh viên nào cần cảnh báo.'));
    return;
  }
  const ul = document.createElement('ul');
  weak.forEach((w) => {
    ul.append(element('li', `⚠ ${studentName(w.id)}: trung bình ${w.average.toFixed(1)} điểm (${w.count} bài)`));
  });
  $('weak').replaceChildren(ul);
}

function block(label, text) {
  const box = document.createElement('div');
  box.append(element('strong', label), element('div', text, 'answer'));
  return box;
}

function renderWork(s) {
  const source = sourceOf(s);
  const parts = [element('p', `${studentName(s.studentId)}${s.createdAt ? ' · nộp ' + s.createdAt.slice(0, 10) : ''}`, 'muted')];
  if (s.examId) {
    if (s.choices) parts.push(element('p', `Trắc nghiệm đúng ${s.correct}/${s.choices} câu.`));
    (source?.questions || []).forEach((q, i) => {
      const given = s.answers?.[i] || 'Không có nội dung trả lời.';
      const mark = q.options && s.answers ? (s.answers[i] === q.answer ? ' (đúng)' : ` (sai, đáp án: ${q.answer})`) : '';
      parts.push(block(`Câu ${i + 1}: ${q.text}`, given + mark));
    });
  } else {
    parts.push(block('Câu hỏi', source?.question || 'Không tìm thấy câu hỏi.'));
    parts.push(block('Bài làm', s.answer || 'Bài nộp không có nội dung trả lời.'));
    if (source?.steps?.length) parts.push(block('Lời giải tham khảo', source.steps.map((t, i) => `${i + 1}. ${t}`).join('\n')));
  }
  $('work').replaceChildren(...parts);
}

async function open(s) {
  if (dirty && !(await confirmModal({ title: 'Bỏ thay đổi?', message: 'Điểm và nhận xét chưa được lưu.' }))) return;
  currentId = s.id;
  clearErrors(rules);
  $('detail-title').textContent = titleOf(s);
  renderWork(s);
  $('score').value = s.score ?? '';
  $('feedback').value = s.feedback || '';
  $('form').hidden = false;
  dirty = false;
  renderList();
}

async function save(event) {
  event.preventDefault();
  clearErrors(rules);
  const values = validate(rules);
  if (!values) return;
  const submit = $('form').querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const saved = await submissionsApi.update(currentId, {
      score: Number(values.score),
      feedback: values.feedback.trim(),
      status: 'graded',
      gradedAt: new Date().toISOString(),
    });
    subs = subs.map((s) => (s.id === saved.id ? saved : s));
    dirty = false;
    renderList();
    renderWeak();
    toast('Đã lưu điểm và nhận xét.', 'success');
  } catch {
    toast('Không lưu được, vui lòng thử lại.', 'error');
  } finally {
    submit.disabled = false;
  }
}

async function load() {
  $('list').replaceChildren(element('div', '', 'skeleton'));
  try {
    [subs, exercises, exams, students] = await Promise.all([
      submissionsApi.list(), exercisesApi.list(), examsApi.list(), studentsApi.list(),
    ]);
    renderList();
    renderWeak();
  } catch {
    const box = element('div', 'Không tải được bài nộp. ', 'state error');
    const retry = element('button', 'Thử lại', 'btn btn-secondary');
    retry.type = 'button';
    retry.onclick = load;
    box.append(retry);
    $('list').replaceChildren(box);
  }
}

$('form').addEventListener('submit', save);
$('form').addEventListener('input', () => { dirty = true; });
$('filter').addEventListener('change', renderList);
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
load();
