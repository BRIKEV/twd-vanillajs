import { startRouter } from './router.js';

// Plain vanilla app: a tiny history router with two views (Home + Todos).
startRouter();

// TWD dev tooling. Loaded from the CDN (see the import map in index.html), only
// on localhost so it never ships to production. No build step required.
if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  const { initTWD } = await import('twd-js/bundled');

  // No bundler means no import.meta.glob, so the test-module map is built by
  // hand: a label pointing at a lazy dynamic import of each test file.
  initTWD(
    {
      './tests/helloWorld.twd.test.js': () => import('/tests/helloWorld.twd.test.js'),
      './tests/manageTodos.twd.test.js': () => import('/tests/manageTodos.twd.test.js'),
      './tests/todoList.twd.test.js': () => import('/tests/todoList.twd.test.js'),
    },
    {
      open: true,
      position: 'left',
      search: true, // filter box
      pace: true, // speed selector
      serviceWorker: true,
      serviceWorkerUrl: '/mock-sw.js',
    },
  );
}
