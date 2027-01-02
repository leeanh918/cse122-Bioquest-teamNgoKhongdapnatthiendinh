// Hoãn gọi hàm cho đến khi người dùng ngừng thao tác (ô tìm kiếm)
export function debounce(fn, delay = 300) {
  let timer;
  function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  }
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}
