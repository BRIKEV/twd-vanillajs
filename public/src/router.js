import { renderHello } from './views/hello.js';
import { renderManage } from './views/manage.js';
import { renderTodos } from './views/todos.js';

const routes = {
  '/': renderHello,
  '/todos': renderTodos,
  '/manage': renderManage,
};

const links = [
  ['/', 'Home'],
  ['/todos', 'Todos'],
  ['/manage', 'Manage'],
];

function pageHeader() {
  const header = document.createElement('header');
  header.className = 'site-header';

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Main');
  for (const [path, label] of links) {
    const a = document.createElement('a');
    a.href = path;
    a.textContent = label;
    if (path === location.pathname) a.setAttribute('aria-current', 'page');
    a.addEventListener('click', (event) => {
      event.preventDefault();
      history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    nav.append(a);
  }

  const name = document.createElement('p');
  name.className = 'site-name';
  name.textContent = 'twd-vanillajs';

  header.append(name, nav);
  return header;
}

function render() {
  const app = document.getElementById('app');
  const main = document.createElement('main');
  app.replaceChildren(pageHeader(), main);
  const view = routes[location.pathname] || renderHello;
  view(main);
}

export function startRouter() {
  // twd.visit() drives navigation with history.pushState + a popstate event,
  // so the router only needs to listen for popstate.
  window.addEventListener('popstate', render);
  render();
}
