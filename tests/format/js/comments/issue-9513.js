async function f() {
  try {
    defaultAuthor = ( // $FlowFixMe
      await spawn("git", ["config", "user.name"], { maxBuffer: 1024 })
    ).stdout
      .toString("utf8")
      .trim();
  } catch (error) {}
}

x = ( // c
  a + b
).c;

x = ( // c
  a
).b(1, 2);

x = (
  // c
  a + b
).c;

x = (
  /* c */
  a + b
).c;

x = ( /* c */
  a + b
).c;

x = (
  /*
   * c
   */
  a + b
).c;

async function g() {
  const x = ( // c
    await a
  ).b;
}

async function h() {
  const obj = {
    longPropertyName: ( // c
      await a
    ).b,
  };
}

class C {
  prop = ( // c
    a + b
  ).c;
}

const cond = ( // c
  veryLongConditionExpressionName
)
  ? veryLongConsequentExpressionName
  : veryLongAlternateExpressionName;

const tagged = ( // c
  a + b
)`foo`;

const taggedFn = (
  // c
  () => {}
)`foo`;

// Preservation cases
const memberChain = a
  // c
  .b()
  .c();

const iife = (
  // c
  () => {}
)();

const innerParens = (
  a +
  (
    // c
    b
  )
)
  .toString()
  .trim();

async function k() {
  x = // c
    (await a).b;
}
