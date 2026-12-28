export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

export async function loadInto(container, fetcher, renderItems, emptyText = 'Chưa có dữ liệu.') {
  container.innerHTML = '<div class="skeleton"></div>';
  try {
    const data = await fetcher();
    container.innerHTML = data.length
      ? renderItems(data)
      : `<p class="state">${esc(emptyText)}</p>`;
  } catch (err) {
    container.innerHTML = '<div class="state error">Không tải được dữ liệu. <button class="btn btn-secondary" data-retry>Thử lại</button></div>';
    container.querySelector('[data-retry]').addEventListener('click', () =>
      loadInto(container, fetcher, renderItems, emptyText));
  }
}

export function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}