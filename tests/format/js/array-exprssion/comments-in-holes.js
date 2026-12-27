const values = [/* zero */, one /* one */, /* two */, /* three */ three];
const nested = [[a, /* b */, c], /* d */, e];
const last = [a, /* b */, /* end */];
const only = [,// end
];
const slots = [/* first */, // second
, /* third */, fourth];
const separate = [
  (a
  /* belongs to a */
  ), /* skipped */, (// belongs to b
  b)
];
const trailing = [x // x
, /* y */, z];
const ignored = [/* prettier-ignore */, f(  1,2 ), g(  3,4 )];
const directive = [f(  1,2 ) // prettier-ignore
, /* skipped */, g(  3,4 )];
