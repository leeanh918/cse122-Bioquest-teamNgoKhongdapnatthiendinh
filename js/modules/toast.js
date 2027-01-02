// Thông báo nổi. type: 'info' | 'success' | 'error' (dùng class .toast trong style.css)
export function toast(message, type = 'info', duration = 3000) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.textContent = message;
  // Nếu đang mở hộp thoại thì gắn vào trong đó để không bị che
  const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  host.appendChild(el);
  setTimeout(() => el.remove(), duration);
  return el;
}
