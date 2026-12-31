const x1 =
  true &&
  (
    true || true
    // X
  );

const x2 =
  a ||
  (
    b && c
    // X
  );

const x3 = a && (b || c /* X */);

const x4 =
  a &&
  (
    b || c // X
  );

const x5 =
  a &&
  (
    b || c
    // inside
  ); // outside

const x6 =
  a *
  (
    b + c
    // X
  );

const x7 =
  a &&
  (
    b || c
    // X1
    // X2
  );

function f() {
  return (
    a &&
    (
      b || c
      // X
    )
  );
}

if (
  a &&
  (
    b || c
    // X
  )
) {
}

const x8 =
  (
    a || b // I
  ) /* O */ &&
  c;

const x9 =
  a &&
  (
    b || c // I
  ) /* O */ +
    d;
