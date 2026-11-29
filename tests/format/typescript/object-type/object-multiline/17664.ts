function main(options:{
  a:number,b:number}) {
  return null
}

type Options = {
  a:number,b:number}

function singleLine(options: { a: number; b: number }) {
  return null;
}

function empty(options: {
}) {
  return null;
}

function withComment(options: {
  // comment
}) {
  return null;
}

function withReturnType(options: {
  a: number; b: number;
}): { c: number; d: number } {
  return null;
}

function withUnionReturn(options: {
  a: number; b: number;
}): A | B {
  return null;
}

function destructured({ a, b }: {
  a: number; b: number;
}) {
  return null;
}

const arrow = (options: {
  a: number; b: number;
}) => null;

type Fn = (options: {
  a: number; b: number;
}) => void;

interface I {
  method(options: {
    a: number; b: number;
  }): void;
}

class C {
  method(options: {
    a: number; b: number;
  }) {}
}
