import { outdent } from "outdent";
/** @type {import('prettier')} */
import prettier from "../../config/prettier-entry.js";
import printDoc from "../print-doc.js";

const {
  group,
  ifBreak,
  indent,
  line,
  lineSuffix,
  lineSuffixBoundary,
  softline,
} = prettier.doc.builders;

describe("lineSuffixBoundary", () => {
  test("should be correctly treated as a potential line break in `fits`", async () => {
    const doc = group([
      "let foo = [",
      indent([
        softline,
        [lineSuffixBoundary, "item1,"],
        line,
        [lineSuffixBoundary, "item2,", lineSuffix(" // comment")],
        line,
        [lineSuffixBoundary, "item3"],
      ]),
      softline,
      "];",
    ]);

    const expected = outdent`
      let foo = [
        item1,
        item2, // comment
        item3
      ];
    `;

    expect(await printDoc(doc)).toBe(expected);
  });

  test("an empty line suffix does not break the enclosing group", async () => {
    const doc = group([
      "let foo = [",
      indent([
        softline,
        "item1,",
        lineSuffix(""),
        lineSuffixBoundary,
        line,
        "item2",
      ]),
      softline,
      "];",
    ]);

    expect(await printDoc(doc)).toBe("let foo = [item1, item2];");
  });

  test("an empty line suffix does not break the following group", async () => {
    const doc = [
      "let foo = ",
      lineSuffix(["", indent("")]),
      group([
        "[",
        indent([softline, lineSuffixBoundary, "item1,", line, "item2"]),
        softline,
        "];",
      ]),
    ];

    expect(await printDoc(doc)).toBe("let foo = [item1, item2];");
  });

  test("a conditional line suffix can print when the boundary breaks the group", async () => {
    const doc = group([
      "let foo = [",
      indent([
        softline,
        "item1,",
        lineSuffix(ifBreak(" // comment", "")),
        lineSuffixBoundary,
        "item2",
      ]),
      softline,
      "];",
    ]);

    expect(await printDoc(doc)).toBe(outdent`
      let foo = [
        item1, // comment
        item2
      ];
    `);
  });

  test("a group in a line suffix can be referenced by a later suffix", async () => {
    const groupId = Symbol("group");
    const doc = [
      "a",
      lineSuffix(group("", { id: groupId })),
      lineSuffix(ifBreak("B", "F", { groupId })),
      lineSuffixBoundary,
      "b",
    ];

    expect(await printDoc(doc)).toBe("aF\nb");
  });
});
