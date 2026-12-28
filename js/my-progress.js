import './main.js';
import { get } from './api.js';

const $ = (id) => document.getElementById(id);
let records = [];

// Quy mọi điểm về thang 10, bài chưa có điểm trả về null
function toScore(s) {
  if (typeof s.score === 'number') return s.score;
  if (s.choices) return Math.round((s.correct / s.choices) * 100) / 10;
  return null;
}

function drawTable() {
  const type = $('filter').value;
  const list = records.filter((r) => type === 'all' || r.type === type);
  $('rows').replaceChildren(...list.map((r) => {
    const tr = document.createElement('tr');
    [r.date, r.type, r.name, r.score ?? '—', r.status].forEach((value) => {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    });
    return tr;
  }));
  if (list.length === 0) $('rows').innerHTML = '<tr><td colspan="5">Chưa có bài nào.</td></tr>';
}

function drawChart() {
  const scored = records.filter((r) => r.score !== null).slice(-8);
  $('chart').innerHTML = scored.map((r, i) => {
    const height = r.score * 15;
    const x = 20 + i * 46;
    return `<rect x="${x}" y="${170 - height}" width="30" height="${height}" fill="#16a34a"/>
      <text x="${x + 15}" y="${163 - height}" font-size="12" text-anchor="middle" fill="currentColor">${r.score}</text>
      <text x="${x + 15}" y="190" font-size="12" text-anchor="middle" fill="currentColor">Lần ${i + 1}</text>`;
  }).join('');
}

async function init() {
  try {
    const [subs, exercises, exams] = await Promise.all([
      get('/submissions?studentId=demo'), get('/exercises'), get('/exams'),
    ]);
    if (subs.length === 0) {
      $('status').textContent = 'Bạn chưa nộp bài nào.';
      return;
    }
    records = subs.map((s) => {
      const isExam = Boolean(s.examId);
      const source = (isExam ? exams : exercises).find((x) => x.id === (isExam ? s.examId : s.exerciseId));
      return {
        date: s.createdAt ? s.createdAt.slice(0, 10) : '—',
        type: isExam ? 'Đề kiểm tra' : 'Bài tập',
        name: source ? source.title : 'Không rõ',
        score: toScore(s),
        status: s.status === 'graded' ? 'Đã chấm' : 'Chờ chấm',
      };
    });
    const scores = records.map((r) => r.score).filter((v) => v !== null);
    const average = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : '—';
    const learned = JSON.parse(localStorage.getItem('learned') || '[]').length;
    $('summary').textContent = `Đã nộp ${records.length} bài. Điểm trung bình: ${average}. Bài giảng đã học: ${learned}.`;
    $('filter').onchange = drawTable;
    drawTable();
    drawChart();
    $('status').hidden = true;
    $('content').hidden = false;
  } catch (error) {
    $('status').textContent = 'Không tải được dữ liệu. Hãy kiểm tra json-server.';
  }
}

init();