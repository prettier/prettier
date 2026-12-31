import lineColumnToIndex from "../../src/utilities/line-column-to-index.js";

test("lineColumnToIndex", () => {
  expect(lineColumnToIndex({ line: 1, column: 0 }, "abc\ndef")).toBe(0);
  expect(lineColumnToIndex({ line: 2, column: 0 }, "abc\ndef")).toBe(4);
  expect(lineColumnToIndex({ line: 2, column: 1 }, "abc\ndef")).toBe(5);
  // When the requested line exceeds the number of lines, do not wrap to 0.
  expect(lineColumnToIndex({ line: 5, column: 2 }, "abc\ndef")).toBe(7);
  expect(lineColumnToIndex({ line: 3, column: 0 }, "abc\ndef")).toBe(7);
});