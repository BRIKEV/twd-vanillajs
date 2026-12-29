import { createTodo } from '../api/todos.js';
import { FIELDS, PRIORITIES, countTodos, readTodos, validateTodo } from '../csv.js';

// A box that reads a CSV file, shows every row before saving it, and lets the
// user fix the rows with errors. Calls onImported when something was saved.
export function createCsvImport({ onImported }) {
  const box = document.createElement('form');
  box.className = 'box import';
  box.dataset.tag = 'input type="file"';
  box.innerHTML = `
    <div class="field">
      <label for="csv">Import a CSV file</label>
      <input id="csv" type="file" accept=".csv,text/csv" aria-describedby="csv-hint" />
      <p id="csv-hint" class="meta">Columns: title, description, date and, if you want, priority.</p>
    </div>
    <p class="import-error error" role="alert"></p>
    <fieldset hidden>
      <div class="table-scroll">
        <table aria-label="Preview">
          <caption></caption>
          <thead>
            <tr>
              <th scope="col">Row</th>
              <th scope="col">Title</th>
              <th scope="col">Description</th>
              <th scope="col">Date</th>
              <th scope="col">Priority</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      </div>
      <div class="actions">
        <button type="submit" class="primary"></button>
        <button type="button">Cancel</button>
      </div>
    </fieldset>
    <p class="import-status" role="status"></p>
  `;

  const file = box.querySelector('input[type="file"]');
  const error = box.querySelector('.import-error');
  const status = box.querySelector('.import-status');
  const preview = box.querySelector('fieldset');
  const caption = box.querySelector('caption');
  const body = box.querySelector('tbody');
  const [submit, cancel] = box.querySelectorAll('.actions button');

  // One entry per row of the file: { todo, state, element, statusCell }.
  let entries = [];
  const inState = (...states) => entries.filter((entry) => states.includes(entry.state));

  function setState(entry, state, message) {
    entry.state = state;
    entry.element.dataset.state = state;
    entry.statusCell.textContent = message;
  }

  function validate(entry) {
    const errors = validateTodo(entry.todo);
    const messages = Object.values(errors);
    if (messages.length) setState(entry, 'invalid', messages.join('. '));
    else setState(entry, 'ready', 'Ready');
    for (const input of entry.element.querySelectorAll('input, select')) {
      input.ariaInvalid = String(input.name in errors);
    }
    return errors;
  }

  function updateSubmit() {
    const pending = inState('ready', 'failed').length;
    const verb = inState('failed').length ? 'Retry' : 'Import';
    submit.textContent = `${verb} ${countTodos(pending)}`;
    submit.disabled = pending === 0;
  }

  // A cell with an error becomes a field, so it can be fixed here.
  function fixField(entry, name, number) {
    const input = document.createElement(name === 'priority' ? 'select' : 'input');
    if (name === 'priority') {
      input.append(new Option('Choose', ''), ...PRIORITIES.map((value) => new Option(value)));
    } else {
      input.value = entry.todo[name];
      if (name === 'date') input.placeholder = 'YYYY-MM-DD';
    }
    input.name = name;
    input.ariaLabel = `${name[0].toUpperCase()}${name.slice(1)} of row ${number}`;
    input.addEventListener('input', () => {
      entry.todo[name] = input.value.trim();
      validate(entry);
      updateSubmit();
    });
    return input;
  }

  function addEntry(todo, index) {
    const element = body.insertRow();
    const number = index + 1;
    element.insertCell().textContent = number;
    const cells = FIELDS.map((name) => {
      const cell = element.insertCell();
      cell.textContent = todo[name];
      return [name, cell];
    });
    const entry = { todo, element, statusCell: element.insertCell() };
    entry.statusCell.className = 'row-status';

    const errors = validate(entry);
    for (const [name, cell] of cells) {
      if (name in errors) cell.replaceChildren(fixField(entry, name, number));
    }
    validate(entry);
    return entry;
  }

  function close() {
    entries = [];
    body.replaceChildren();
    preview.hidden = true;
    box.reset();
  }

  file.addEventListener('change', async () => {
    const [selected] = file.files;
    error.textContent = '';
    status.textContent = '';
    if (!selected) return;
    try {
      const todos = readTodos(await selected.text());
      body.replaceChildren();
      entries = todos.map(addEntry);
      caption.textContent = `${selected.name}: ${countTodos(entries.length)}`;
      preview.hidden = false;
      updateSubmit();
    } catch (problem) {
      close();
      error.textContent = problem.message;
    }
  });

  cancel.addEventListener('click', () => {
    error.textContent = '';
    close();
  });

  box.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.textContent = '';
    preview.disabled = true;
    file.disabled = true;

    // One request per row, in order, so each row has its own result.
    let saved = 0;
    for (const entry of inState('ready', 'failed')) {
      setState(entry, 'saving', 'Saving…');
      try {
        await createTodo(entry.todo);
        setState(entry, 'saved', 'Saved');
        // Saved values are final.
        for (const input of entry.element.querySelectorAll('input, select')) {
          input.replaceWith(input.value);
        }
        saved += 1;
      } catch {
        setState(entry, 'failed', 'Not saved');
      }
    }

    preview.disabled = false;
    file.disabled = false;
    updateSubmit();
    const failed = inState('failed').length;
    if (failed) error.textContent = `${countTodos(failed)} could not be saved. Try again.`;
    if (saved) {
      status.textContent = `${countTodos(saved)} imported.`;
      onImported();
    }
    if (inState('saved').length === entries.length) close();
    // Disabling the fields dropped the focus.
    if (preview.hidden) file.focus();
    else (submit.disabled ? cancel : submit).focus();
  });

  return box;
}
