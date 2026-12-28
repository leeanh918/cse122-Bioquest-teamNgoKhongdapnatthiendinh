import './main.js';
import { get } from './api.js';
import { initCellDiagram } from './modules/cell-diagram.js';

const EXTRA = {
  'Tế bào': { term: 'Ti thể', meaning: 'Nơi hô hấp tế bào, tạo ATP.', q: 'Bào quan nào chứa DNA chính của tế bào?', options: ['Nhân', 'Ribosome'], answer: 'Nhân' },
  'DNA': { term: 'Phiên mã', meaning: 'Tổng hợp RNA từ khuôn DNA.', q: 'Protein được tổng hợp ở đâu?', options: ['Ribosome', 'Lysosome'], answer: 'Ribosome' },
  'Sinh thái': { term: 'Quần thể', meaning: 'Các cá thể cùng loài sống trong một khu vực.', q: 'Quần thể gồm các cá thể thuộc mấy loài?', options: ['Một loài', 'Nhiều loài'], answer: 'Một loài' },
};

const $ = (id) => document.getElementById(id);
let lessons = [];
let current;

const learned = () => JSON.parse(localStorage.getItem('learned') || '[]');

function showDone() {
  const done = learned().includes(current.id);
  $('done').textContent = done ? 'Đã học ✓' : 'Đánh dấu đã học';
  $('done').disabled = done;
}

function show(lesson) {
  current = lesson;
  const extra = EXTRA[lesson.tag];
  $('title').textContent = lesson.title;
  $('summary').textContent = `${lesson.summary} (${lesson.duration} phút)`;
  $('cell').hidden = lesson.tag !== 'Tế bào';
  $('flash').textContent = extra.term;
  $('flash').onclick = () => {
    $('flash').textContent = $('flash').textContent === extra.term ? extra.meaning : extra.term;
  };
  $('question').textContent = extra.q;
  $('result').textContent = '';
  $('answers').replaceChildren(...extra.options.map((option) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-secondary';
    button.textContent = option;
    button.onclick = () => {
      $('result').textContent = option === extra.answer ? 'Chính xác!' : 'Chưa đúng, thử lại nhé.';
    };
    return button;
  }));
  showDone();
}

async function init() {
  try {
    lessons = (await get('/lessons')).filter((l) => l.status === 'published' && EXTRA[l.tag]);
    if (lessons.length === 0) {
      $('status').textContent = 'Chưa có bài học nào.';
      return;
    }
    $('picker').replaceChildren(...lessons.map((l, i) => new Option(l.title, i)));
    $('picker').onchange = () => show(lessons[$('picker').value]);
    $('done').onclick = () => {
      localStorage.setItem('learned', JSON.stringify([...learned(), current.id]));
      showDone();
    };
    initCellDiagram($('cell'));
    show(lessons[0]);
    $('status').hidden = true;
    $('lesson').hidden = false;
  } catch (error) {
    $('status').textContent = 'Không tải được bài học. Hãy kiểm tra json-server.';
  }
}

init();