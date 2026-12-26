test ? // comment
  foo
  : bar;

test ? /* comment */
  foo
  : bar;

test ? /* c1
c2 */
  foo : bar;

test ? /* comment */ foo : bar;

test // comment
  ? foo : bar;

(test // comment
) ? foo : bar;

(test) ? // comment
  foo : bar;

test /* why? */ // comment
  ? foo : bar;

test ? foo : // comment
  bar;

test ? foo : /* comment */
  bar;

test ? foo : /* c1
c2 */
  bar;

test ? foo : /* comment */ bar;

test ? foo // comment
  : bar;

a ? // c1
  b ? // c2
    c : d : e;

test ? // comment
  {
    a: 1,
    b: 2,
  }
  : bar;

test ? // comment
  foo(
    firstArgument,
    secondArgument,
  )
  : bar;

test ? // comment
  (
    foo +
    bar
  )
  : baz;
