type SingleLine = { a: string, b: number };

type SingleLineTrailing = { a: string, };

type MultiLine = {
  a: string,
  b: number,
};

type MultiLineSingle = {
  a: string,
};

type ExactSingleLine = {| a: string, b: number |};

type ExactMultiLine = {|
  a: string,
  b: number,
|};

type InexactSingleLine = { a: string, ... };

type InexactMultiLine = {
  a: string,
  b: number,
  ...
};

type InterfaceTypeSingle = interface { a: string, b: number };

type InterfaceTypeMulti = interface {
  a: string,
  b: number,
};

type Nested = {
  semi: { a: string; b: number },
  comma: { a: string, b: number },
};
