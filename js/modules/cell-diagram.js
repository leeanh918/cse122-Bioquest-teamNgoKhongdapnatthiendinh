const INFO = {
  wall: ['Thành tế bào', 'Giữ hình dạng và bảo vệ tế bào.', 'Ngoài cùng, bao quanh màng.'],
  membrane: ['Màng sinh chất', 'Kiểm soát chất ra vào tế bào.', 'Bao quanh tế bào chất.'],
  nucleus: ['Nhân', 'Chứa DNA, điều khiển hoạt động tế bào.', 'Trong tế bào chất.'],
  mito: ['Ti thể', 'Hô hấp tế bào, tạo ATP.', 'Rải rác trong tế bào chất.'],
  golgi: ['Bộ máy Golgi', 'Biến đổi, đóng gói và phân phối protein.', 'Thường gần nhân và lưới nội chất.'],
  ribosome: ['Ribosome', 'Tổng hợp protein.', 'Tự do hoặc gắn trên lưới nội chất.'],
  lysosome: ['Lysosome', 'Phân giải chất thải và bào quan già.', 'Trong tế bào chất.'],
  chloroplast: ['Lục lạp', 'Thực hiện quang hợp.', 'Trong tế bào chất của tế bào lá.'],
  vacuole: ['Không bào trung tâm', 'Dự trữ nước, tạo áp suất trương.', 'Chiếm phần lớn tế bào thực vật.'],
};

const nucleus = '<circle cx="150" cy="125" r="40" fill="#ddd6fe" stroke="#7c3aed" stroke-width="3"/><circle cx="160" cy="118" r="12" fill="#7c3aed"/>';
const mito = '<ellipse cx="275" cy="105" rx="34" ry="18" fill="#ffedd5" stroke="#ea580c" stroke-width="3"/>';
const golgi = '<path d="M235 180q30-14 60 0M230 195q35-14 70 0M235 210q30-14 60 0" fill="none" stroke="#db2777" stroke-width="6" stroke-linecap="round"/>';
const ribosome = '<circle cx="190" cy="232" r="20" fill="transparent"/><path d="M180 228h.1M196 224h.1M192 240h.1M204 236h.1" stroke="#0f766e" stroke-width="8" stroke-linecap="round"/>';

const CELLS = {
  animal: [
    ['membrane', '<ellipse cx="200" cy="150" rx="180" ry="125" fill="#dcfce7" stroke="#64748b" stroke-width="4"/>'],
    ['nucleus', nucleus], ['mito', mito], ['golgi', golgi], ['ribosome', ribosome],
    ['lysosome', '<circle cx="110" cy="210" r="17" fill="#fecaca" stroke="#dc2626" stroke-width="3"/>'],
  ],
  plant: [
    ['wall', '<rect x="20" y="20" width="360" height="260" rx="16" fill="#bbf7d0" stroke="#15803d" stroke-width="6"/>'],
    ['membrane', '<rect x="34" y="34" width="332" height="232" rx="12" fill="#dcfce7" stroke="#64748b" stroke-width="3"/>'],
    ['vacuole', '<ellipse cx="232" cy="155" rx="72" ry="45" fill="#bae6fd" stroke="#0284c7" stroke-width="3"/>'],
    ['nucleus', `<g transform="translate(-48 -28)">${nucleus}</g>`],
    ['mito', `<g transform="translate(0 -35)">${mito}</g>`],
    ['golgi', `<g transform="translate(0 30)">${golgi}</g>`],
    ['ribosome', ribosome],
    ['chloroplast', '<ellipse cx="90" cy="210" rx="36" ry="20" fill="#4ade80" stroke="#166534" stroke-width="3"/>'],
  ],
};

export function initCellDiagram(root) {
  root.innerHTML = `
    <div>
      <button type="button" class="btn btn-secondary" data-type="animal">Tế bào động vật</button>
      <button type="button" class="btn btn-secondary" data-type="plant">Tế bào thực vật</button>
    </div>
    <svg class="cell-svg" viewBox="0 0 400 300" aria-label="Sơ đồ tế bào"></svg>
    <div class="card" aria-live="polite"></div>`;
  const svg = root.querySelector('.cell-svg');
  const panel = root.querySelector('.card');

  function draw(type) {
    svg.innerHTML = CELLS[type].map(([key, shape]) =>
      `<g class="org" data-key="${key}" tabindex="0" role="button" aria-label="${INFO[key][0]}"><title>${INFO[key][0]}</title>${shape}</g>`).join('');
    panel.textContent = 'Nhấp vào một bào quan để xem chi tiết.';
  }

  function select(group) {
    svg.querySelector('.selected')?.classList.remove('selected');
    group.classList.add('selected');
    const [name, role, place] = INFO[group.dataset.key];
    panel.innerHTML = `<h3>${name}</h3><p>Chức năng: ${role}</p><p>Vị trí: ${place}</p>`;
    const box = group.getBBox();
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', `${box.x - 8} ${box.y - 8} ${box.width + 16} ${box.height + 16}`);
    icon.setAttribute('width', '120');
    icon.setAttribute('height', '90');
    icon.append(group.cloneNode(true));
    icon.firstChild.removeAttribute('tabindex');
    panel.append(icon);
  }

  root.addEventListener('click', (e) => {
    const button = e.target.closest('[data-type]');
    if (button) draw(button.dataset.type);
    const group = e.target.closest('.cell-svg .org');
    if (group) select(group);
  });
  svg.addEventListener('keydown', (e) => {
    const group = e.target.closest('.org');
    if (group && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      select(group);
    }
  });
  draw('animal');
}