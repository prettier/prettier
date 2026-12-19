// Exact #18121 issue
blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // @ts-expect-error
  .dayOfWeek;

blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // generic comment
  .dayOfWeek;

// Non-null assertions
a!
  // c
  .b;

a.b!
  // c
  .c;

a
  // c
  .b!;

a!
  // c
  .b();

a!
  // c
  [b];

class C extends a
  // c
  ?.b<T> {}

!blablablablablablablabla.hellohellohellohellohellohellohellohellohellohello
  // @ts-expect-error
  ?.dayOfWeek;

(a as Foo[])
  // c
  [b];

