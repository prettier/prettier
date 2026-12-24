import { cursor, group, hardline, line } from "../../src/document/index.js";
import { printDocToString } from "../../src/document/printer/printer.js";

const options = { printWidth: 80, tabWidth: 2 };

test("Should reject if too many cursor in doc", () => {
  expect(() => {
    printDocToString([cursor, cursor, cursor], options);
  }).toThrow({ message: "There are too many 'cursor' in doc." });
});

test("Should trim blank first line", () => {
  expect(
    printDocToString([" ".repeat(3), hardline, "Prettier", hardline], options)
      .formatted,
  ).toBe("\nPrettier\n");
});

test("Should properly trim with cursor", () => {
  expect(
    printDocToString(
      ["123", cursor, "Prettier  \t", cursor, "\t \t", hardline],
      options,
    ),
  ).toStrictEqual({
    formatted: "123Prettier\n",
    cursorNodeStart: 3,
    cursorNodeText: "Prettier",
  });
});

test("Should count tabs toward print width", () => {
  // Three tabs at tabWidth 2 occupy 6 columns, so the 74-character run
  // plus the line break no longer fits on an 80-column line.
  expect(
    printDocToString(
      ["\t\t\t", group(["a".repeat(74), line, "b"])],
      options,
    ).formatted,
  ).toBe("\t\t\t" + "a".repeat(74) + "\nb");
});

test("Should count a tab after text toward print width", () => {
  // "xx" plus one tab at tabWidth 2 advances to column 4. A 76-character
  // run then ends at column 82 and the group must break, while counting
  // the tab as zero width would leave it at column 80 and keep it flat.
  expect(
    printDocToString(
      ["xx\t", group(["a".repeat(76), line, "b"])],
      options,
    ).formatted,
  ).toBe("xx\t" + "a".repeat(76) + "\nb");
});
