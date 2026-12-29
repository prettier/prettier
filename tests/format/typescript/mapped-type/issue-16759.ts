type NonHomomorphic = { [key in (keyof MyObject)]: boolean };
type Homomorphic = { [key in keyof MyObject]: boolean };
type DoubleParens = { [key in ((keyof MyObject))]: boolean };
type ParenthesizedOperand = { [key in keyof (A | B)]: boolean };
type BothParenthesized = { [key in (keyof (A | B))]: boolean };
type ParenthesizedSingleOperand = { [key in keyof (MyObject)]: boolean };
type BothSingleParenthesized = { [key in (keyof (MyObject))]: boolean };
type GenericNonHomomorphic<T> = { [K in (keyof T)]: boolean };
type WithAsClause = { [K in (keyof MyObject) as Exclude<K, "a">]: boolean };
type ParenInAsClause = { [K in T as (keyof U)]: boolean };
type ParenInTypeAnnotation = { [K in T]: (keyof U) };
type WithModifiers = { +readonly [K in (keyof T)]-?: boolean };
type KeyofTypeof = { [K in (keyof typeof obj)]: boolean };
type KeyofParenTypeof = { [K in keyof (typeof obj)]: boolean };
type UnionConstraint = { [K in (keyof T) | "a"]: boolean };
type CommentsInside = { [K in (/* a */ keyof T /* b */)]: boolean };
type CommentsOutside = { [K in /* a */ (keyof T) /* b */]: boolean };
type ParensInComments = { [K in /* ( */ keyof T /* ) */]: boolean };
type MultilineParens = {
  [K in (
    keyof T
  )]: boolean;
};
type TrailingLineComment = {
  [K in (
    keyof T // comment
  )]: boolean;
};
type ReadonlyOperator = { [K in (readonly string[])]: boolean };
type NestedMapped = { [K in (keyof { [P in (keyof T)]: boolean })]: boolean };
type LongConstraint = {
  [K in (keyof { alpha: string; beta: number; gamma: boolean; delta: symbol })]: boolean;
};
