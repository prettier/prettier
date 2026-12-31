// FunctionDeclaration
function a() /* Comment */
{}
function a2() /* Comment */
{ return 1; }
function a3(x) /* Comment */
{}
function a4(x) /* Comment */
{ return x; }

function a5()
/* Comment */
{}
function a6()
/* Comment */
{ return 1; }
function a7()
/* Comment */ { return 1; }
function a8() /*
Comment
*/
{}
function a9() /* c1 */ /* c2 */
{}
function a10() /* c1 */ // c2
{}

// Same-line remaining comments preserved outside block
function r1() /* Comment */ {}
function r2(x) /* Comment */ {}
function r3() /*
Comment */ {}

// Comments before ( preserved
function p1 /* Comment */() {}
function p2 /* Comment */
() {}
function p3 /* c1 */
() /* c2 */
{}

// Comments inside () preserved
function i1(/* Comment */) {}
function i2(/* Comment */
) {}
function i3(x /* Comment */
) {}

// FunctionExpression, export default, async generator
const f1 = function () /* Comment */
{};
const f2 = function named() /* Comment */
{ return 1; };
const f3 = function (s)
  /* Comment */ {
  foo();
};
export default function () /* Comment */
{}
async function* gen() /* Comment */
{}

// ObjectMethod
const obj = {
  m1() /* Comment */
  {},
  m2(x) /* Comment */
  { return x; },
  get g() /* Comment */
  { return 1; },
  set s(v) /* Comment */
  {},
  async *ag() /* Comment */
  {},
  r() /* Comment */ {},
};

// ClassDeclaration & ClassExpression
class C1 /* Comment */
{}
class C2 /* Comment */
{ x = 1; }
class C3
/* Comment */
{}
class C4 /* Comment */ {}
class C5 extends Base /* Comment */
{}
class C6 extends Base /* Comment */
{ x = 1; }
const CE1 = class /* Comment */
{};
const CE2 = class Named extends Base /* Comment */
{ x = 1; };
const CE3 = class /* Comment */ {};

// Class methods (including private methods)
class Methods {
  m() /* Comment */
  {}
  m2(x) /* Comment */
  { return x; }
  constructor() /* Comment */
  {}
  static sm() /* Comment */
  {}
  get g() /* Comment */
  { return 1; }
  set s(v) /* Comment */
  {}
  async *ag() /* Comment */
  {}
  #pm() /* Comment */
  {}
  #pm2(x) /* Comment */
  { return x; }
  #pmLine() // Comment
  {}
  r() /* Comment */ {}
  #pmRem() /* Comment */ {}
  #pmBefore /* Comment */() {}
  #pmInside(/* Comment */
  ) {}
}
