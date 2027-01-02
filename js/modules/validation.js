// Kiểm tra form. Mỗi luật nhận (giá trị, tất cả giá trị) và trả về '' nếu hợp lệ.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const required = (message = 'Vui lòng nhập trường này.') =>
  (v) => (String(v).trim() ? '' : message);
export const minLength = (n, message = `Nhập ít nhất ${n} ký tự.`) =>
  (v) => (String(v).trim().length >= n ? '' : message);
export const email = (message = 'Email chưa đúng định dạng.') =>
  (v) => (EMAIL.test(String(v).trim()) ? '' : message);
export const match = (field, message = 'Giá trị nhập lại không khớp.') =>
  (v, all) => (v === all[field] ? '' : message);
export const range = (min, max, message = `Nhập số từ ${min} đến ${max}.`) =>
  (v) => (String(v).trim() !== '' && Number(v) >= min && Number(v) <= max ? '' : message);

// Gộp nhiều luật, trả về lỗi đầu tiên
export const all = (...rules) => (v, values) => {
  for (const rule of rules) {
    const message = rule(v, values);
    if (message) return message;
  }
  return '';
};

// Hiện lỗi dưới ô nhập: ô có id="x", chỗ báo lỗi có id="x-error"
export function setError(id, message) {
  const input = document.getElementById(id);
  const slot = document.getElementById(id + '-error');
  if (slot) slot.textContent = message;
  input.classList.toggle('invalid', Boolean(message));
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

export const clearErrors = (rules) => Object.keys(rules).forEach((id) => setError(id, ''));

// Trả về object giá trị nếu mọi ô hợp lệ, ngược lại trả về null
export function validate(rules) {
  const values = {};
  Object.keys(rules).forEach((id) => { values[id] = document.getElementById(id).value; });
  let firstInvalid = null;
  Object.keys(rules).forEach((id) => {
    const message = rules[id](values[id], values);
    setError(id, message);
    if (message && !firstInvalid) firstInvalid = id;
  });
  if (firstInvalid) document.getElementById(firstInvalid).focus();
  return firstInvalid ? null : values;
}
