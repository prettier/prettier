(
  // comment
  a + b
).toFixed(2);

(
  // comment
  veryLongIdentifierAlpha || veryLongIdentifierBeta || veryLongIdentifierGamma || veryLongIdentifierDelta
).toFixed(2);

(
  // comment
  a + b
).toFixed(2).toString();

const x1 = (
  // comment
  a + b
) * c;

async function f() {
  await (
    // comment
    a || b
  );
}

new (
  // comment
  a || b
)();

a ?? /* outer */ (b || c);

bar(
  // outer
  (
    // inner
    a, b
  ),
);
