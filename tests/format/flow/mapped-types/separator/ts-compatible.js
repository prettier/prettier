type SingleLine<T> = { [K in keyof T]: T[K] };

type MultiLine<T> = {
  [K in keyof T]: T[K];
};

type TrailingLineComment<T> = {
  [K in keyof T]: T[K]; // trailing line comment
};

type TrailingBlockComment<T> = {
  [K in keyof T]: T[K]; /* trailing block comment */
};

type ParenthesizedTrailingBlockComment<T> = {
  [K in keyof T]: (T[K] /* trailing block comment */);
};
