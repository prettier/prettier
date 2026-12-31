// Original #1209 reproduction
<div
  radiusEditorHelpTextAlignment=
    // $FlowFixMe found when converting React.createClass to ES6
    {this.props.radiusEditorHelpTextAlignment}
/>;

// ownLine / endOfLine line & block comments between `=` and various values
<div
  attr=
  // line comment
  {expr}
/>;

<div
  attr= // line comment
  {expr}
/>;

<div
  attr=
  /* block comment */
  {expr}
/>;

<div
  attr= /* block comment */
  {expr}
/>;

<div
  attr=
  // line comment
  {{}}
/>;

<div
  attr= /* block comment */
  {{}}
/>;

<div
  attr=
  // line comment
  "str"
/>;

<div
  attr= /* block comment */
  "str"
/>;

// Comments before `=`
<div
  attr // c
  ={expr}
/>;

<div
  attr
  /* c */
  ="str"
/>;

// Same-line remaining comments
<div attr=/* c */{expr} />;

<div attr /* c */="str" />;

// Closure typecast JSDoc comment
<div
  attr=
  /** @type {string} */
  "foo"
/>;

// Multiple comments
<div
  attr=/* c1 */ /* c2 */
  "foo"
/>;

<div
  attr=/* c1 */
  /* c2 */ "foo"
/>;

// JSXNamespacedName
<div
  ns:attr=
  // c
  "foo"
/>;

// prettier-ignore inside JSXAttribute
<div
  attr=
  // prettier-ignore
  {expr}
/>;

<div
  attr=
  // prettier-ignore
  {a+b}
/>;
