// @flow

type A = B extends T ? // comment
  foo : bar;

type A = B extends T ? /* comment */
  foo : bar;

type A = B extends // comment
  T ? foo : bar;

type A = B extends T // comment
  ? foo : bar;

type A = B extends T ? foo : // comment
  bar;

type A = B extends T ? foo : /* comment */
  bar;
