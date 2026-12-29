import { twd, expect, userEvent, screenDom } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
import todoListMock from './mocks/todoList.js';

const mockTodoList = (response) =>
  twd.mockRequest('getTodoList', {
    method: 'GET',
    url: '/api/todos',
    response,
    status: 200,
  });

describe('Todo List Page', () => {
  beforeEach(() => {
    twd.clearRequestMockRules();
  });

  afterEach(() => {
    twd.clearRequestMockRules();
  });

  it('should display the todo list', async () => {
    await mockTodoList(todoListMock);
    await twd.visit('/todos');

    const title = await screenDom.findByRole('heading', { name: 'Learn TWD' });
    twd.should(title, 'be.visible');
    twd.should(screenDom.getByRole('heading', { name: 'Build Todo App' }), 'be.visible');
    twd.should(
      screenDom.getByText('Understand how to use TWD for testing web applications'),
      'be.visible',
    );
    twd.should(screenDom.getByText('Date: 2024-12-20'), 'be.visible');
    twd.should(screenDom.getByText('Date: 2024-12-25'), 'be.visible');
  });

  it('should create a todo', async () => {
    await mockTodoList([]);
    await twd.mockRequest('createTodo', {
      method: 'POST',
      url: '/api/todos',
      response: todoListMock[0],
      status: 201,
    });
    await twd.visit('/todos');
    await screenDom.findByText('No todos yet. Create one above!');

    const { title, description, date } = todoListMock[0];
    await userEvent.type(screenDom.getByLabelText('Title'), title);
    await userEvent.type(screenDom.getByLabelText('Description'), description);
    await userEvent.type(screenDom.getByLabelText('Date'), date);

    // The list is loaded again after the create, now with one todo.
    await mockTodoList([todoListMock[0]]);
    await userEvent.click(screenDom.getByRole('button', { name: 'Create Todo' }));

    const rule = await twd.waitForRequest('createTodo');
    expect(rule.request).to.deep.equal({ title, description, date });

    twd.should(await screenDom.findByRole('heading', { name: title }), 'be.visible');
    twd.should(screenDom.getByLabelText('Title'), 'have.value', '');
  });

  it('should not send the form without a title', async () => {
    await mockTodoList([]);
    await twd.mockRequest('createTodo', {
      method: 'POST',
      url: '/api/todos',
      response: todoListMock[0],
      status: 201,
    });
    await twd.visit('/todos');
    await screenDom.findByText('No todos yet. Create one above!');

    await userEvent.type(screenDom.getByLabelText('Description'), 'A todo without a title');
    await userEvent.type(screenDom.getByLabelText('Date'), '2024-12-20');
    await userEvent.click(screenDom.getByRole('button', { name: 'Create Todo' }));

    // The browser draws its own message outside the DOM, so check the field.
    const title = screenDom.getByLabelText('Title');
    expect(title.validity.valueMissing).to.equal(true);
    twd.should(title, 'be.focused');
    expect(twd.getRequestCount('createTodo')).to.equal(0);
  });

  it('should delete a todo', async () => {
    await mockTodoList(todoListMock);
    await twd.mockRequest('deleteTodo', {
      method: 'DELETE',
      url: '/api/todos/1',
      response: {},
      status: 200,
    });
    await twd.visit('/todos');
    const deleteButtons = await screenDom.findAllByRole('button', { name: 'Delete' });

    // The list is loaded again after the delete, without that todo.
    await mockTodoList([todoListMock[1]]);
    await userEvent.click(deleteButtons[0]);
    await twd.waitForRequest('deleteTodo');

    await twd.waitFor(() =>
      expect(screenDom.queryByRole('heading', { name: 'Learn TWD' })).to.equal(null),
    );
    twd.should(screenDom.getByRole('heading', { name: 'Build Todo App' }), 'be.visible');
  });

  it('should show a message when the todos cannot be loaded', async () => {
    await twd.mockRequest('getTodoListError', {
      method: 'GET',
      url: '/api/todos',
      response: { message: 'Internal server error' },
      status: 500,
    });
    await twd.visit('/todos');

    const error = await screenDom.findByText('The todos could not be loaded. Is the API running?');
    twd.should(error, 'be.visible');
  });
});
