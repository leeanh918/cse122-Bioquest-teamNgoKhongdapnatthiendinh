import './main.js';
import { get, post, patch } from './api.js';

const $ = (id) => document.getElementById(id);
let exercises = [];
let current;
let step = 0;

function drawSteps() {
  $('steps').replaceChildren(...current.steps.slice(0, step + 1).map((text, i) => {
    const li = document.createElement('li');
    li.textContent = text;
    if (i === step) li.style.cssText = 'background:#fef08a;color:#111;font-weight:600';
    return li;
  }));
  $('prev').disabled = step === 0;
  $('next').disabled = step === current.steps.length - 1;
}

function choose() {
  current = exercises[$('picker').value];
  step = 0;
  $('question').textContent = current.question;
  $('message').textContent = '';
  $('solution').hidden = true;
  if (current.type === 'choice') {
    $('answer').replaceChildren(...current.options.map((option) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'option';
      input.value = option;
      label.style.display = 'block';
      label.append(input, ' ' + option);
      return label;
    }));
  } else {
    $('answer').innerHTML = '<textarea id="essay" rows="5" style="width:100%" aria-label="Bài làm"></textarea>';
  }
}

async function submit(event) {
  event.preventDefault();
  const isChoice = current.type === 'choice';
  const value = isChoice
    ? document.querySelector('input[name="option"]:checked')?.value
    : $('essay').value.trim();
  if (!value || (!isChoice && value.length < 20)) {
    $('message').textContent = isChoice ? 'Hãy chọn một đáp án.' : 'Hãy viết ít nhất 20 ký tự.';
    return;
  }
  const correct = value === current.answer;
  const data = {
    createdAt: new Date().toISOString(),
    studentId: 'demo',
    exerciseId: current.id,
    answer: value,
    status: isChoice ? 'graded' : 'pending',
    score: isChoice ? (correct ? 10 : 0) : null,
  };
  try {
    const old = await get(`/submissions?studentId=demo&exerciseId=${current.id}`);
    if (old.length) await patch(`/submissions/${old[0].id}`, data);
    else await post('/submissions', data);
    if (isChoice) $('message').textContent = correct ? 'Chính xác! 10 điểm.' : 'Chưa đúng. Xem lời giải bên dưới.';
    else $('message').textContent = 'Đã nộp, đang chờ chấm.';
    $('solution').hidden = false;
    drawSteps();
  } catch (error) {
    $('message').textContent = 'Không nộp được, vui lòng thử lại.';
  }
}

async function init() {
  try {
    exercises = await get('/exercises');
    if (exercises.length === 0) {
      $('status').textContent = 'Chưa có bài tập nào.';
      return;
    }
    $('picker').replaceChildren(...exercises.map((e, i) => new Option(e.title, i)));
    $('picker').onchange = choose;
    $('form').onsubmit = submit;
    $('prev').onclick = () => { step -= 1; drawSteps(); };
    $('next').onclick = () => { step += 1; drawSteps(); };
    choose();
    $('status').hidden = true;
    $('practice').hidden = false;
  } catch (error) {
    $('status').textContent = 'Không tải được bài tập. Hãy kiểm tra json-server.';
  }
}

init();