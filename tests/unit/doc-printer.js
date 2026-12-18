import {
  fill,
  group,
  hardline,
  ifBreak,
  indent,
  join,
  line,
  softline,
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

test("`fill` remeasures a group after a separator breaks", () => {
  const content = group(["[", indent([softline, "content"]), softline, "]"]);
  for (const separator of [softline, ifBreak([softline], ""), hardline]) {
    const doc = [fill(["abcdefghijkl", separator, "bb", line, content]), "!"];
    const print = (printWidth) =>
      printDocToString(doc, { printWidth, tabWidth: 2 }).formatted;

    expect(print(12)).toBe("abcdefghijkl\nbb [\n  content\n]!");
    expect(print(13)).toBe("abcdefghijkl\nbb [content]!");
  }
});
