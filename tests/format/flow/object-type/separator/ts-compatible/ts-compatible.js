type SingleLine = { a: string; b: number };

type SingleLineOne = { a: string };

type MultiLine = {
  a: string;
  b: number;
};

type MultiLineOne = {
  a: string;
};

type AllMembers = {
  prop: string;
  method(): void;
  [key: string]: number;
  (x: number): string;
};

type TrailingLineComment = {
  a: string; // trailing line comment
  b: number;
};

function hugged(x: { a: string; b: number }): void {}

function huggedLong(x: {
  veryLongPropertyNameOne: VeryLongTypeNameOne;
  veryLongPropertyNameTwo: VeryLongTypeNameTwo;
}): void {}
