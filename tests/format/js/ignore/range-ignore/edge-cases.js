// Unmatched end comment has no effect
// prettier-ignore-end
const a   = 1;

// Nested start comments keep outer range until first end
// prettier-ignore-start
// prettier-ignore-start
const b   = 2; // trailing comment
/* comment between ignored statements */
const c   = 3;
// prettier-ignore-end
const d   = 4;

// Empty range
// prettier-ignore-start
// prettier-ignore-end

// Comment-only range
// prettier-ignore-start
// keep this comment
// prettier-ignore-end

// Same-line block comments
/* prettier-ignore-start */ const e   = 5; const f   = 6; /* prettier-ignore-end */
const g   = 7;

// Unmatched start comment at end of file has no effect
// prettier-ignore-start
const h   = 8;
