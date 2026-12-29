export function renderHello(main) {
  main.innerHTML = `
    <h1>Welcome to TWD</h1>
    <p class="lead">
      This app is HTML, CSS and JavaScript modules, served as they are written.
      There is no framework, no bundler and no build step.
    </p>
    <section class="box" data-tag="button" aria-label="Counter">
      <button type="button" class="primary"></button>
      <p>A click listener and a variable. That is all the state it needs.</p>
    </section>
    <section class="box" data-tag="dl" aria-labelledby="platform-title">
      <h2 id="platform-title">What the platform does here</h2>
      <dl>
        <dt><a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/script/type/importmap">Import maps</a></dt>
        <dd>Load TWD from a CDN by name</dd>
        <dt><a href="https://developer.mozilla.org/en-US/docs/Web/API/History_API">History API</a></dt>
        <dd>Change page without a router library</dd>
        <dt><a href="https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation">Constraint validation</a></dt>
        <dd>Check the todo form before it is sent</dd>
        <dt><a href="https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API">Service workers</a></dt>
        <dd>Answer requests with mocks during a test</dd>
      </dl>
    </section>
  `;

  let count = 0;
  const button = main.querySelector('button');
  button.textContent = `Count is ${count}`;
  button.addEventListener('click', () => {
    count += 1;
    button.textContent = `Count is ${count}`;
  });
}
