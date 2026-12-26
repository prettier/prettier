!(
  cond1 || // foo
  (
    cond2 // bar
    &&
    cond3 // baz
  )
);

const result = a && (b || c /* note */ // inside
); // outside
