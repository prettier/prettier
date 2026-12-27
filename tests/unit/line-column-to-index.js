import lineColumnToIndex from "../../src/utilities/line-column-to-index.js";

test("lineColumnToIndex returns the end of the text for missing lines", () => {
  const text = "abc\ndef";
  expect(lineColumnToIndex({ line: 2, column: 2 }, text)).toBe(6);
  expect(lineColumnToIndex({ line: 3, column: 0 }, text)).toBe(text.length);
  expect(lineColumnToIndex({ line: 5, column: 2 }, text)).toBe(text.length);
});
