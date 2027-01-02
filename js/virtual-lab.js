import './main.js';
import { get, post } from './api.js';

const $ = (id) => document.getElementById(id);
let labs = [];
let lab;
let index = 0;

const cell = (x, rx) => `<ellipse cx="${x}" cy="110" rx="${rx}" ry="95" fill="#dcfce7" stroke="#64748b" stroke-width="3"/>`;
const chromo = (x, y, s) => `<text x="${x}" y="${y}" font-size="34" fill="#7c3aed" text-anchor="middle">${s}</text>`;

const MITOSIS = [
  cell(200, 150) + '<circle cx="200" cy="110" r="45" fill="#ddd6fe" stroke="#7c3aed"/>',
  cell(200, 150) + chromo(170, 100, 'X') + chromo(230, 140, 'X'),
  cell(200, 150) + chromo(200, 80, 'X') + chromo(200, 120, 'X') + chromo(200, 160, 'X'),
  cell(200, 150) + [80, 120, 160].map((y) => chromo(120, y, '&gt;') + chromo(280, y, '&lt;')).join(''),
  cell(200, 170) + '<circle cx="110" cy="110" r="35" fill="#ddd6fe"/><circle cx="290" cy="110" r="35" fill="#ddd6fe"/>',
  cell(105, 90) + cell(295, 90) + '<circle cx="105" cy="110" r="30" fill="#ddd6fe"/><circle cx="295" cy="110" r="30" fill="#ddd6fe"/>',
];

const PHOTO = ['☀️ → 🍃', 'H₂O → O₂', 'ADP → ATP, NADP⁺ → NADPH', 'CO₂ → chu trình Calvin', 'Đường 🍬']
  .map((s) => `<rect x="10" y="40" width="380" height="140" rx="70" fill="#bbf7d0" stroke="#166534" stroke-width="3"/><text x="200" y="120" font-size="24" fill="#14532d" text-anchor="middle">${s}</text>`);

function draw() {
  const step = lab.steps[index];
  const art = lab.type === 'mitosis' ? MITOSIS : PHOTO;
  $('art').innerHTML = art[index] || '';
  $('name').textContent = step.name;
  $('note').textContent = step.note;
  $('bar').max = lab.steps.length;
  $('bar').value = index + 1;
  $('count').textContent = `Bước ${index + 1}/${lab.steps.length}`;
  $('prev').disabled = index === 0;
  $('next').disabled = index === lab.steps.length - 1;
}

function choose() {
  lab = labs[$('picker').value];
  index = 0;
  $('message').textContent = '';
  draw();
}

async function save(event) {
  event.preventDefault();
  const observation = $('observation').value.trim();
  if (observation.length < 10) {
    $('message').textContent = 'Hãy nhập ít nhất 10 ký tự.';
    return;
  }
  try {
    await post('/labResults', { labId: lab.id, observation, createdAt: new Date().toISOString() });
    $('message').textContent = 'Đã lưu kết quả.';
    $('observation').value = '';
  } catch (error) {
    $('message').textContent = 'Không lưu được, vui lòng thử lại.';
  }
}

async function init() {
  try {
    labs = await get('/virtualLabs');
    if (labs.length === 0) {
      $('status').textContent = 'Chưa có thí nghiệm nào.';
      return;
    }
    $('picker').replaceChildren(...labs.map((l, i) => new Option(l.title, i)));
    $('picker').onchange = choose;
    $('prev').onclick = () => { index -= 1; draw(); };
    $('next').onclick = () => { index += 1; draw(); };
    $('form').onsubmit = save;
    choose();
    $('status').hidden = true;
    $('lab').hidden = false;
  } catch (error) {
    $('status').textContent = 'Không tải được dữ liệu. Hãy kiểm tra json-server.';
  }
}

init();