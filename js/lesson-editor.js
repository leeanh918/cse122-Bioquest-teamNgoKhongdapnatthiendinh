import './main.js';
import { resource, loadState } from './api.js';
import { debounce, toast, confirmModal, validate, clearErrors, required, minLength, range } from './modules/index.js';

const lessonsApi = resource('lessons');
const coursesApi = resource('courses');
const $ = (id) => document.getElementById(id);
const FIELDS = ['title', 'courseId', 'tag', 'duration', 'summary', 'content'];

let lessons = [];
let currentId = null;
let dirty = false;

// Lưu nháp chỉ cần tiêu đề và khóa học; xuất bản phải đủ thông tin
const draftRules = {
  title: minLength(3, 'Tiêu đề phải có ít nhất 3 ký tự.'),
  courseId: required('Hãy chọn khóa học.'),
};
const publishRules = {
  ...draftRules,
  duration: range(1, 180, 'Thời lượng từ 1 đến 180 phút.'),
  summary: required('Cần có tóm tắt để xuất bản.'),
  content: minLength(20, 'Nội dung cần ít nhất 20 ký tự để xuất bản.'),
};

function element(tag, text, className = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}

function message(text, retry) {
  const box = element('div', text, retry ? 'state error' : 'state');
  if (retry) {
    const button = element('button', 'Thử lại', 'btn btn-secondary');
    button.type = 'button';
    button.onclick = retry;
    box.append(' ', button);
  }
  $('list').replaceChildren(box);
}

const statusText = (status) => (status === 'published' ? 'Đã xuất bản' : 'Bản nháp');
const statusClass = (status) => (status === 'published' ? 'badge' : 'badge badge-draft');

function renderList() {
  const q = $('search').value.trim().toLowerCase();
  const status = $('filter').value;
  const items = lessons.filter((l) =>
    l.title.toLowerCase().includes(q) && (!status || l.status === status));
  if (!items.length) {
    message(lessons.length ? 'Không tìm thấy bài phù hợp.' : 'Chưa có bài học nào.');
    return;
  }
  $('list').replaceChildren(...items.map((l) => {
    const button = element('button', '', 'lesson-item');
    button.type = 'button';
    button.setAttribute('aria-current', String(l.id === currentId));
    button.append(element('strong', l.title), element('span', statusText(l.status), statusClass(l.status)));
    button.onclick = () => open(l);
    return button;
  }));
}

const load = () => loadState(() => lessonsApi.list(), {
  onLoading: () => $('list').replaceChildren(element('div', '', 'skeleton')),
  onData: (data) => { lessons = data; renderList(); },
  onEmpty: () => { lessons = []; renderList(); },
  onError: (err, retry) => message('Không tải được bài học.', retry),
});

async function showDiagram() {
  const box = $('preview');
  box.hidden = !$('diagram').checked;
  if (box.hidden || box.childElementCount) return;
  try {
    const { initCellDiagram } = await import('./modules/cell-diagram.js');
    initCellDiagram(box);
  } catch {
    box.replaceChildren(element('p', 'Chưa có module sơ đồ tế bào trong project.', 'muted'));
  }
}

function fill(lesson) {
  currentId = lesson?.id ?? null;
  $('form').reset();
  if (lesson) {
    FIELDS.forEach((id) => { $(id).value = lesson[id] ?? $(id).value; });
    $('diagram').checked = lesson.diagram === 'cell';
  }
  clearErrors(publishRules);
  $('form-title').textContent = lesson ? 'Sửa bài giảng' : 'Bài mới';
  $('badge').textContent = statusText(lesson?.status);
  $('badge').className = statusClass(lesson?.status);
  $('delete').hidden = !lesson;
  dirty = false;
  showDiagram();
  renderList();
}

// Hỏi lại trước khi bỏ nội dung chưa lưu
async function open(lesson) {
  if (dirty && !(await confirmModal({ title: 'Bỏ thay đổi?', message: 'Nội dung đang sửa chưa được lưu.' }))) return;
  fill(lesson);
}

async function save(status) {
  clearErrors(publishRules);
  if (!validate(status === 'published' ? publishRules : draftRules)) return;
  const data = Object.fromEntries(FIELDS.map((id) => [id, $(id).value.trim()]));
  data.courseId = Number(data.courseId);
  data.duration = Number(data.duration) || 0;
  data.diagram = $('diagram').checked ? 'cell' : '';
  data.status = status;
  const buttons = $('form').querySelectorAll('.editor-actions button');
  buttons.forEach((b) => { b.disabled = true; });
  try {
    let saved;
    if (currentId === null) {
      const order = Math.max(0, ...lessons.filter((l) => l.courseId === data.courseId).map((l) => l.order || 0)) + 1;
      saved = await lessonsApi.create({ ...data, order });
      lessons.push(saved);
    } else {
      saved = await lessonsApi.update(currentId, data);
      lessons = lessons.map((l) => (l.id === saved.id ? saved : l));
    }
    fill(saved);
    toast(status === 'published' ? 'Đã xuất bản bài giảng.' : 'Đã lưu bản nháp.', 'success');
  } catch {
    toast('Không lưu được, vui lòng thử lại.', 'error');
  } finally {
    buttons.forEach((b) => { b.disabled = false; });
  }
}

async function destroy() {
  const ok = await confirmModal({ title: 'Xóa bài giảng?', message: 'Thao tác này không thể hoàn tác.', okText: 'Xóa' });
  if (!ok) return;
  try {
    await lessonsApi.destroy(currentId);
    lessons = lessons.filter((l) => l.id !== currentId);
    fill(null);
    toast('Đã xóa bài giảng.', 'success');
  } catch {
    toast('Không xóa được, vui lòng thử lại.', 'error');
  }
}

async function init() {
  $('form').addEventListener('submit', (e) => { e.preventDefault(); save(e.submitter?.value || 'draft'); });
  $('form').addEventListener('input', (e) => { if (!e.target.closest('#preview')) dirty = true; });
  $('diagram').addEventListener('change', showDiagram);
  $('delete').addEventListener('click', destroy);
  $('new').addEventListener('click', () => open(null));
  $('search').addEventListener('input', debounce(renderList));
  $('filter').addEventListener('change', renderList);
  window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  try {
    const courses = await coursesApi.list();
    $('courseId').replaceChildren(...courses.map((c) => new Option(c.title, c.id)));
  } catch {
    toast('Không tải được danh sách khóa học.', 'error');
  }
  await load();
}

init();
