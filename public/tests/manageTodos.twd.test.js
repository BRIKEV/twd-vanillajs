import { twd, expect, userEvent, screenDom, within } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
import todos from './mocks/manageTodos.js';

const [learn, review, notes, room] = todos;

const mockTodos = (response, query = '') =>
  twd.mockRequest('getTodos', {
    method: 'GET',
    url: `/api/todos${query}`,
    response,
    status: 200,
  });

// The delay leaves time to see each row being saved.
const mockCreate = (status, response) =>
  twd.mockRequest('createTodo', {
    method: 'POST',
    url: '/api/todos',
    status,
    response,
    delay: 250,
  });

const csvFile = (...lines) =>
  new File([lines.join('\n')], 'todos.csv', { type: 'text/csv' });

const chooseFile = async (file) =>
  userEvent.upload(await screenDom.findByLabelText('Import a CSV file'), file);

// The title of each row, in the order of the page.
const titles = () =>
  within(screenDom.getByRole('table', { name: 'Todos' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.cells[0].textContent);

const expectTitles = (...expected) =>
  twd.waitFor(() => expect(titles()).to.deep.equal(expected.map((todo) => todo.title)));

describe('Manage Todos Page', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  it('should search, filter and sort the table', async () => {
    await mockTodos(todos);
    await twd.visit('/manage');
    await expectTitles(learn, review, notes, room);

    await mockTodos([room, learn, review, notes], '?_sort=title&_order=asc');
    await userEvent.click(screenDom.getByRole('button', { name: 'Title' }));
    await expectTitles(room, learn, review, notes);

    await mockTodos([notes, review, learn, room], '?_sort=title&_order=desc');
    await userEvent.click(screenDom.getByRole('button', { name: 'Title' }));
    await expectTitles(notes, review, learn, room);
    twd.should(
      screenDom.getByRole('columnheader', { name: 'Title' }),
      'have.attr',
      'aria-sort',
      'descending',
    );

    // Seven letters, but one request: the page waits until the typing stops.
    await mockTodos([notes, review], '?q=release');
    await userEvent.type(screenDom.getByLabelText('Search'), 'release');
    await expectTitles(notes, review);
    // One load, two sorts and one search.
    await twd.waitFor(() => expect(twd.getRequestCount('getTodos')).to.equal(4));

    await mockTodos([], '?q=release&priority=low');
    await userEvent.selectOptions(screenDom.getByLabelText('Priority'), 'low');
    twd.should(await screenDom.findByText('No todos match these filters.'), 'be.visible');
  });

  it('should fix the rows with errors and import the file', async () => {
    await mockTodos([]);
    await mockCreate(201, room);
    await twd.visit('/manage');

    await chooseFile(
      csvFile(
        'title,description,date,priority',
        `${review.title},${review.description},${review.date},${review.priority}`,
        `,${notes.description},${notes.date},${notes.priority}`,
        `${room.title},${room.description},2025-02-30,urgent`,
      ),
    );

    twd.should(await screenDom.findByRole('button', { name: 'Import 1 todo' }), 'be.enabled');
    twd.should(screenDom.getByRole('cell', { name: 'Title is missing' }), 'be.visible');

    await userEvent.type(screenDom.getByLabelText('Title of row 2'), notes.title);
    const date = screenDom.getByLabelText('Date of row 3');
    await userEvent.clear(date);
    await userEvent.type(date, room.date);
    await userEvent.selectOptions(screenDom.getByLabelText('Priority of row 3'), room.priority);

    await mockTodos([review, notes, room]);
    await userEvent.click(await screenDom.findByRole('button', { name: 'Import 3 todos' }));

    twd.should(await screenDom.findByText('3 todos imported.'), 'be.visible');
    await twd.waitFor(() => expect(twd.getRequestCount('createTodo')).to.equal(3));
    const { id, ...lastTodo } = room;
    expect((await twd.waitForRequest('createTodo')).request).to.deep.equal(lastTodo);
    await expectTitles(review, notes, room);
  });

  it('should keep the rows that could not be saved and retry them', async () => {
    await mockTodos([]);
    await mockCreate(500, { message: 'Internal server error' });
    await twd.visit('/manage');

    await chooseFile(
      csvFile(
        'title,description,date',
        `${review.title},${review.description},${review.date}`,
        `${notes.title},"Fixes, features and docs",${notes.date}`,
      ),
    );
    await userEvent.click(await screenDom.findByRole('button', { name: 'Import 2 todos' }));

    twd.should(await screenDom.findByText('2 todos could not be saved. Try again.'), 'be.visible');
    expect(screenDom.getAllByRole('cell', { name: 'Not saved' })).to.have.length(2);

    await mockCreate(201, notes);
    // A quoted comma stays in the cell, and an empty priority becomes medium.
    const { id, ...lastTodo } = { ...notes, description: 'Fixes, features and docs', priority: 'medium' };
    await mockTodos([review, { id, ...lastTodo }]);
    await userEvent.click(screenDom.getByRole('button', { name: 'Retry 2 todos' }));

    twd.should(await screenDom.findByText('2 todos imported.'), 'be.visible');
    expect((await twd.waitForRequest('createTodo')).request).to.deep.equal(lastTodo);
    await expectTitles(review, notes);
  });

  it('should reject a file without the columns it needs', async () => {
    await mockTodos(todos);
    await twd.visit('/manage');

    await chooseFile(csvFile('name,when', 'Learn TWD,2024-12-20'));

    const error = await screenDom.findByText(
      'The file needs these columns: title, description, date.',
    );
    twd.should(error, 'be.visible');
    expect(screenDom.queryByRole('table', { name: 'Preview' })).to.equal(null);
  });
});
