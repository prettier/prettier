const inlineCommentAfter = (
  <table>
    <tr>
      <td>first</td>

      <td>second</td> {/* keep empty lines */}

      <td>third</td>
    </tr>
    <tr>
      <td>first</td>

      {/* this works */}
      <td>second</td>

      <td>third</td>
    </tr>
  </table>
);

const inlineCommentBefore = (
  <tr>
    <td>first</td>

    {/* c */} <td>second</td>

    <td>third</td>
  </tr>
);

const multipleInlineComments = (
  <div>
    <span>a</span>

    {/* c1 */} {/* c2 */}

    <span>b</span>
  </div>
);

const inlineElementsSpace = (
  <div>
    <span>a</span> <span>b</span>

    <span>c</span>
  </div>
);

const fragmentWithInlineComment = (
  <>
    <td>first</td>

    <td>second</td> {/* c */}

    <td>third</td>
  </>
);
