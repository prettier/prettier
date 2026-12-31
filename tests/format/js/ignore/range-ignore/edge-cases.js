// Unmatched end comment has no effect
// prettier-ignore-end
const a   = 1;

// Nested range ignore comments
// prettier-ignore-start
function outer  () {
  should.
    this . get . formatted?.()

  // prettier-ignore-start
  this .
    wont. get . formatted ()
  // prettier-ignore-end

  should.
    this . get . formatted?.()
}
// prettier-ignore-end

// Unmatched outer start with matched inner range
// prettier-ignore-start
const b   = 2;
// prettier-ignore-start
const c   = 3; // trailing comment
/* comment between ignored statements */
const d   = 4;
// prettier-ignore-end
const e   = 5;

// Empty range
// prettier-ignore-start
// prettier-ignore-end

// Comment-only range
// prettier-ignore-start
// keep this comment
// prettier-ignore-end

// Same-line block comments
/* prettier-ignore-start */ const f   = 6; const g   = 7; /* prettier-ignore-end */
const h   = 8;

// Unmatched start comment at end of file has no effect
// prettier-ignore-start
const i   = 9;
