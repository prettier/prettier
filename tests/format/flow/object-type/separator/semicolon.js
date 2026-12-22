type SingleLine = { a: string; b: number };

type SingleLineTrailing = { a: string; };

type MultiLine = {
  a: string;
  b: number;
};

type MultiLineSingle = {
  a: string;
};

type LongLine = { veryLongPropertyNameOne: VeryLongTypeNameOne; veryLongPropertyNameTwo: VeryLongTypeNameTwo };

type ExactSingleLine = {| a: string; b: number |};

type ExactMultiLine = {|
  a: string;
  b: number;
|};

type InexactSingleLine = { a: string; ... };

type InexactMultiLine = {
  a: string;
  b: number;
  ...
};

type WithSpread = {
  ...Base;
  a: string;
  ...
};

type AllMembers = {
  prop: string;
  method(): void;
  [key: string]: number;
  (x: number): string;
  [[slot]]: boolean;
};

type InterfaceTypeSingle = interface { a: string; b: number };

type InterfaceTypeMulti = interface {
  a: string;
  b: number;
};

type Nested = {
  semi: { a: string; b: number };
  comma: { a: string, b: number };
};

type WithComments = {
  a: string; // trailing line comment
  b: number; /* trailing block comment */
  // before inexact
  ...
};

type WithIgnore = {
  // prettier-ignore
  a:   string;
  b: number;
};
