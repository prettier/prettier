// https://github.com/prettier/prettier/issues/1207
a = {
  b: (
    // Comment
    c
  ) ? d : e,
};

const x = (
  // c
  a
) ? b : c;

a = {
  b: (
    // c
    a
  ) && d,
};

a = {
  b: (
    // c
    a
  ) + d,
};

a = {
  b: (
    // c
    a ? b : c
  ) ? d : e,
};

a = {
  b: ((
    // c
    a
  ) ? b : c) ? d : e,
};
