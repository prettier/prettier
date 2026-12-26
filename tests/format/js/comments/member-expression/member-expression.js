// Exact #18121 repro with @ts-expect-error and generic comment texts
blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // @ts-expect-error
  .dayOfWeek;

blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // comment
  .dayOfWeek;

blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  /* block comment */
  .dayOfWeek;

blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  /**
   * Multiline JSDoc comment
   */
  .dayOfWeek;

// Short vs long member expressions
a
  // c
  .b;

longObj.longProp
  // c
  .prop;

// Chained member expressions
a.b
  // c
  .c;

a
  // c1
  .b
  // c2
  .c;

a
  // c1
  .b.c;

// Optional chaining
a
  // c
  ?.b;

(a?.b)
  // c
  .c;

// Assignments and initializers
a
  // c
  .b = 1;

a.b
  // c
  .c = 1;

const x1 = a
  // c
  .b;

const veryLongVariableNameForTestingMemberComment = veryLongObjectNameForTesting
  // c
  .b;

const x2 =
  // outer
  a
  // inner
  .b;

// new callees
new a
  // c
  .b();

new a.b
  // c
  .c();

// Container contexts
function returnMember() {
  return a
    // c
    .b;
}

call(
  // outer
  a
  // inner
  .b
);

const added = x + a
  // c
  .b;

(
  // outer
  a
).b;

// Multiple comments
a
  /* c1 */ /* c2 */
  .b;

a /* c1 */ /* c2 */ .b;

a
  // c1
  // c2
  .b;

a
  // c1

  // c2
  .b;

a
  // c

  .b;

a
  /* c1 */ // c2
  .b;

// Trailing comments vs own-line comments
a // c
  .b;

a /* c */
  .b;

a // c1
  // c2
  .b;

// Inline block comments
a /* c */ .b;

a.
  /* c */ b;

a
  ./* c */ b;

a
  /* c */ .b;

// Post-newline endOfLine comments
a
  // c1
  . // c2
  b;

a
  /* c1 */ . // c2
  b;

a
  /* c1 */ . /* c2 */
  b;

a
  // c1
  ?. // c2
  b;

a
  // c1
  . /* c2 */ b;

a
  /* c1 */ . /* c2 */ b;

(
  a
  // c1
) // c2
  .b;

a. // c
  b;

// Unary expressions and class extends
!a
  // c
  ?.b;

!a
  // c
  ?.[b + 1];

!a?.b
  // c
  .c;

!a
  // c
  .b;

!a
  // c
  .b.c;

!blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // @ts-expect-error
  ?.dayOfWeek;

typeof a
  // c
  ?.b;

void a
  // c
  ?.b;

delete a
  // c
  ?.b;

+a
  // c
  ?.b;

-a
  // c
  ?.b;

~a
  // c
  ?.b;

C = class extends a
  // c
  ?.b {};

class D extends a
  // c
  ?.b {}

// Leading blank line preservation
a

  // c
  .b;

a // c1

  // c2
  .b;

