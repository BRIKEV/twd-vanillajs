import { twd, userEvent, screenDom } from 'twd-js';
import { describe, it } from 'twd-js/runner';

describe('Hello World Page', () => {
  it('should display the welcome title and count the clicks', async () => {
    await twd.visit('/');

    const title = await screenDom.findByRole('heading', { name: 'Welcome to TWD' });
    twd.should(title, 'be.visible');

    const counterButton = await screenDom.findByRole('button', { name: 'Count is 0' });

    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 1');

    await userEvent.click(counterButton);
    twd.should(counterButton, 'have.text', 'Count is 2');
  });

  it('should go to the todos and back home from the navigation', async () => {
    await twd.mockRequest('getTodoList', {
      method: 'GET',
      url: '/api/todos',
      response: [],
      status: 200,
    });
    await twd.visit('/');

    await userEvent.click(await screenDom.findByRole('link', { name: 'Todos' }));
    await screenDom.findByRole('heading', { name: 'Todos' });
    await twd.url().should('contain.url', '/todos');

    await userEvent.click(await screenDom.findByRole('link', { name: 'Home' }));
    await screenDom.findByRole('heading', { name: 'Welcome to TWD' });
  });
});
