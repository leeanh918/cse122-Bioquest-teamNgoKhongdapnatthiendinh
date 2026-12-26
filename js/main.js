const LINKS = [
  { href: 'index.html', label: 'Trang chủ' },
  { href: 'courses.html', label: 'Khóa học' },
  { href: 'gallery.html', label: 'Gallery' },
];

function currentPage() {
  const name = location.pathname.split('/').pop();
  return name || 'index.html';
}

function renderHeader() {
  const holder = document.getElementById('site-header');
  if (!holder) return;
  const page = currentPage();
  const links = LINKS.map((l) =>
    `<a href="${l.href}" class="${l.href === page ? 'active' : ''}">${l.label}</a>`).join('');
  holder.innerHTML = `
    <div class="container nav">
      <a class="nav-brand" href="index.html"><span class="nav-logo">B</span>BioQuest</a>
      <nav class="nav-links" aria-label="Điều hướng chính">${links}</nav>
      <div class="nav-actions">
        <button class="btn btn-ghost" id="theme-toggle" type="button" aria-label="Đổi giao diện sáng tối">Sáng/Tối</button>
        <a class="btn btn-secondary" href="login.html">Đăng nhập</a>
        <a class="btn btn-primary" href="courses.html#register">Đăng ký</a>
      </div>
    </div>`;
  holder.classList.add('site-header');
}

function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark') document.documentElement.classList.add('dark');
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#theme-toggle')) return;
    const dark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  });
}

initTheme();
renderHeader();