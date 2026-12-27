({ foo = [] } = bar);

function f({ x }?) {}
function g([ x ]?) {}

const [first, // first
, /* third */,]: [X, Y, Z] = xs;

class C {
  method(@dec(1, 2) [/* skip */, value]: T) {}
}
