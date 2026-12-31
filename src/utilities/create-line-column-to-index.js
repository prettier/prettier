/**
Create a function that converts positions in `text` to indexes.

The line starts are collected once, on first use, so converting many positions
in the same text doesn't search for line breaks from the beginning every time.

@param {string} text
@returns {(position: { line: number, column: number }) => number}
*/
function createLineColumnToIndex(text) {
  /** @type {number[] | undefined} */
  let lineStarts;

  return ({ line, column }) => {
    lineStarts ??= getLineStarts(text);
    return lineStarts[line - 1] + column;
  };
}

function getLineStarts(text) {
  const lineStarts = [0];
  let index = text.indexOf("\n");
  while (index !== -1) {
    lineStarts.push(index + 1);
    index = text.indexOf("\n", index + 1);
  }
  return lineStarts;
}

export default createLineColumnToIndex;
