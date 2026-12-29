// Reads todos from a CSV file and checks them, without touching the DOM.

export const PRIORITIES = ['low', 'medium', 'high'];
export const FIELDS = ['title', 'description', 'date', 'priority'];
const REQUIRED_COLUMNS = ['title', 'description', 'date'];

export function countTodos(count) {
  return count === 1 ? '1 todo' : `${count} todos`;
}

// Splits CSV text into rows of cells. A quoted cell can hold commas, line
// breaks and quotes written twice.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  const endRow = () => {
    row.push(cell.trim());
    cell = '';
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (char === '\n') endRow();
    else cell += char;
  }
  endRow();
  return rows;
}

function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Returns one message per invalid field, or an empty object.
export function validateTodo({ title, description, date, priority }) {
  const errors = {};
  if (!title) errors.title = 'Title is missing';
  if (!description) errors.description = 'Description is missing';
  if (!isRealDate(date)) errors.date = 'Date must be a real day, as YYYY-MM-DD';
  if (!PRIORITIES.includes(priority)) errors.priority = 'Priority must be low, medium or high';
  return errors;
}

// Throws an Error with a message for the user when the file cannot be used.
export function readTodos(text) {
  const [header = [], ...rows] = parseCsv(text);
  const columns = header.map((name) => name.toLowerCase());

  const missing = REQUIRED_COLUMNS.filter((name) => !columns.includes(name));
  if (missing.length) throw new Error(`The file needs these columns: ${missing.join(', ')}.`);
  if (!rows.length) throw new Error('The file has no todos.');

  return rows.map((cells) => {
    const todo = Object.fromEntries(
      FIELDS.map((name) => [name, cells[columns.indexOf(name)] ?? '']),
    );
    todo.priority = todo.priority.toLowerCase() || 'medium';
    return todo;
  });
}
