function main(options: {
  a: number, b: number
}) {
  return null;
}

function singleLine(options: { a: number, b: number }) {
  return null;
}

function withComment(options: {
  // comment
}) {
  return null;
}

type Fn = ({
  a: number, b: number
}) => void;

type FnNamed = (options: {
  a: number, b: number
}) => void;

type FnExact = ({|
  a: number, b: number
|}) => void;
