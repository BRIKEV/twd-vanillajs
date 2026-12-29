# TWD + vanilla JavaScript: a mini tutorial

A small todo app in plain HTML, CSS and JavaScript, tested with [TWD (Test While Developing)](https://twd.dev/). It has **no framework, no bundler and no build step**, and TWD is loaded from a CDN. Use it to see what TWD gives you, one step at a time.

![TWD sidebar next to a vanilla JavaScript todo app with no bundler: a test fixes the errors of a CSV file and imports its todos, and then all eleven tests pass](docs/twd-sidebar.gif)

Those are real tests, clicking through the real app in the browser. No backend is running: TWD mocks every request.

| Step | What you get |
|---|---|
| [1. Set up TWD without a bundler](#1-set-up-twd-without-a-bundler) | An import map, one function call and one static file |
| [2. Watch tests in the browser](#2-watch-tests-in-the-browser) | A sidebar next to your app that runs tests while you code |
| [3. Read a test](#3-read-a-test) | Mock the API, use the page, check the result |
| [4. Run them headlessly](#4-run-them-headlessly) | The same tests in the terminal, ready for CI |
| [5. Contract testing](#5-contract-testing) | Mocks that cannot drift from your OpenAPI spec |
| [6. Code coverage](#6-code-coverage) | Which lines your tests never reach |
| [7. Video of a test](#7-video-of-a-test) | A clip for whoever reviews your pull request |
| [8. All of it in CI](#8-all-of-it-in-ci) | Two short GitHub Actions workflows |

## Start

```sh
npm install
npm run dev
```

Open <http://localhost:3000>. The TWD sidebar is on the left.

The npm packages are only tools: a static file server, a JSON Server and the test runner. The app itself has no dependencies.

You don't need an API to run the tests. To use the app by hand, run `npm run serve:dev` instead: it also starts a JSON Server on port 3001.

## 1. Set up TWD without a bundler

There is no `npm install twd-js` and no plugin here. It takes three pieces.

**An import map** in [`public/index.html`](public/index.html), so the browser knows where to find `twd-js`:

```html
<script type="importmap">
  {
    "imports": {
      "twd-js": "https://esm.sh/twd-js@1.19.0",
      "twd-js/runner": "https://esm.sh/twd-js@1.19.0/runner",
      "twd-js/bundled": "https://esm.sh/twd-js@1.19.0/bundled"
    }
  }
</script>
```

**A call to `initTWD`** in [`public/src/main.js`](public/src/main.js). It runs only on `localhost`, so nobody else downloads TWD. Without a bundler there is no `import.meta.glob` to find the tests, so each new test file is added to this list by hand:

```js
const { initTWD } = await import('twd-js/bundled');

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
```

**The service worker** that answers the mocked requests, in [`public/mock-sw.js`](public/mock-sw.js). A browser only registers a service worker from the same origin as the page, so this file cannot come from the CDN. It is committed to the repo.

To upgrade TWD, change the version in the import map and create the service worker again with the same version:

```sh
npx twd-js@1.19.0 init public
```

More: [TWD without Vite](https://twd.dev/frameworks#without-vite).

## 2. Watch tests in the browser

In the sidebar:

- Press **Run All**, or the play button next to one test.
- Set **Speed** to 300 or 600 ms to follow each step.
- Click through the log of a test to see every query, event and assertion.

Now edit [`public/tests/todoList.twd.test.js`](public/tests/todoList.twd.test.js), save and reload the page. There is no hot reload, because nothing sits between your files and the browser.

## 3. Read a test

Most tests have three parts: mock, act and check. This is a shorter version of one in `todoList.twd.test.js`:

```js
it('should delete a todo', async () => {
  // 1. Mock the API, always before the visit
  await twd.mockRequest('getTodoList', {
    method: 'GET',
    url: '/api/todos',
    response: todoListMock,
    status: 200,
  });
  await twd.mockRequest('deleteTodo', {
    method: 'DELETE',
    url: '/api/todos/1',
    response: {},
    status: 200,
  });

  // 2. Use the page as a person would
  await twd.visit('/todos');
  const deleteButtons = await screenDom.findAllByRole('button', { name: 'Delete' });
  await userEvent.click(deleteButtons[0]);

  // 3. Check what happened
  await twd.waitForRequest('deleteTodo');
});
```

The queries come from [Testing Library](https://testing-library.com/docs/queries/about/), so they find elements by role, label or text.

A few things to know when there is no framework:

- **Navigation.** `twd.visit` changes the URL with the History API and sends a `popstate` event. The router in [`public/src/router.js`](public/src/router.js) listens to it and creates the view again, even when the path is the same. Every visit starts fresh, so there is no state to reset between tests.
- **Mocks are JavaScript modules**, not JSON files, because the browser imports them directly. See [`public/tests/mocks/todoList.js`](public/tests/mocks/todoList.js).
- **Native form validation is real.** The form uses `required`, and the browser stops the submit. It draws its message outside the page, so no query can find it. Check the field instead:

  ```js
  await userEvent.click(await screenDom.findByRole('button', { name: 'Create Todo' }));
  expect(screenDom.getByLabelText('Title').validity.valueMissing).to.equal(true);
  ```

- **Files need no fixture on disk.** The Manage page imports todos from a CSV file, and its tests create that file in memory:

  ```js
  const file = new File(['name,when\nLearn TWD,2024-12-20'], 'todos.csv', { type: 'text/csv' });
  await userEvent.upload(await screenDom.findByLabelText('Import a CSV file'), file);
  await screenDom.findByText('The file needs these columns: title, description, date.');
  ```

![Manage page of the vanilla JavaScript app during a TWD test: a CSV preview marks two rows with errors, the test fixes them, and three todos are imported into the table](docs/csv-import.gif)

To try the import by hand, run `npm run serve:dev` and choose [`data/todos.csv`](data/todos.csv). It has errors on purpose.

The tests are not tied to vanilla JavaScript: they only know about the page and its requests.

More: [writing tests](https://twd.dev/writing-tests) and [API mocking](https://twd.dev/api-mocking).

## 4. Run them headlessly

```sh
npm run test:ci
```

[`twd-cli`](https://twd.dev/ci-execution) starts the static server, runs the tests in headless Chrome and stops the server. It writes a report to `.twd/report/index.html`. The browser still loads TWD from the CDN, so this needs an internet connection.

Some useful options:

```sh
# Only the tests whose name matches
npx twd-cli run --test "create a todo"

# Look for flaky tests: slow down the CPU and repeat
npx twd-cli run --cpu-throttle 6 --repeat 5
```

Lint the tests in seconds, without a browser:

```sh
npm run lint:twd
```

`twd-cli --changed-since` finds test files by the name `*.twd.test.*`, which is why the tests here use it.

## 5. Contract testing

A mock can be wrong and the test still passes. To avoid that, `twd-cli` checks every mock against [`contracts/todos-3.0.json`](contracts/todos-3.0.json), the OpenAPI spec of the API.

Try it. In [`public/tests/mocks/todoList.js`](public/tests/mocks/todoList.js), add a field to the first todo that the API does not have:

```diff
  id: '1',
+ rocket: true,
  title: 'Learn TWD',
```

Run `npm run test:ci` again. The tests still pass, but the run now fails, with an entry like this one for each test that uses the mock:

```
MOCK ✗ GET /todos (200) — mock "getTodoList" — in "Todo List Page > should display the todo list"
  → response[0].rocket: unexpected property "rocket"
```

The setup is in [`twd.config.json`](twd.config.json):

```json
"contracts": [
  {
    "source": "./contracts/todos-3.0.json",
    "baseUrl": "/api",
    "mode": "error",
    "strict": true
  }
]
```

More: [contract testing](https://twd.dev/contract-testing).

## 6. Code coverage

`npm run test:ci` also collects coverage. Print it, or open it as a page:

```sh
npm run collect:coverage:text
npm run collect:coverage:html   # then open coverage/index.html
```

Coverage needs counters in the code, which a bundler plugin would normally add. Here `npm run start:ci` uses `nyc instrument` to write a copy of `public/` with the counters to `.instrumented/`, and serves that copy. It is only for test runs: `npm run dev` and `npm start` serve your files untouched.

If `npm run dev` is still running, stop it first. `twd-cli` would use that server, which has no counters.

More: [coverage](https://twd.dev/coverage).

## 7. Video of a test

```sh
npx twd-cli run --record --test "create a todo"
```

This needs [ffmpeg](https://ffmpeg.org/) 8 or later. You get one clip per test in `.twd/report/recordings/`, without the sidebar.

In a pull request, add the `record` label. The recording workflow then records the tests the branch added and comments a link to the videos. See it in [#1](https://github.com/BRIKEV/twd-vanillajs/pull/1).

The size and speed of the clips are under `record` in `twd.config.json`.

More: [recording](https://twd.dev/recording).

## 8. All of it in CI

| Workflow | When it runs | What it does |
|---|---|---|
| [`ci.yml`](.github/workflows/ci.yml) | Pushes and pull requests to `main` | Lints and runs the tests, comments the contract report on the pull request and prints the coverage |
| [`twd-record.yml`](.github/workflows/twd-record.yml) | A pull request gets the `record` label | Records the tests the branch added and comments a link to the videos |

## Project structure

```
contracts/               # OpenAPI spec the mocks are checked against
data/                    # Data and routes for the JSON Server, and a CSV file to import
public/                  # The whole app, served as it is
├── index.html           # Import map that loads TWD from the CDN
├── mock-sw.js           # TWD's service worker
├── src/
│   ├── api/             # API client
│   ├── views/           # Home, Todos and Manage views, and the CSV import
│   ├── csv.js           # Reads and checks a CSV file
│   ├── main.js          # Starts the app, and TWD on localhost
│   ├── router.js        # Small History API router
│   └── styles.css       # Styles
└── tests/               # TWD tests and their mocks
twd.config.json          # twd-cli: server, contracts, coverage and recording
```

## Other commands

| Command | What it does |
|---|---|
| `npm start` | Serves the app without the development mode of the static server |
| `npm run serve` | Starts only the JSON Server |

## Learn more

- [TWD documentation](https://twd.dev/)
- [MDN Web Docs](https://developer.mozilla.org/)
- The same idea with a framework: [VanJS](https://github.com/BRIKEV/twd-vanjs-example), [Hybrids](https://github.com/BRIKEV/twd-hybrids-example), [Vue](https://github.com/BRIKEV/twd-vue-example) and [Solid](https://github.com/BRIKEV/twd-solid-example)
