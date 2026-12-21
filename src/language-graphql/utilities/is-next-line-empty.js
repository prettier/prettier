import isNextLineEmptyAfterIndex from "../../utilities/is-next-line-empty.js";
import {
  skipEverythingButNewLine,
  skipToLineEnd,
} from "../../utilities/skip.js";

/**
 * @param {string} text
 * @param {number} startIndex
 * @returns {boolean}
 */
function isNextLineEmpty(text, startIndex) {
  /** @type {number | false} */
  let index = skipToLineEnd(text, startIndex);

  // The shared utility only skips `//` comments
  if (index !== false && text.charAt(index) === "#") {
    index = skipEverythingButNewLine(text, index);
  }

  return index !== false && isNextLineEmptyAfterIndex(text, index);
}

export { isNextLineEmpty };
