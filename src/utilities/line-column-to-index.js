// Super inefficient, needs to be cached.
function lineColumnToIndex(lineColumn, text) {
  let index = 0;
  for (let i = 0; i < lineColumn.line - 1; ++i) {
    const newlineIndex = text.indexOf("\n", index);
    if (newlineIndex === -1) {
      return text.length;
    }
    index = newlineIndex + 1;
  }
  return index + lineColumn.column;
}

export default lineColumnToIndex;
