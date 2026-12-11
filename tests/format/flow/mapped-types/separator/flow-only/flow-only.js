type MultiLineComma<T> = {
  [K in keyof T]: T[K],
};

type ExactMultiLine<T> = {|
  [K in keyof T]: T[K],
|};

type InexactSingleLine<T> = { [K in keyof T]: T[K], ... };

type InexactMultiLine<T> = {
  [K in keyof T]: T[K],
  ...
};

type NonLastSingleLine<T> = { [K in keyof T]: T[K], prop: number };

type NonLastMultiLine<T> = {
  [K in keyof T]: T[K],
  prop: number,
};
