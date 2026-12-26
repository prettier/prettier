import {
  fill,
  hardline,
  indent,
  join,
  line,
  literalline,
} from "../../src/document/index.js";
import { printDocToString } from "../../src/document/printer/printer.js";

test("`printDocToString` should not manipulate docs", () => {
  const printOptions = { printWidth: 40, tabWidth: 2 };
  const doc = fill(
    join(
      line,
      Array.from({ length: 255 }, (_, index) => String(index + 1)),
    ),
  );

  expect(doc.parts.length).toBe(255 + 254);

  const { formatted: firstPrint } = printDocToString(doc, printOptions);

  expect(doc.parts.length).toBe(255 + 254);

  const { formatted: secondPrint } = printDocToString(doc, printOptions);

  expect(firstPrint).toBe(secondPrint);

  {
    // About 1000 lines, #3263
    const WORD = "word";
    const hugeParts = join(
      line,
      Array.from(
        { length: 1000 * Math.ceil(printOptions.printWidth / WORD.length) },
        () => WORD,
      ),
    );
    const orignalLength = hugeParts.length;

    const { formatted } = printDocToString(fill(hugeParts), printOptions);
    expect(hugeParts.length).toBe(orignalLength);

    const lines = formatted.split("\n");
    expect(lines.length).toBeGreaterThan(1000);
  }
});

test("`fill` checks width after `hardline` inside content", () => {
  const doc = [
    "[",
    indent([
      hardline,
      fill([
        "1,",
        line,
        "2,",
        hardline,
        ["// comment", hardline, "7_000_000,"],
        line,
        "8_000_000_000_000_000_000,",
        line,
        "9,",
        line,
        "10",
      ]),
    ]),
    hardline,
    "]",
  ];

  expect(printDocToString(doc, { printWidth: 30, tabWidth: 2 }).formatted).toBe(
    [
      "[",
      "  1, 2,",
      "  // comment",
      "  7_000_000,",
      "  8_000_000_000_000_000_000,",
      "  9, 10",
      "]",
    ].join("\n"),
  );

  expect(
    printDocToString(fill([["// comment", hardline, "1,"], line, "2"]), {
      printWidth: 30,
      tabWidth: 2,
    }).formatted,
  ).toBe("// comment\n1, 2");

  expect(
    printDocToString(
      fill([["text", literalline, "short,"], line, "very_long_second_element"]),
      { printWidth: 20, tabWidth: 2 },
    ).formatted,
  ).toBe("text\nshort,\nvery_long_second_element");
});
