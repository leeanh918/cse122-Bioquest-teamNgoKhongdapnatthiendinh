import './main.js';
import { get, post } from './api.js';
import { esc, debounce, toast } from './ui.js';

const TOPICS = { 'te-bao': 'Tế bào', 'di-truyen': 'Di truyền', 'co-the': 'Cơ thể', 'sinh-thai': 'Sinh thái' };

const listEl = document.getElementById('course-list');
const countEl = document.getElementById('result-count');

const state = { q: '', semester: '', topic: '', status: '' };
let courses = [];
let lessonCounts = {};

/* ---------- 1. Tải dữ liệu ---------- */
async function load() {
  listEl.innerHTML = '<div class="grid grid-3"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div>';
  try {
    const [cs, lessons] = await Promise.all([get('/courses'), get('/lessons?status=published')]);
    courses = cs;
    // Đếm số bài giảng đã xuất bản của từng khóa
    lessonCounts = lessons.reduce((acc, l) => {
      acc[l.courseId] = (acc[l.courseId] || 0) + 1;
      return acc;
    }, {});
    render();
  } catch (err) {
    countEl.textContent = '';
    listEl.innerHTML = '<div class="state error">Không tải được khóa học. <button class="btn btn-secondary" type="button" data-retry>Thử lại</button></div>';
  }
}

/* ---------- 2. Lọc và hiển thị ---------- */
function filtered() {
  const q = state.q.trim().toLowerCase();
  return courses.filter((c) =>
    (!q || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) &&
    (!state.semester || c.semester === state.semester) &&
    (!state.topic || c.topic === state.topic) &&
    (!state.status || c.status === state.status));
}

function courseCard(c) {
  const archived = c.status === 'archived';
  return `
    <article class="card course-card">
      <div class="course-top">
        <span class="badge">${esc(c.semester)}</span>
        <span class="badge ${archived ? 'badge-archived' : ''}">${archived ? 'Đã lưu trữ' : 'Đang mở'}</span>
      </div>
      <h3>${esc(c.title)}</h3>
      <p class="muted">${esc(c.description)}</p>
      <p class="muted">${esc(TOPICS[c.topic] || c.topic)} · ${lessonCounts[c.id] || 0} bài giảng</p>
      <div class="course-actions">
        <button class="btn btn-secondary" type="button" data-syllabus="${esc(c.id)}">Xem syllabus</button>
        <button class="btn btn-primary" type="button" data-register ${archived ? 'disabled' : ''}>Đăng ký</button>
      </div>
    </article>`;
}

function render() {
  const items = filtered();
  countEl.textContent = `${items.length} khóa học`;
  if (!items.length) {
    listEl.innerHTML = '<div class="state">Không tìm thấy khóa học phù hợp. <button class="btn btn-secondary" type="button" data-clear>Xóa bộ lọc</button></div>';
    return;
  }
  listEl.innerHTML = `<div class="grid grid-3">${items.map(courseCard).join('')}</div>`;
}

/* ---------- 3. Bộ lọc ---------- */
document.getElementById('q').addEventListener('input', debounce((e) => {
  state.q = e.target.value;
  render();
}, 300));

['semester', 'topic', 'status'].forEach((id) => {
  document.getElementById(id).addEventListener('change', (e) => {
    state[id] = e.target.value;
    render();
  });
});

function clearFilters() {
  Object.assign(state, { q: '', semester: '', topic: '', status: '' });
  ['q', 'semester', 'topic', 'status'].forEach((id) => { document.getElementById(id).value = ''; });
  render();
}
document.getElementById('clear-filters').addEventListener('click', clearFilters);

/* ---------- 4. Ngăn kéo đề cương ---------- */
const drawer = document.getElementById('drawer');
const drawerBody = document.getElementById('drawer-body');
const backdrop = document.getElementById('drawer-backdrop');

async function openSyllabus(id) {
  const course = courses.find((c) => String(c.id) === String(id));
  document.getElementById('drawer-title').textContent = course ? course.title : 'Đề cương';
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  backdrop.hidden = false;
  drawerBody.innerHTML = '<div class="skeleton"></div>';
  try {
    const lessons = await get(`/lessons?courseId=${encodeURIComponent(id)}&status=published&_sort=order`);
    drawerBody.innerHTML = lessons.length
      ? `<ol class="syllabus">${lessons.map((l) =>
          `<li><strong>${esc(l.title)}</strong><span class="muted">${esc(l.duration)} phút</span></li>`).join('')}</ol>`
      : '<p class="state">Khóa học chưa có bài giảng xuất bản.</p>';
  } catch (err) {
    drawerBody.innerHTML = '<p class="state error">Không tải được đề cương.</p>';
  }
}

function closeDrawer() {
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  backdrop.hidden = true;
}
document.getElementById('drawer-close').addEventListener('click', closeDrawer);
backdrop.addEventListener('click', closeDrawer);

/* ---------- 5. Một sự kiện click cho cả danh sách (event delegation) ---------- */
listEl.addEventListener('click', (e) => {
  const syl = e.target.closest('[data-syllabus]');
  if (syl) return openSyllabus(syl.dataset.syllabus);
  if (e.target.closest('[data-register]')) return openRegister();
  if (e.target.closest('[data-clear]')) return clearFilters();
  if (e.target.closest('[data-retry]')) return load();
});

/* ---------- 6. Form đăng ký và kiểm tra hợp lệ ---------- */
const dialog = document.getElementById('register-dialog');
const form = document.getElementById('register-form');

const rules = {
  fullname: (v) => (v.trim().length >= 2 ? '' : 'Vui lòng nhập họ tên (ít nhất 2 ký tự).'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Email chưa đúng định dạng.'),
  password: (v) => (v.length >= 8 ? '' : 'Mật khẩu phải từ 8 ký tự.'),
  confirm: (v, all) => (v === all.password ? '' : 'Mật khẩu nhập lại không khớp.'),
};

function setError(id, message) {
  const input = document.getElementById(id);
  document.getElementById(id + '-error').textContent = message;
  input.classList.toggle('invalid', Boolean(message));
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

function validate() {
  const values = {};
  Object.keys(rules).forEach((id) => { values[id] = document.getElementById(id).value; });
  let ok = true;
  Object.keys(rules).forEach((id) => {
    const message = rules[id](values[id], values);
    setError(id, message);
    if (message) ok = false;
  });
  return ok ? values : null;
}

function openRegister() {
  form.reset();
  Object.keys(rules).forEach((id) => setError(id, ''));
  dialog.showModal();
  document.getElementById('fullname').focus();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const values = validate();
  if (!values) return;
  const submitBtn = form.querySelector('[type="submit"]');
  submitBtn.disabled = true;
  try {
    const existing = await get('/students?email=' + encodeURIComponent(values.email.trim()));
    if (existing.length) {
      setError('email', 'Email này đã được đăng ký.');
      return;
    }
    await post('/students', {
      name: values.fullname.trim(),
      email: values.email.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    dialog.close();
    toast('Đăng ký thành công! Tài khoản đang chờ duyệt.', 'success');
  } catch (err) {
    toast('Không gửi được, vui lòng thử lại.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

document.getElementById('register-cancel').addEventListener('click', () => dialog.close());

// Cho phép mở form bằng đường dẫn courses.html#register (nút Đăng ký trên thanh điều hướng)
function openFromHash() {
  if (location.hash === '#register' && !dialog.open) openRegister();
}
dialog.addEventListener('close', () => {
  if (location.hash === '#register') history.replaceState(null, '', location.pathname + location.search);
});
window.addEventListener('hashchange', openFromHash);

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeDrawer();
});

load().then(openFromHash);