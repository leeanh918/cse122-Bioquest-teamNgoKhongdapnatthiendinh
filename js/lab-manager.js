import './main.js';
import { resource, loadState } from './api.js';
import { debounce, toast, confirmModal, validate, setError, clearErrors, required, minLength, range } from './modules/index.js';

// Hợp đồng C-07: giữ đúng cấu trúc js/virtual-lab.js đang đọc: { title, type, steps: [{ name, note }] }
const labsApi = resource('virtualLabs');
const coursesApi = resource('courses');
const $ = (id) => document.getElementById(id);
const rules = {
  title: minLength(3, 'Tên phải có ít nhất 3 ký tự.'),
  courseId: required('Hãy chọn khóa học.'),
  chapter: range(1, 30, 'Chương từ 1 đến 30.'),
};

let labs = [];
let courses = [];
let currentId = null;
let steps = [];
let preview = 0;
let dirty = false;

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

function message(text, retry) {
  const box = element('div', text, retry ? 'state error' : 'state');
  if (retry) box.append(' ', button('Thử lại', retry));
  $('list').replaceChildren(box);
}

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  const items = labs.filter((l) => l.title.toLowerCase().includes(q));
  if (!items.length) {
    message(labs.length ? 'Không tìm thấy thí nghiệm phù hợp.' : 'Chưa có thí nghiệm nào.');
    return;
  }
  $('list').replaceChildren(...items.map((l) => {
    const item = button('', () => open(l), 'lab-item');
    item.setAttribute('aria-current', String(l.id === currentId));
    const course = courses.find((c) => c.id === l.courseId);
    const place = course ? `${course.title} · Chương ${l.chapter}` : 'Chưa gán chương';
    item.append(element('strong', l.title), element('span', `${place} · ${l.steps.length} bước`, 'muted'));
    return item;
  }));
}

const load = () => loadState(() => labsApi.list(), {
  onLoading: () => $('list').replaceChildren(element('div', '', 'skeleton')),
  onData: (data) => { labs = data; renderList(); },
  onEmpty: () => { labs = []; renderList(); },
  onError: (err, retry) => message('Không tải được thí nghiệm.', retry),
});

function renderPreview() {
  preview = Math.min(preview, Math.max(steps.length - 1, 0));
  const step = steps[preview];
  $('count').textContent = step ? `Bước ${preview + 1}/${steps.length}` : 'Chưa có bước nào.';
  $('step-name').textContent = step?.name || '';
  $('step-note').textContent = step?.note || '';
  $('prev').disabled = preview === 0;
  $('next').disabled = preview >= steps.length - 1;
}

function changeSteps(action) {
  action();
  dirty = true;
  renderSteps();
}

function stepField(step, key, index, label, tag) {
  const wrap = element('div', '', 'field');
  const input = document.createElement(tag);
  input.id = `step-${key}-${index}`;
  input.value = step[key];
  input.oninput = () => { step[key] = input.value; preview = index; renderPreview(); };
  const name = element('label', `${label} (bước ${index + 1})`);
  name.htmlFor = input.id;
  wrap.append(name, input);
  return wrap;
}

function renderSteps() {
  $('steps').replaceChildren(...steps.map((step, i) => {
    const li = document.createElement('li');
    const actions = element('div', '', 'step-buttons');
    const swap = (j) => changeSteps(() => { [steps[i], steps[j]] = [steps[j], steps[i]]; });
    const up = button('Lên', () => swap(i - 1));
    const down = button('Xuống', () => swap(i + 1));
    up.disabled = i === 0;
    down.disabled = i === steps.length - 1;
    actions.append(up, down, button('Bỏ bước', () => changeSteps(() => steps.splice(i, 1))));
    li.append(stepField(step, 'name', i, 'Tên bước', 'input'), stepField(step, 'note', i, 'Mô tả', 'textarea'), actions);
    return li;
  }));
  renderPreview();
}

function fill(lab) {
  currentId = lab?.id ?? null;
  $('form').reset();
  if (lab) {
    $('title').value = lab.title;
    $('type').value = lab.type;
    $('courseId').value = lab.courseId ?? '';
    $('chapter').value = lab.chapter ?? '';
  }
  steps = lab ? lab.steps.map((s) => ({ ...s })) : [{ name: '', note: '' }];
  preview = 0;
  clearErrors(rules);
  $('steps-error').textContent = '';
  $('form-title').textContent = lab ? 'Sửa thí nghiệm' : 'Thí nghiệm mới';
  $('delete').hidden = !lab;
  dirty = false;
  renderSteps();
  renderList();
}

async function open(lab) {
  if (dirty && !(await confirmModal({ title: 'Bỏ thay đổi?', message: 'Nội dung đang sửa chưa được lưu.' }))) return;
  fill(lab);
}

async function save(event) {
  event.preventDefault();
  clearErrors(rules);
  $('steps-error').textContent = '';
  const values = validate(rules);
  const complete = steps.length > 0 && steps.every((s) => s.name.trim() && s.note.trim());
  if (!complete) $('steps-error').textContent = 'Cần ít nhất 1 bước, mỗi bước đủ tên và mô tả.';
  if (!values || !complete) return;
  const data = {
    title: values.title.trim(),
    type: $('type').value,
    courseId: Number(values.courseId),
    chapter: Number(values.chapter),
    steps: steps.map((s) => ({ name: s.name.trim(), note: s.note.trim() })),
  };
  const submit = $('form').querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const saved = currentId === null ? await labsApi.create(data) : await labsApi.update(currentId, data);
    labs = currentId === null ? [...labs, saved] : labs.map((l) => (l.id === saved.id ? saved : l));
    fill(saved);
    toast('Đã lưu thí nghiệm.', 'success');
  } catch {
    toast('Không lưu được, vui lòng thử lại.', 'error');
  } finally {
    submit.disabled = false;
  }
}

async function destroy() {
  const ok = await confirmModal({ title: 'Xóa thí nghiệm?', message: 'Thao tác này không thể hoàn tác.', okText: 'Xóa' });
  if (!ok) return;
  try {
    await labsApi.destroy(currentId);
    labs = labs.filter((l) => l.id !== currentId);
    fill(null);
    toast('Đã xóa thí nghiệm.', 'success');
  } catch {
    toast('Không xóa được, vui lòng thử lại.', 'error');
  }
}

async function init() {
  $('form').addEventListener('submit', save);
  $('form').addEventListener('input', () => { dirty = true; });
  $('add-step').addEventListener('click', () => changeSteps(() => steps.push({ name: '', note: '' })));
  $('prev').addEventListener('click', () => { preview -= 1; renderPreview(); });
  $('next').addEventListener('click', () => { preview += 1; renderPreview(); });
  $('delete').addEventListener('click', destroy);
  $('new').addEventListener('click', () => open(null));
  $('search').addEventListener('input', debounce(renderList));
  window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  try {
    courses = await coursesApi.list();
    $('courseId').replaceChildren(new Option('-- Chọn khóa học --', ''), ...courses.map((c) => new Option(c.title, c.id)));
  } catch {
    toast('Không tải được danh sách khóa học.', 'error');
  }
  fill(null);
  await load();
}

init();
