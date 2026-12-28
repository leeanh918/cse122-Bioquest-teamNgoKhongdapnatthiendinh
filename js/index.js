import './main.js';
import { get } from './api.js';
import { loadInto, esc } from './ui.js';

/* ---------- 1. Bài giảng nổi bật lấy từ API ---------- */
function lessonCard(l) {
  return `
    <article class="card lesson-card">
      <div class="lesson-thumb">${esc(l.tag)}</div>
      <h3>${esc(l.title)}</h3>
      <p class="muted">${esc(l.summary)}</p>
      <div class="lesson-meta">
        <span class="muted">${esc(l.duration)} phút</span>
        <a href="lesson-view.html?id=${esc(l.id)}">Xem bài &rarr;</a>
      </div>
    </article>`;
}

loadInto(
  document.getElementById('featured'),
  () => get('/lessons?status=published&_limit=3'),
  (items) => `<div class="grid grid-3">${items.map(lessonCard).join('')}</div>`,
  'Chưa có bài giảng mẫu.'
);

/* ---------- 2. Sơ đồ tế bào mini ở hero ---------- */
const INFO = {
  nucleus: 'Nhân tế bào: chứa DNA và điều khiển hoạt động của tế bào.',
  mito: 'Ti thể: tạo ATP, cung cấp năng lượng cho tế bào.',
  golgi: 'Bộ máy Golgi: hoàn thiện, đóng gói và phân phối protein.',
};

const art = document.querySelector('.hero-art');
const caption = document.getElementById('organelle-caption');

function selectOrganelle(key) {
  art.querySelectorAll('[data-organelle]').forEach((el) => {
    el.classList.toggle('is-selected', el.dataset.organelle === key);
  });
  caption.textContent = INFO[key];
}

art.addEventListener('click', (e) => {
  const g = e.target.closest('[data-organelle]');
  if (g) selectOrganelle(g.dataset.organelle);
});

art.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const g = e.target.closest('[data-organelle]');
  if (!g) return;
  e.preventDefault();
  selectOrganelle(g.dataset.organelle);
});