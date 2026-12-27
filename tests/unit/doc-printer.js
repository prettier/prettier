import {
  align,
  breakParent,
  conditionalGroup,
  cursor,
  fill,
  group,
  hardline,
  hardlineWithoutBreakParent,
  ifBreak,
  indent,
  indentIfBreak,
  join,
  label,
  line,
  lineSuffix,
  lineSuffixBoundary,
  literalline,
  softline,
  trim,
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

describe("empty lineSuffix", () => {
  const options = { printWidth: 80, tabWidth: 2 };

  test.each([
    ["empty string", ""],
    ["empty array", []],
    ["nested arrays", ["", [""]]],
    ["indent", indent("")],
    ["align", align(2, "")],
    ["group", group("")],
    ["label", label("x", "")],
    ["empty fill", fill([])],
    ["fill of empty string", fill([""])],
    ["nested lineSuffix", lineSuffix("")],
    ["ifBreak", ifBreak("", "")],
    ["indentIfBreak", indentIfBreak("", { groupId: Symbol("group") })],
    ["conditional group", conditionalGroup(["", []])],
  ])("%s does not break a group", (_, contents) => {
    const doc = group([
      "a",
      lineSuffix(contents),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("ab c");
  });

  test.each([
    ["empty group", group("")],
    ["empty fill", fill([""])],
    ["breakParent", breakParent],
    ["conditional group with all states empty", conditionalGroup(["", []])],
  ])("%s does not break the following group", (_, contents) => {
    const doc = [
      lineSuffix(contents),
      group(["a", lineSuffixBoundary, line, "b"]),
    ];
    expect(printDocToString(doc, options).formatted).toBe("a b");
  });

  test("conditional group with non-empty first state is preserved even when forced to break", () => {
    const doc = conditionalGroup([
      [
        "a",
        lineSuffix(
          conditionalGroup([" // comment", ""], { shouldBreak: true }),
        ),
      ],
      "fallback",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("a // comment");
  });

  test("ifBreak with break contents is preserved before a boundary", () => {
    const doc = group([
      "a",
      lineSuffix(ifBreak(" // comment", "")),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("a // comment\nb\nc");
  });

  test("ifBreak with flat contents is preserved before a boundary", () => {
    const doc = group([
      "a",
      lineSuffix(ifBreak("", " // comment")),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("a\nb\nc");
  });

  test.each([
    ["break contents", ifBreak(" // comment", ""), "a b", "a // comment\nb"],
    ["flat contents", ifBreak("", " // comment"), "a b // comment", "a\nb"],
  ])(
    "ifBreak with %s follows the enclosing group mode",
    (_, contents, flat, broken) => {
      const doc = group(["a", lineSuffix(contents), line, "b"]);
      expect(printDocToString(doc, options).formatted).toBe(flat);
      expect(
        printDocToString(doc, { ...options, printWidth: 1 }).formatted,
      ).toBe(broken);
    },
  );

  test.each([
    ["nonempty group", "a", false, "aF"],
    ["empty group", "", false, "F"],
    ["forced empty group", "", true, "B"],
  ])(
    "a suffix can reference a %s in an earlier suffix",
    (_, contents, shouldBreak, expected) => {
      const groupId = Symbol("group");
      const doc = [
        lineSuffix(group(contents, { id: groupId, shouldBreak })),
        lineSuffix(ifBreak("B", "F", { groupId })),
      ];
      expect(printDocToString(doc, options).formatted).toBe(expected);
    },
  );

  test("a suffix can reference a following group", () => {
    const groupId = Symbol("group");
    const doc = [
      lineSuffix(ifBreak("B", "F", { groupId })),
      group("a", { id: groupId }),
    ];
    expect(printDocToString(doc, options).formatted).toBe("aF");
  });

  test("fill inside a suffix is measured when it is printed", () => {
    const doc = group([
      "a",
      lineSuffix(" // x"),
      lineSuffix(fill([ifBreak("!", "")])),
    ]);
    expect(printDocToString(doc, { ...options, printWidth: 4 }).formatted).toBe(
      "a // x!",
    );
  });

  test("shared doc subtrees in line suffixes", () => {
    let sharedDoc = "";
    for (let index = 0; index < 30; index++) {
      sharedDoc = group(ifBreak(indent(sharedDoc), sharedDoc));
    }

    const empty = group([
      "a",
      lineSuffix(sharedDoc),
      lineSuffixBoundary,
      line,
      "b",
    ]);
    expect(printDocToString(empty, options).formatted).toBe("a b");

    const nonempty = group([
      "a",
      lineSuffix([sharedDoc, " // c"]),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(nonempty, options).formatted).toBe("a // c\nb\nc");
  });

  test.each([
    ["softline", softline],
    ["line", line],
    ["hardline", hardline],
    ["hardline without breakParent", hardlineWithoutBreakParent],
    ["literalline", literalline],
  ])("%s in a lineSuffix breaks a group", (_, contents) => {
    const doc = group([
      "a",
      lineSuffix(contents),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("a\n\nb\nc");
  });

  test.each([
    [
      "group with flat contents",
      group(ifBreak("", " // comment")),
      80,
      "a // comment\nb",
    ],
    [
      "group with break contents",
      group(ifBreak(" // comment", "")),
      0,
      "a // comment\nb",
    ],
    [
      "conditional group",
      conditionalGroup(["", " // comment"]),
      0,
      "a // comment\nb",
    ],
    ["fill with softline", fill(["", softline, ""]), 0, "a\n\nb"],
  ])(
    "%s can print in either mode inside a suffix",
    (_, contents, printWidth, expected) => {
      const doc = ["a", lineSuffix(contents), lineSuffixBoundary, "b"];
      expect(printDocToString(doc, { ...options, printWidth }).formatted).toBe(
        expected,
      );
    },
  );

  test("a nonempty suffix is preserved when followed by an empty suffix", () => {
    const doc = group([
      "a",
      lineSuffix(" // comment"),
      lineSuffix(""),
      lineSuffixBoundary,
      "b",
      line,
      "c",
    ]);
    expect(printDocToString(doc, options).formatted).toBe("a // comment\nb\nc");
  });

  test("cursor in a suffix is preserved", () => {
    const doc = ["a", lineSuffix(cursor), "b", lineSuffixBoundary, cursor, "c"];
    expect(printDocToString(doc, options)).toStrictEqual({
      formatted: "ab\nc",
      cursorNodeStart: 2,
      cursorNodeText: "\n",
    });
  });

  test("trim in a suffix is preserved", () => {
    const doc = ["a ", lineSuffix(trim)];
    expect(printDocToString(doc, options).formatted).toBe("a");
  });

  test("lineSuffixBoundary in a suffix is preserved", () => {
    const doc = ["a", lineSuffix(lineSuffixBoundary), lineSuffixBoundary, "b"];
    expect(printDocToString(doc, options).formatted).toBe("a\nb");
  });
});
