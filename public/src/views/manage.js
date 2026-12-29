import { fetchTodos } from '../api/todos.js';
import { PRIORITIES, countTodos } from '../csv.js';
import { createCsvImport } from './csv-import.js';

const SEARCH_DELAY = 300;
const SORT_NAMES = { asc: 'ascending', desc: 'descending' };

export function renderManage(main) {
  main.className = 'wide';
  main.innerHTML = `
    <h1>Manage todos</h1>
    <div id="import"></div>
    <section class="box" data-tag="table" aria-label="All todos">
      <search class="toolbar">
        <div class="field">
          <label for="search">Search</label>
          <input id="search" type="search" autocomplete="off" />
        </div>
        <div class="field">
          <label for="priority">Priority</label>
          <select id="priority">
            <option value="">All</option>
            ${PRIORITIES.map((name) => `<option>${name}</option>`).join('')}
          </select>
        </div>
        <p id="table-status" class="meta" role="status"></p>
      </search>
      <p id="table-error" class="error" role="alert"></p>
      <div class="table-scroll">
        <table aria-label="Todos">
          <thead>
            <tr>
              <th scope="col" data-sort="title"><button type="button">Title</button></th>
              <th scope="col">Description</th>
              <th scope="col" data-sort="date"><button type="button">Date</button></th>
              <th scope="col">Priority</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
    </section>
  `;

  const query = { q: '', priority: '', sort: 'date', order: 'asc' };
  const status = main.querySelector('#table-status');
  const error = main.querySelector('#table-error');
  const table = main.querySelector('table');
  const body = main.querySelector('tbody');
  const sortable = main.querySelectorAll('th[data-sort]');
  let request;
  let timer;

  function todoRow(todo) {
    const row = document.createElement('tr');
    for (const name of ['title', 'description', 'date', 'priority']) {
      const cell = row.insertCell();
      cell.textContent = todo[name] ?? '';
      if (name === 'priority') cell.dataset.priority = todo.priority ?? '';
    }
    return row;
  }

  function showTodos(todos) {
    body.replaceChildren(...todos.map(todoRow));
    status.textContent = countTodos(todos.length);
    if (todos.length) return;
    const cell = body.insertRow().insertCell();
    cell.colSpan = 4;
    cell.className = 'empty';
    cell.textContent =
      query.q || query.priority ? 'No todos match these filters.' : 'No todos yet. Import some above!';
  }

  async function load() {
    clearTimeout(timer);
    // A slow answer to an older search must not replace a newer one.
    request?.abort();
    request = new AbortController();
    const { signal } = request;

    error.textContent = '';
    status.textContent = 'Loading…';
    table.setAttribute('aria-busy', 'true');
    try {
      const todos = await fetchTodos(query, signal);
      if (!signal.aborted) showTodos(todos);
    } catch {
      if (signal.aborted) return;
      body.replaceChildren();
      status.textContent = '';
      error.textContent = 'The todos could not be loaded. Is the API running?';
    }
    if (!signal.aborted) table.removeAttribute('aria-busy');
  }

  function markSortedColumn() {
    for (const th of sortable) {
      const sorted = th.dataset.sort === query.sort;
      th.ariaSort = sorted ? SORT_NAMES[query.order] : 'none';
    }
  }

  for (const th of sortable) {
    th.querySelector('button').addEventListener('click', () => {
      const flip = th.dataset.sort === query.sort && query.order === 'asc';
      query.sort = th.dataset.sort;
      query.order = flip ? 'desc' : 'asc';
      markSortedColumn();
      load();
    });
  }

  main.querySelector('#search').addEventListener('input', (event) => {
    query.q = event.target.value.trim();
    clearTimeout(timer);
    // The page may be gone when the timer ends.
    timer = setTimeout(() => main.isConnected && load(), SEARCH_DELAY);
  });

  main.querySelector('#priority').addEventListener('change', (event) => {
    query.priority = event.target.value;
    load();
  });

  main.querySelector('#import').replaceWith(createCsvImport({ onImported: load }));
  markSortedColumn();
  load();
}
