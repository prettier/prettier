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

declare type A4 =
  // 1
  & // 2
  (
    // 3
    & // 4
    A
  );

type Cond1 = A extends /* 1 */ | /* 2 */ B ? /* 3 */ | /* 4 */ C : /* 5 */ | /* 6 */ D;
type Cond2 = A extends B ? | // 1
  C : | // 2
  D;

const cast1 = a as /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A);
const cast2 = a as | // 1
  A;
const cast3 = a satisfies /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A);
const cast4 = a satisfies | // 1
  A;

type NamedTuple = [a: /* 1 */ | /* 2 */ A, b: /* 3 */ | /* 4 */ B];

type TypeParams<A extends /* 1 */ | /* 2 */ B = /* 3 */ | /* 4 */ C> = A;

type Mapped1 = {
  [K in /* 1 */ | /* 2 */ keyof U as /* 3 */ | /* 4 */ string]: /* 5 */ | /* 6 */ A;
};
type Mapped2 = {
  [K in keyof U]: | // 1
    A;
};
type Mapped3 = {
  [K in keyof U]: // 1
    | A;
};

type Props = {
  prop1: /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A);
  prop2:
    /* 1 */ | /* 2 */ (
      /* 3 */ | /* 4 */ A
    );
  prop3: | // 1
    A;
  prop4: // 1
    | A;
  prop5: /* 1 */ | // 2
    A;
  prop6:
    // 1
    | // 2
    (
      // 3
      | // 4
      A
    );
};

type TypeArgs2 = Foo<
  A, | // 1
  B
>;
