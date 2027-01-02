// Hộp thoại dùng thẻ <dialog>. Trả về Promise: true nếu đồng ý, false nếu hủy hoặc bấm Esc.
export function confirmModal({ title = 'Xác nhận', message = '', okText = 'Đồng ý', cancelText = 'Hủy' } = {}) {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', title);

  const add = (parent, tag, text, className = '') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = className;
    parent.appendChild(el);
    return el;
  };
  add(dialog, 'h2', title);
  add(dialog, 'p', message);
  const actions = add(dialog, 'div', '', 'dialog-actions');
  const button = (text, className, value) => {
    const b = add(actions, 'button', text, 'btn ' + className);
    b.type = 'button';
    b.addEventListener('click', () => dialog.close(value));
  };
  if (cancelText) button(cancelText, 'btn-secondary', 'cancel');
  button(okText, 'btn-primary', 'ok');

  document.body.appendChild(dialog);
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue === 'ok');
    });
  });
}

// Hộp thoại chỉ có một nút đóng
export const alertModal = (title, message) =>
  confirmModal({ title, message, okText: 'Đóng', cancelText: '' });
