import './main.js';
import { get, post } from './api.js';

const $ = (id) => document.getElementById(id);
let exam;
let deadline;
let clock;
let warned = false;

function render() {
  $('questions').replaceChildren(...exam.questions.map((q, i) => {
    const box = document.createElement('fieldset');
    box.className = 'card';
    const legend = document.createElement('legend');
    legend.textContent = `Câu ${i + 1}: ${q.text}`;
    box.append(legend);
    if (q.options) {
      q.options.forEach((option) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `q${i}`;
        input.value = option;
        label.style.display = 'block';
        label.append(input, ' ' + option);
        box.append(label);
      });
    } else {
      const area = document.createElement('textarea');
      area.name = `q${i}`;
      area.rows = 4;
      area.style.width = '100%';
      box.append(area);
    }
    return box;
  }));
}

const answers = () => {
  const data = new FormData($('form'));
  return exam.questions.map((q, i) => (data.get(`q${i}`) || '').trim());
};

function tick() {
  const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  $('timer').textContent = `Còn lại ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (left === 0) finish();
}

async function finish() {
  clearInterval(clock);
  const given = answers();
  const choices = exam.questions.filter((q) => q.options).length;
  const correct = exam.questions.filter((q, i) => q.options && given[i] === q.answer).length;
  $('send').disabled = true;
  $('form').querySelectorAll('fieldset').forEach((f) => { f.disabled = true; });
  try {
    await post('/submissions', { createdAt: new Date().toISOString(), studentId: 'demo', examId: exam.id, answers: given, correct, choices, status: 'pending' });
    $('message').textContent = `Đã nộp. Đúng ${correct}/${choices} câu trắc nghiệm, câu tự luận đang chờ chấm.`;
  } catch (error) {
    $('message').textContent = 'Không nộp được. Hãy kiểm tra json-server rồi bấm Nộp bài lại.';
    $('send').disabled = false;
  }
}

function start() {
  deadline = Date.now() + exam.minutes * 60000;
  $('start').hidden = true;
  $('form').hidden = false;
  tick();
  clock = setInterval(tick, 1000);
}

$('form').onsubmit = (event) => {
  event.preventDefault();
  const missing = answers().filter((a) => !a).length;
  if (missing && !warned && Date.now() < deadline) {
    warned = true;
    $('message').textContent = `Còn ${missing} câu chưa làm. Bấm Nộp bài lần nữa để nộp.`;
    return;
  }
  finish();
};

async function init() {
  try {
    [exam] = await get('/exams');
    if (!exam) {
      $('status').textContent = 'Chưa có đề nào.';
      return;
    }
    $('title').textContent = exam.title;
    $('status').textContent = `${exam.questions.length} câu, ${exam.minutes} phút.`;
    render();
    $('start').onclick = start;
    $('start').hidden = false;
  } catch (error) {
    $('status').textContent = 'Không tải được đề. Hãy kiểm tra json-server.';
  }
}

init();