type A = { x: number }
  // comment
  & { y: string };

type B = {
  // a
}
  // comment
  & {
    // b
  } & {
    // c
  };

type C = D
  // comment 1
  & /* comment 2 */ E;

type F = G & /** @type {X} */
  H;

type I = J
  /* comment 1 */ /* comment 2 */
  & K;

type L = M
  /* comment */ /* prettier-ignore */
  & {   x:   number   };
