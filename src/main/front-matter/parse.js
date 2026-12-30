import replaceNonLineBreaksWithSpace from "../../utilities/replace-non-line-breaks-with-space.js";
import { FRONT_MATTER_MARK } from "./constants.js";

const YAML_START_DELIMITER = "---";
const YAML_ALTER_END_DELIMITER = "...";
const TOML_START_DELIMITER = "+++";
const DELIMITER_LENGTH = 3;

const endDelimiterRegexps = {
  [YAML_START_DELIMITER]: /(?<=\n)-{3}\s*(?=\n|$)/,
  [TOML_START_DELIMITER]: /(?<=\n)\+{3}\s*(?=\n|$)/,
  [YAML_ALTER_END_DELIMITER]: /(?<=\n)\.{3}\s*(?=\n|$)/,
};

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
@returns {FrontMatter | undefined}
*/
function getFrontMatter(text) {
  const startDelimiter = text.slice(0, DELIMITER_LENGTH);

  if (
    startDelimiter !== YAML_START_DELIMITER &&
    startDelimiter !== TOML_START_DELIMITER
  ) {
    return;
  }

  const firstLineBreakIndex = text.indexOf("\n", DELIMITER_LENGTH);
  if (firstLineBreakIndex === -1) {
    return;
  }

  const explicitLanguage =
    text.slice(DELIMITER_LENGTH, firstLineBreakIndex).trimEnd() || null;
  const language =
    explicitLanguage ?? (startDelimiter === "+++" ? "toml" : "yaml");

  const textAfterFirstLine = text.slice(firstLineBreakIndex);
  let endDelimiter = startDelimiter;
  let endDelimiterIndex = textAfterFirstLine.search(
    endDelimiterRegexps[endDelimiter],
  );

  if (
    endDelimiterIndex === -1 &&
    startDelimiter === YAML_START_DELIMITER &&
    language === "yaml"
  ) {
    // In some markdown processors such as pandoc,
    // "..." can be used as the end delimiter for YAML front-matter.
    endDelimiter = YAML_ALTER_END_DELIMITER;
    endDelimiterIndex = textAfterFirstLine.search(
      endDelimiterRegexps[endDelimiter],
    );
  }

  if (endDelimiterIndex === -1) {
    return;
  }

  endDelimiterIndex += firstLineBreakIndex;

  const frontMatterEndIndex = endDelimiterIndex + 1 + DELIMITER_LENGTH;
  const raw = text.slice(0, frontMatterEndIndex);

  /** @type {string[]} */
  let lines;

  return {
    language,
    explicitLanguage,
    value: text.slice(firstLineBreakIndex + 1, endDelimiterIndex - 1),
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
