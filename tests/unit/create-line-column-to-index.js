import createLineColumnToIndex from "../../src/utilities/create-line-column-to-index.js";

test("createLineColumnToIndex", () => {
  const text = "\nfirst\n\n  second\r\nthird\n";
  const lineColumnToIndex = createLineColumnToIndex(text);

  // Look up positions out of order, the line starts are shared between calls
  const lines = text.split("\n");
  for (const line of [4, 1, 6, 2, 3, 5]) {
    const lineStart = lines.slice(0, line - 1).join("\n").length;
    const index = line === 1 ? 0 : lineStart + 1;
    expect(lineColumnToIndex({ line, column: 0 })).toBe(index);
    expect(lineColumnToIndex({ line, column: 2 })).toBe(index + 2);
  }

  expect(createLineColumnToIndex("")({ line: 1, column: 0 })).toBe(0);
});
