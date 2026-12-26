// https://github.com/prettier/prettier/issues/14655

type A1 =
  /* 1 */ | /* 2 */ (
    /* 3 */ | /* 4 */ A
  );

type A2 =
  /* 1 */ & /* 2 */ (
    /* 3 */ & /* 4 */ A
  );

type A3 =
  // 1
  | // 2
  (
    // 3
    | // 4
    A
  );

type A4 =
  // 1
  & // 2
  (
    // 3
    & // 4
    A
  );

type TypeParamDefault1<T = Default> /* before */ = /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ T);
type TypeParamDefault2<T = Default> /* before */ = T;
type TypeParamDefault3<T = Default> = /* 1 */ | // 2
  T;
type TypeParamDefault4<T = Default>
  // before
  = /* 1 */ | /* 2 */ T;

const v1: /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A) = 1;
const v2:
  /* 1 */ | /* 2 */ (
    /* 3 */ | /* 4 */ A
  ) = 1;
const v3: | // 1
  A = 1;
const v4:
  // 1
  | // 2
  (
    // 3
    | // 4
    A
  ) = 1;

function f1(x: /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A)): /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ B) {}
function f2(
  x:
    // 1
    | // 2
    (
      // 3
      | // 4
      A
    ),
):
  // 1
  | // 2
  (
    // 3
    | // 4
    B
  ) {}
type Fn1 = (x: /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ A)) => /* 1 */ | /* 2 */ (/* 3 */ | /* 4 */ B);

type Tuple1 = [/* 1 */ | /* 2 */ A, /* 3 */ | /* 4 */ B];
type Tuple2 = [
  A, | // 1
  B,
];
type Tuple3 = [
  A, // 1
  | B,
];

type TypeArgs1 = Foo</* 1 */ | /* 2 */ A, /* 3 */ | /* 4 */ B>;

type Nested1 = A | (/* 1 */ | /* 2 */ B);
type Nested2 = A & (/* 1 */ & /* 2 */ B);
type Nested3 = A | /* 1 */ & /* 2 */ B;
type Nested4 = A & (| // 1
  B);
type Nested5 = A | /* 1 */ (| B);
type Nested6 = A /* 1 */ | (| B);

type Long1 =
  /* 1 */ | /* 2 */ (
    /* 3 */ | /* 4 */ LongTypeNameAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | LongTypeNameBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB
  );
type Long2 = /* 1 */ (
  // line
  | LongTypeNameAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA
  | LongTypeNameBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB
);
type Long3 = X & /* 1 */ (LongTypeNameAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA | LongTypeNameBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB);
