// prettier-ignore-start
let i_like         = 1;
let my_assignments = 2;
let sorted         = 3;
// prettier-ignore-end
let but_not    = 4;
let after      = 5;

function foo(x) {
  /* prettier-ignore-start */
  const a    = 1;
  const b    = 2;
  /* prettier-ignore-end */
  const c    = 3;

  const obj = {
    // prettier-ignore-start
    a:     1,
    bb:    2,
    // prettier-ignore-end
    ccc:   3,
  };

  switch (x) {
    case 1:
      // prettier-ignore-start
      bar(  1,   2  );
      baz(  3,   4  );
      // prettier-ignore-end
      qux(  5,   6  );
      break;
  }
}

class Example {
  // prettier-ignore-start
  a    = 1;
  bb   = 2;
  // prettier-ignore-end
  ccc  = 3;
}

// prettier-ignore-start
const styles = css`
  .a   {   color:   red;  }
`;
// prettier-ignore-end
const other = css`
  .b   {   color:   blue;  }
`;
