// https://github.com/prettier/prettier/issues/14655

declare type A1 =
  /* 1 */ | /* 2 */ (
    /* 3 */ | /* 4 */ A
  );

declare type A2 =
  /* 1 */ & /* 2 */ (
    /* 3 */ & /* 4 */ A
  );

declare type A3 =
  // 1
  | // 2
  (
    // 3
    | // 4
    A
  );

declare type A4<T = Default> /* before */ = /* 1 */ | /* 2 */ T;

declare type A5 = // comment
  | A
  | B;

opaque type B1 =
  /* 1 */ | /* 2 */ (
    /* 3 */ | /* 4 */ A
  );

opaque type B2 =
  /* 1 */ & /* 2 */ (
    /* 3 */ & /* 4 */ A
  );

opaque type B3 =
  // 1
  | // 2
  (
    // 3
    | // 4
    A
  );

opaque type B4: /* 1 */ | /* 2 */ S = /* 3 */ | /* 4 */ A;
opaque type B5: | // 1
  S = | // 2
  A;
declare opaque type B6: /* 1 */ | /* 2 */ S;
declare opaque type B7: | // 1
  S;

type Indexer = {
  [key: /* 1 */ | /* 2 */ string]: /* 3 */ | /* 4 */ A,
};
type Indexer2 = {
  [key: string]: | // 1
    A,
};
type Indexer3 = {
  [key: string]: // 1
    | A,
};

type Slot = {
  [[slot]]: | // 1
    A,
};

type TypeParams<A: /* 1 */ | /* 2 */ B = /* 3 */ | /* 4 */ C> = A;

interface I {
  m(x: /* 1 */ | /* 2 */ A): /* 3 */ | /* 4 */ B;
}

type Props = {
  prop1: /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A),
  prop2:
    /* 1 */ | /* 2 */ (
      /* 3 */ | /* 4 */ A
    ),
  prop3: | // 1
    A,
  prop4: // 1
    | A,
  prop5: /* 1 */ | // 2
    A,
  prop6:
    // 1
    | // 2
    (
      // 3
      | // 4
      A
    ),
};

type TypeArgs2 = Foo<
  A, | // 1
  B
>;
