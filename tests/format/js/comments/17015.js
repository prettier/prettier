!(
  cond1 || // foo
  (
    cond2 // bar
    &&
    cond3 // baz
  )
);

!(
  cond1 || // foo
  (
    cond2 // bar
    &&
    cond3
  ) // outside
);

!(
  (
    cond2 // bar
    &&
    cond3 // baz
  ) ||
  cond4
);

const x =
  cond1 ||
  (
    cond2 // bar
    &&
    cond3 // baz
  );

if (
  cond1 ||
  (
    cond2 && // bar
    cond3 // baz
  )
) {}

foo(
  cond1 ||
    (
      cond2 && // bar
      cond3 // baz
    )
);
