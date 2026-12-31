// prettier-ignore
type A1 = string;

// prettier-ignore
type A2 = string

/* prettier-ignore-start */
type B1 = string;
type B2 = string
/* prettier-ignore-end */

type C1 = string;
type C2 = string

interface Foo {
  // prettier-ignore-start
  a:     string;
  bb:    number;
  // prettier-ignore-end
  ccc:   boolean;
}

enum Color {
  // prettier-ignore-start
  Red   = 1,
  Green = 2,
  // prettier-ignore-end
  Blue  = 3,
}

namespace Ns {
  // prettier-ignore-start
  export const a   = 1;
  export const b   = 2;
  // prettier-ignore-end
  export const c   = 3;
}
