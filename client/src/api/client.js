// Всички заявки към бекенда минават оттук
async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = localStorage.getItem('token');
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Няма връзка със сървъра. Опитай отново.');
  }

  // Отговорът може да не е JSON, например ако бекендът е спрян
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new Error(data?.error || 'Възникна грешка. Опитай отново.');
  }
  return data;
}

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  me: () => request('/auth/me'),

  getTopics: () => request('/topics'),
  getTopic: (id) => request(`/topics/${id}`),
  // params: { topic, count }
  getQuestions: (params = {}) => request(`/questions?${new URLSearchParams(params)}`),

  // data: { mode, topicId, count, durationMinutes }
  startTest: (data) => request('/tests/start', { method: 'POST', body: data }),
  // answers: [{ questionId, answerId }]
  submitTest: (id, answers) =>
    request(`/tests/${id}/submit`, { method: 'POST', body: { answers } }),
  getTest: (id) => request(`/tests/${id}`),

  getStats: () => request('/users/me/stats'),
  getAttempts: () => request('/users/me/attempts'),
};
