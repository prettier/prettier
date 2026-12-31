import lineColumnToIndex from "../../src/utilities/line-column-to-index.js";

const text = "abc\ndef\nghi";

test("maps lines and columns to indexes", () => {
  expect(lineColumnToIndex({ line: 1, column: 0 }, text)).toBe(0);
  expect(lineColumnToIndex({ line: 2, column: 1 }, text)).toBe(5);
  expect(lineColumnToIndex({ line: 3, column: 2 }, text)).toBe(10);
});

test("returns the end of the text when the line exceeds the line count", () => {
  expect(lineColumnToIndex({ line: 4, column: 0 }, text)).toBe(text.length);
  expect(lineColumnToIndex({ line: 10, column: 2 }, "abc\ndef")).toBe(7);
});
