# TWD Project Patterns

## Project Configuration

- **Framework**: Vanilla JS (no bundler, static files served by `sirv`, non-Vite)
- **Base path**: /
- **Dev server port**: 3000
- **App URL**: http://localhost:3000
- **Dev command**: npm run dev
- **Default branch**: main
- **Entry point**: public/src/main.js (manual `initTWD` block, only on `localhost`)
- **Public folder**: public (the whole app is served from it)
- **Closing run**: full suite
- **Test lint**: npm run lint:twd

`twd-js` is not an npm dependency: `public/index.html` loads it from esm.sh through an
import map (`twd-js`, `twd-js/runner`, `twd-js/bundled`). Tests live in
`public/tests/*.twd.test.js` and must be registered by hand in the `initTWD({...})` map in
`public/src/main.js`: there is no `import.meta.glob`. Mocks are JS modules in
`public/tests/mocks/`, not JSON.

`public/mock-sw.js` is committed and must match the version in the import map.
Refresh it with `npx twd-js@<version> init public`.

### Runner Commands

twd-cli drives its own headless browser and starts the app with `npm run start:ci` (`webServer` in `twd.config.json`), which serves a copy of `public/` instrumented for coverage from `.instrumented/`. A server that is already up on port 3000 is used and left running, without coverage. Every request is mocked, so json-server is not needed.

```bash
# Run all tests
npm run test:ci

# Run specific tests by name (matches "suite > test", case-insensitive; repeatable)
npx twd-cli run --test "should display the todo list"
npx twd-cli run --test "should create" --test "should delete"

# Only the tests this branch added or changed
npx twd-cli run --changed-since origin/main

# Record a run to video (one clip per matched test, needs ffmpeg)
npx twd-cli run --record --test "should display the todo list"
```

Every run writes `.twd/report/`: `run.json` (the result), `summary.md` and `index.html`. The folder is replaced on each run.

## Standard Imports

```javascript
import { twd, userEvent, screenDom, expect } from 'twd-js';
import { describe, it, beforeEach, afterEach } from 'twd-js/runner';
```

## Visit Paths

```javascript
await twd.visit('/');
await twd.visit('/todos');
await twd.visit('/manage');
```

The router (`public/src/router.js`) listens to `popstate`, which `twd.visit()` dispatches, and creates the view again on every navigation, even to the same path. No state reset is needed between tests.

## Standard beforeEach / afterEach

```javascript
beforeEach(() => {
  twd.clearRequestMockRules();
});

afterEach(() => {
  twd.clearRequestMockRules();
});
```

## API Service Types

Service/API client is located in: `public/src/api`

Read files in this folder to understand endpoint URLs and response shapes when writing mock data.
The fetch client points at `http://localhost:3001/api` (json-server, `npm run serve`).

The view loads the list again after a create or a delete: mock `GET /api/todos` with the new list before that action.

The Manage page sends its search, filter and sort in the query string (`?q=&priority=&_sort=&_order=`). A string mock URL can include the start of it, such as `/api/todos?q=release`. The search waits 300 ms: check the number of requests with `twd.waitFor(() => expect(twd.getRequestCount(alias)).to.equal(n))`.

Upload files with `userEvent.upload(input, new File([text], 'todos.csv', { type: 'text/csv' }))`.

## Native validation

The todo form relies on `required`. The browser's message is not in the DOM: check `input.validity` and that no request was sent.

## Contract Validation

`twd.config.json` validates mocks under `/api` against `contracts/todos-3.0.json` in strict `error` mode: a mock response that does not match the spec fails the run.
