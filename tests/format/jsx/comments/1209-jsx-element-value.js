// ownLine / endOfLine line & block comments between `=` and JSX element / fragment values
<div
  attr=
  // line comment
  <Child />
/>;

<div
  attr= /* block comment */
  <Child />
/>;

<div
  attr=
  // line comment
  <Child>
    text
  </Child>
/>;

<div
  attr= /* block comment */
  <Child>
    text
  </Child>
/>;

<div
  attr=
  // line comment
  <></>
/>;

<div
  attr= /* block comment */
  <></>
/>;
