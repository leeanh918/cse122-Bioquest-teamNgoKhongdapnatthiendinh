import './main.js';
import { initCellDiagram } from './modules/cell-diagram.js';

const root = document.getElementById('cell');
initCellDiagram(root);

let scale = 1;
document.querySelectorAll('[data-zoom]').forEach((button) => {
  button.addEventListener('click', () => {
    scale = Math.min(2, Math.max(0.5, scale + Number(button.dataset.zoom)));
    const svg = root.querySelector('.cell-svg');
    svg.style.width = `${scale * 100}%`;
    svg.style.maxWidth = `${scale * 600}px`;
  });
});