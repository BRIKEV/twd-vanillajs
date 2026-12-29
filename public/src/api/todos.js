// Plain fetch client. The app talks to json-server directly on port 3001.
// In tests, TWD's service worker intercepts these requests and returns mocks.
const BASE_URL = 'http://localhost:3001/api';

async function request(path, options) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  // fetch only rejects when the network fails, not on a 4xx or a 5xx.
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json();
}

// Filters and sorting are optional: { q, priority, sort, order }.
export function fetchTodos({ q, priority, sort, order } = {}, signal) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (priority) params.set('priority', priority);
  if (sort) {
    params.set('_sort', sort);
    params.set('_order', order);
  }
  return request(params.size ? `/todos?${params}` : '/todos', { signal });
}

export function createTodo(todo) {
  return request('/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(todo),
  });
}

export function deleteTodo(id) {
  return request(`/todos/${id}`, { method: 'DELETE' });
}
