import replaceNonLineBreaksWithSpace from "../../utilities/replace-non-line-breaks-with-space.js";
import { FRONT_MATTER_MARK } from "./constants.js";

const DELIMITER_LENGTH = 3;

/**
@typedef {{
  index: number,
  // 1-based line number
  line: number,
  // 0-based column number
  column: number,
}} Position
@typedef {{
  language: string,
  explicitLanguage: string | null,
  value: string,
  startDelimiter: string,
  endDelimiter: string,
  raw: string,
  start: Position,
  end: Position,
  [FRONT_MATTER_MARK]: true,
}} FrontMatter
*/

/**
@param {string} text
@param {string} delimiter
@param {number} fromIndex
@returns {number}
*/
function getEndDelimiterIndex(text, delimiter, fromIndex) {
  let index = text.indexOf(`\n${delimiter}`, fromIndex);
  while (index !== -1) {
    const lineEndIndex = text.indexOf("\n", index + 1);
    const restOfLine = text.slice(
      index + 1 + DELIMITER_LENGTH,
      lineEndIndex === -1 ? undefined : lineEndIndex,
    );
    // Only trailing whitespace may follow the end delimiter, as in
    // tests/format/markdown/yaml/trailing-spaces.md; a line like
    // `---not-a-delimiter` is front-matter content, keep searching.
    if (/^[ \t\r]*$/.test(restOfLine)) {
      return index;
    }
    index = text.indexOf(`\n${delimiter}`, index + 1);
  }
  return -1;
}

/**
@param {string} text
@returns {FrontMatter | undefined}
*/
function getFrontMatter(text) {
  const startDelimiter = text.slice(0, DELIMITER_LENGTH);

  if (startDelimiter !== "---" && startDelimiter !== "+++") {
    return;
  }

  const firstLineBreakIndex = text.indexOf("\n", DELIMITER_LENGTH);
  if (firstLineBreakIndex === -1) {
    return;
  }

  let endDelimiter = startDelimiter;
  let endDelimiterIndex = getEndDelimiterIndex(
    text,
    endDelimiter,
    firstLineBreakIndex,
  );

  const explicitLanguage =
    text.slice(DELIMITER_LENGTH, firstLineBreakIndex).trimEnd() || null;
  let language = explicitLanguage;
  language ??= startDelimiter === "+++" ? "toml" : "yaml";

  if (
    endDelimiterIndex === -1 &&
    startDelimiter === "---" &&
    language === "yaml"
  ) {
    // In some markdown processors such as pandoc,
    // "..." can be used as the end delimiter for YAML front-matter.
    endDelimiter = "...";
    endDelimiterIndex = getEndDelimiterIndex(
      text,
      endDelimiter,
      firstLineBreakIndex,
    );
  }

  if (endDelimiterIndex === -1) {
    return;
  }

  const frontMatterEndIndex = endDelimiterIndex + 1 + DELIMITER_LENGTH;
  const raw = text.slice(0, frontMatterEndIndex);
  /** @type {string[]} */
  let lines;

  return {
    language,
    explicitLanguage,
    value: text.slice(firstLineBreakIndex + 1, endDelimiterIndex),
    startDelimiter,
    endDelimiter,
    raw,
    start: { line: 1, column: 0, index: 0 },
    end: {
      index: raw.length,
      get line() {
        lines ??= raw.split("\n");
        return lines.length;
      },
      get column() {
        lines ??= raw.split("\n");
        return lines.at(-1).length;
      },
    },
    [FRONT_MATTER_MARK]: true,
  };
}

/**
@param {string} text
*/
function parse(text) {
  const frontMatter = getFrontMatter(text);

  if (!frontMatter) {
    return { content: text };
  }

  return {
    frontMatter,
    get content() {
      const { raw } = frontMatter;
      return replaceNonLineBreaksWithSpace(raw) + text.slice(raw.length);
    },
  };
}

export default parse;
