import {
  fill,
  group,
  hardline,
  hardlineWithoutBreakParent,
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

test("`fill` should not trigger `shouldRemeasure` re-measurement against trailing break whitespace", () => {
  const options = {
    printWidth: 3,
    tabWidth: 2,
    useTabs: false,
    endOfLine: "lf",
  };
  const print = (separator, extraParts = []) => {
    const child = group(["[", indent([softline, "x"]), softline, "]"]);
    return printDocToString(
      fill(["aa", separator, ...extraParts, child, [" ", softline], "y"]),
      options,
    ).formatted;
  };

  expect(print(hardline)).toBe("aa\n[x]\ny");
  expect(print(softline)).toBe("aa\n[x]\ny");
  expect(print(hardline, ["bb", line])).toBe("aa\nbb\n[x]\ny");
  expect(print(softline, ["bb", line])).toBe("aa\nbb\n[x]\ny");

  // `shouldRemeasure` still applies to groups after `fill` or inside `fill` parts.
  expect(
    printDocToString(
      group([
        "aa",
        hardlineWithoutBreakParent,
        fill(["bb", line, "cc"]),
        line,
        group(["12", line, "34"]),
      ]),
      { printWidth: 5, tabWidth: 2, useTabs: false, endOfLine: "lf" },
    ).formatted,
  ).toBe("aa\nbb cc 12\n34");

  expect(
    printDocToString(
      fill([
        ["aa", hardlineWithoutBreakParent, group(["123", line, "456"])],
        line,
        "bb",
      ]),
      { printWidth: 5, tabWidth: 2, useTabs: false, endOfLine: "lf" },
    ).formatted,
  ).toBe("aa\n123\n456 bb");
});
