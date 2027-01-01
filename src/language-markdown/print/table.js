import {
  breakParent,
  hardlineWithoutBreakParent,
  join,
} from "../../document/index.js";
import { printDocToString } from "../../document/printer/printer.js";
import getStringWidth from "../../utilities/get-string-width.js";

function printTable(path, options, print) {
  const { node } = path;

  const columnMaxWidths = [];
  // { [rowIndex: number]: { [columnIndex: number]: {text: string, width: number} } }
  const contents = path.map(
    () =>
      path.map(({ index: columnIndex }) => {
        const text = printDocToString(print(), {
          ...options,
          printWidth: Number.POSITIVE_INFINITY,
          endOfLine: "lf",
        }).formatted;
        const width = getStringWidth(text);
        columnMaxWidths[columnIndex] = Math.max(
          columnMaxWidths[columnIndex] ?? 3, // minimum width = 3 (---, :--, :-:, --:)
          width,
        );
        return { text, width };
      }, "children"),
    "children",
  );

  return [breakParent, printTableContents()];

  function printTableContents() {
    return join(
      hardlineWithoutBreakParent,
      [
        printRow(contents[0]),
        printAlign(),
        ...contents.slice(1).map((rowContents) => printRow(rowContents)),
      ].map((columns) => `| ${columns.join(" | ")} |`),
    );
  }

  function printAlign() {
    return columnMaxWidths
      .map((width, index) => {
        if (options.parser !== "mdx" && index >= contents[0].length) {
          // The header row must match the delimiter row in the number of cells. If not, a table will not be recognized
          // https://github.github.com/gfm/#example-203
          return null;
        }
        const align = node.align[index];
        const first = align === "center" || align === "left" ? ":" : "-";
        const last = align === "center" || align === "right" ? ":" : "-";
        const middle = "-".repeat(width - 2);
        return `${first}${middle}${last}`;
      })
      .filter((x) => x !== null);
  }

  function printRow(columns) {
    return columns.map(({ text, width }, columnIndex) => {
      const spaces = columnMaxWidths[columnIndex] - width;
      const align = node.align[columnIndex];
      let before = 0;
      if (align === "right") {
        before = spaces;
      } else if (align === "center") {
        before = Math.floor(spaces / 2);
      }
      const after = spaces - before;
      return `${" ".repeat(before)}${text}${" ".repeat(after)}`;
    });
  }
}

export { printTable };
