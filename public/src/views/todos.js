import { fetchTodos, createTodo, deleteTodo } from '../api/todos.js';

export async function renderTodos(main) {
  main.innerHTML = `
    <h1>Todos</h1>
    <form id="todo-form" class="box" data-tag="form">
      <div class="field">
        <label for="title">Title</label>
        <input id="title" name="title" type="text" required />
      </div>
      <div class="field">
        <label for="description">Description</label>
        <input id="description" name="description" type="text" required />
      </div>
      <div class="field">
        <label for="date">Date</label>
        <input id="date" name="date" type="date" required />
      </div>
      <button type="submit" class="primary">Create Todo</button>
    </form>
    <p id="todo-error" class="error" role="alert"></p>
    <ul id="todo-list" aria-label="Todo list"></ul>
  `;

  const form = main.querySelector('#todo-form');
  const list = main.querySelector('#todo-list');
  const error = main.querySelector('#todo-error');

  // Runs an action and shows a message if it fails.
  async function attempt(action, message) {
    error.textContent = '';
    try {
      await action();
    } catch {
      error.textContent = message;
    }
  }

  function todoItem(todo) {
    const item = document.createElement('li');
    item.className = 'box';
    item.dataset.tag = 'li';

    const title = document.createElement('h2');
    title.textContent = todo.title;

    const description = document.createElement('p');
    description.textContent = todo.description;

    const date = document.createElement('p');
    date.className = 'meta';
    date.textContent = `Date: ${todo.date}`;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.addEventListener('click', () =>
      attempt(async () => {
        await deleteTodo(todo.id);
        await refresh();
      }, 'The todo could not be deleted. Try again.'),
    );

    item.append(title, description, date, remove);
    return item;
  }

  async function refresh() {
    const todos = await fetchTodos();
    if (todos.length) {
      list.replaceChildren(...todos.map(todoItem));
      return;
    }
    const empty = document.createElement('li');
    empty.className = 'empty';
    empty.textContent = 'No todos yet. Create one above!';
    list.replaceChildren(empty);
  }

  // The browser only fires submit when every required field is valid.
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const todo = Object.fromEntries(new FormData(form));
    attempt(async () => {
      await createTodo(todo);
      form.reset();
      await refresh();
    }, 'The todo could not be created. Try again.');
  });

  await attempt(refresh, 'The todos could not be loaded. Is the API running?');
}
