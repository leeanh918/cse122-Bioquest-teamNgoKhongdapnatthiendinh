import './main.js';
import { exercisesApi, resource, loadState } from './api.js';
import { debounce, toast, confirmModal, validate, clearErrors, minLength, range } from './modules/index.js';

// Hợp đồng C-07: giữ đúng cấu trúc practice.js và exam-taking.js đang đọc
const examsApi = resource('exams');
const coursesApi = resource('courses');
const $ = (id) => document.getElementById(id);
const TYPES = { choice: 'Trắc nghiệm', essay: 'Tự luận' };
const LEVELS = { easy: 'Dễ', medium: 'Trung bình', hard: 'Khó' };
const rules = {
  title: minLength(3, 'Tiêu đề phải có ít nhất 3 ký tự.'),
  question: minLength(5, 'Câu hỏi phải có ít nhất 5 ký tự.'),
};
const examRules = {
  'exam-title': minLength(3, 'Tên đề phải có ít nhất 3 ký tự.'),
  minutes: range(1, 180, 'Thời gian từ 1 đến 180 phút.'),
};

let items = [];
let exams = [];
let currentId = null;
let options = [];
let correct = -1;
let dirty = false;
const picked = new Set();
const topics = new Map();

function element(tag, text, className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}

function button(text, onClick, className = 'btn btn-secondary') {
  const el = element('button', text, className);
  el.type = 'button';
  el.onclick = onClick;
  return el;
}

function message(box, text, retry) {
  const el = element('div', text, retry ? 'state error' : 'state');
  if (retry) el.append(' ', button('Thử lại', retry));
  $(box).replaceChildren(el);
}

const describe = (x) => [TYPES[x.type], LEVELS[x.difficulty] || 'Chưa đặt độ khó', topics.get(x.topic)]
  .filter(Boolean).join(' · ');

// Xáo trộn Fisher-Yates, không sửa mảng gốc
function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// Quy tắc: lọc theo chủ đề và độ khó, rồi lấy ngẫu nhiên đủ số câu
function generate() {
  const topic = $('gen-topic').value;
  const level = $('gen-level').value;
  const count = Number($('gen-count').value);
  if (!Number.isInteger(count) || count < 1 || count > 50) {
    $('gen-message').textContent = 'Số câu phải từ 1 đến 50.';
    return;
  }
  const pool = items.filter((x) => (!topic || x.topic === topic) && (!level || x.difficulty === level));
  picked.clear();
  shuffle(pool).slice(0, count).forEach((x) => picked.add(x.id));
  renderPicker();
  if (!pool.length) $('gen-message').textContent = 'Không có câu hỏi phù hợp. Hãy đặt chủ đề và độ khó cho câu hỏi.';
  else if (pool.length < count) $('gen-message').textContent = `Chỉ có ${pool.length} câu phù hợp, đã chọn tất cả.`;
  else $('gen-message').textContent = `Đã chọn ${count} câu. Kiểm tra lại rồi bấm Tạo đề.`;
}

async function loadTopics() {
  try {
    const courses = await coursesApi.list();
    courses.forEach((c) => {
      if (c.topic) topics.set(c.topic, topics.has(c.topic) ? `${topics.get(c.topic)}, ${c.title}` : c.title);
    });
    topics.forEach((name, key) => {
      $('topic').add(new Option(name, key));
      $('gen-topic').add(new Option(name, key));
    });
    $('topic').value = items.find((x) => x.id === currentId)?.topic || '';
    renderAll();
  } catch {
    toast('Không tải được danh sách chủ đề.', 'error');
  }
}

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  const type = $('filter-type').value;
  const level = $('filter-level').value;
  const found = items.filter((x) => x.title.toLowerCase().includes(q)
    && (!type || x.type === type) && (!level || x.difficulty === level));
  if (!found.length) {
    message('list', items.length ? 'Không tìm thấy câu hỏi phù hợp.' : 'Chưa có câu hỏi nào.');
    return;
  }
  $('list').replaceChildren(...found.map((x) => {
    const row = button('', () => open(x), 'bank-item');
    row.setAttribute('aria-current', String(x.id === currentId));
    row.append(element('strong', x.title), element('span', describe(x), 'muted'));
    return row;
  }));
}

function renderPicker() {
  if (!items.length) {
    message('picker', 'Chưa có câu hỏi để chọn.');
    return;
  }
  $('picker').replaceChildren(...items.map((x) => {
    const label = element('label', '', 'pick');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = picked.has(x.id);
    box.onchange = () => { if (box.checked) picked.add(x.id); else picked.delete(x.id); };
    label.append(box, element('span', `${x.title} (${describe(x)})`));
    return label;
  }));
}

function renderAll() {
  renderList();
  renderPicker();
}

function renderOptions() {
  $('options').replaceChildren(...options.map((text, i) => {
    const row = element('div', '', 'option-row');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'correct';
    radio.checked = i === correct;
    radio.setAttribute('aria-label', `Đáp án đúng là lựa chọn ${i + 1}`);
    radio.onchange = () => { correct = i; };
    const input = document.createElement('input');
    input.type = 'text';
    input.value = text;
    input.setAttribute('aria-label', `Lựa chọn ${i + 1}`);
    input.oninput = () => { options[i] = input.value; };
    const drop = button('Bỏ', () => {
      options.splice(i, 1);
      if (correct === i) correct = -1;
      else if (correct > i) correct -= 1;
      dirty = true;
      renderOptions();
    });
    drop.disabled = options.length <= 2;
    row.append(radio, input, drop);
    return row;
  }));
}

const toggleType = () => { $('options-box').hidden = $('type').value !== 'choice'; };

function fill(item) {
  currentId = item?.id ?? null;
  $('form').reset();
  $('difficulty').value = item?.difficulty || 'medium';
  if (item) {
    $('title').value = item.title;
    $('type').value = item.type;
    $('question').value = item.question;
    $('topic').value = item.topic || '';
    $('steps').value = (item.steps || []).join('\n');
  }
  options = item?.options ? [...item.options] : ['', ''];
  correct = item?.options ? item.options.indexOf(item.answer) : -1;
  clearErrors(rules);
  $('options-error').textContent = '';
  $('steps-error').textContent = '';
  $('form-title').textContent = item ? 'Sửa câu hỏi' : 'Câu hỏi mới';
  $('delete').hidden = !item;
  dirty = false;
  toggleType();
  renderOptions();
  renderList();
}

async function open(item) {
  if (dirty && !(await confirmModal({ title: 'Bỏ thay đổi?', message: 'Nội dung đang sửa chưa được lưu.' }))) return;
  fill(item);
}

async function save(event) {
  event.preventDefault();
  clearErrors(rules);
  $('options-error').textContent = '';
  $('steps-error').textContent = '';
  const values = validate(rules);
  const type = $('type').value;
  const list = options.map((o) => o.trim());
  const steps = $('steps').value.split('\n').map((s) => s.trim()).filter(Boolean);
  let valid = Boolean(values);
  if (type === 'choice' && (list.some((o) => !o) || new Set(list).size !== list.length || correct < 0)) {
    $('options-error').textContent = 'Điền đủ các lựa chọn, không trùng nhau, và đánh dấu đáp án đúng.';
    valid = false;
  }
  if (!steps.length) {
    $('steps-error').textContent = 'Nhập ít nhất 1 bước lời giải.';
    valid = false;
  }
  if (!valid) return;
  const data = {
    type,
    difficulty: $('difficulty').value,
    topic: $('topic').value,
    title: values.title.trim(),
    question: values.question.trim(),
    steps,
    ...(type === 'choice' ? { options: list, answer: list[correct] } : {}),
  };
  const submit = $('form').querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    // replace (PUT) để câu đổi sang tự luận không còn giữ options/answer cũ
    const saved = currentId === null ? await exercisesApi.create(data) : await exercisesApi.replace(currentId, data);
    items = currentId === null ? [...items, saved] : items.map((x) => (x.id === saved.id ? saved : x));
    fill(saved);
    renderPicker();
    toast('Đã lưu câu hỏi.', 'success');
  } catch {
    toast('Không lưu được, vui lòng thử lại.', 'error');
  } finally {
    submit.disabled = false;
  }
}

async function destroy() {
  const ok = await confirmModal({ title: 'Xóa câu hỏi?', message: 'Đề đã tạo vẫn giữ nguyên bản sao câu hỏi này.', okText: 'Xóa' });
  if (!ok) return;
  try {
    await exercisesApi.destroy(currentId);
    items = items.filter((x) => x.id !== currentId);
    picked.delete(currentId);
    fill(null);
    renderPicker();
    toast('Đã xóa câu hỏi.', 'success');
  } catch {
    toast('Không xóa được, vui lòng thử lại.', 'error');
  }
}

function renderExams() {
  if (!exams.length) {
    message('exams', 'Chưa có đề nào.');
    return;
  }
  $('exams').replaceChildren(...exams.map((exam) => {
    const row = element('div', '', 'exam-row');
    const info = element('div', '');
    info.append(element('strong', exam.title), element('div', `${exam.questions.length} câu · ${exam.minutes} phút`, 'muted'));
    row.append(info, button('Xóa đề', () => removeExam(exam), 'btn btn-danger'));
    return row;
  }));
}

async function removeExam(exam) {
  const ok = await confirmModal({ title: 'Xóa đề?', message: exam.title, okText: 'Xóa' });
  if (!ok) return;
  try {
    await examsApi.destroy(exam.id);
    exams = exams.filter((e) => e.id !== exam.id);
    renderExams();
    toast('Đã xóa đề.', 'success');
  } catch {
    toast('Không xóa được, vui lòng thử lại.', 'error');
  }
}

async function createExam(event) {
  event.preventDefault();
  clearErrors(examRules);
  const values = validate(examRules);
  const chosen = items.filter((x) => picked.has(x.id));
  $('picker-error').textContent = chosen.length ? '' : 'Chọn ít nhất 1 câu hỏi.';
  if (!values || !chosen.length) return;
  const submit = $('exam-form').querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const saved = await examsApi.create({
      title: values['exam-title'].trim(),
      minutes: Number(values.minutes),
      questions: chosen.map((x) => (x.type === 'choice'
        ? { text: x.question, options: shuffle(x.options), answer: x.answer }
        : { text: x.question })),
    });
    exams = [...exams, saved];
    picked.clear();
    $('exam-form').reset();
    renderPicker();
    renderExams();
    toast('Đã tạo đề.', 'success');
  } catch {
    toast('Không tạo được đề, vui lòng thử lại.', 'error');
  } finally {
    submit.disabled = false;
  }
}

const skeleton = (box) => () => $(box).replaceChildren(element('div', '', 'skeleton'));

const loadItems = () => loadState(() => exercisesApi.list(), {
  onLoading: skeleton('list'),
  onData: (data) => { items = data; renderAll(); },
  onEmpty: () => { items = []; renderAll(); },
  onError: (err, retry) => message('list', 'Không tải được câu hỏi.', retry),
});

const loadExams = () => loadState(() => examsApi.list(), {
  onLoading: skeleton('exams'),
  onData: (data) => { exams = data; renderExams(); },
  onEmpty: () => { exams = []; renderExams(); },
  onError: (err, retry) => message('exams', 'Không tải được đề.', retry),
});

$('form').addEventListener('submit', save);
$('form').addEventListener('input', () => { dirty = true; });
$('exam-form').addEventListener('submit', createExam);
$('type').addEventListener('change', toggleType);
$('add-option').addEventListener('click', () => {
  if (options.length >= 6) { toast('Tối đa 6 lựa chọn.'); return; }
  options.push('');
  dirty = true;
  renderOptions();
});
$('delete').addEventListener('click', destroy);
$('new').addEventListener('click', () => open(null));
$('search').addEventListener('input', debounce(renderList));
$('filter-type').addEventListener('change', renderList);
$('filter-level').addEventListener('change', renderList);
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
$('generate').addEventListener('click', generate);
fill(null);
loadTopics();
loadItems();
loadExams();
