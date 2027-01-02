// Lớp gọi API dùng chung cho JSON Server (chạy: npm run server)
export const BASE_URL = 'http://localhost:3000';
const TIMEOUT_MS = 10000;

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0: lỗi mạng hoặc quá thời gian chờ
  }
}

// Wrapper fetch: gắn JSON, giới hạn thời gian, gom lỗi về ApiError
export async function api(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(BASE_URL + path, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      ...options,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    if (!res.ok) throw new ApiError('Lỗi HTTP ' + res.status, res.status);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') throw new ApiError('Máy chủ phản hồi quá lâu.');
    throw new ApiError('Không kết nối được máy chủ.');
  } finally {
    clearTimeout(timer);
  }
}

export const get = (path) => api(path);
export const post = (path, body) => api(path, { method: 'POST', body });
export const put = (path, body) => api(path, { method: 'PUT', body });
export const patch = (path, body) => api(path, { method: 'PATCH', body });
export const remove = (path) => api(path, { method: 'DELETE' });

// Ghép tham số lọc, bỏ qua giá trị rỗng: { courseId: 1 } -> ?courseId=1
function query(params = {}) {
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return entries.length ? '?' + new URLSearchParams(entries) : '';
}

// CRUD chung cho một bảng trong db.json
export function resource(name) {
  const base = '/' + name;
  const one = (id) => `${base}/${encodeURIComponent(id)}`;
  return {
    list: (params) => get(base + query(params)),
    detail: (id) => get(one(id)),
    create: (data) => post(base, data),
    replace: (id, data) => put(one(id), data),
    update: (id, data) => patch(one(id), data),
    destroy: (id) => remove(one(id)),
  };
}

export const coursesApi = resource('courses');
export const lessonsApi = resource('lessons');
export const studentsApi = resource('students');
export const virtualLabsApi = resource('virtualLabs');
export const labResultsApi = resource('labResults');
export const exercisesApi = resource('exercises');
export const submissionsApi = resource('submissions');
export const examsApi = resource('exams');

// Xử lý 4 trạng thái: đang tải, có dữ liệu, rỗng, lỗi
export async function loadState(fetcher, { onLoading, onData, onEmpty, onError } = {}) {
  onLoading?.();
  let data;
  try {
    data = await fetcher();
  } catch (err) {
    onError?.(err, () => loadState(fetcher, { onLoading, onData, onEmpty, onError }));
    return;
  }
  const empty = data === null || (Array.isArray(data) && data.length === 0);
  if (empty) onEmpty?.();
  else onData?.(data);
}