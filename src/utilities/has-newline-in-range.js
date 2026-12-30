import { isNewlineCharacter } from "./skip-newline.js";

/**
 * @param {string} text
 * @param {number} startIndex
 * @param {number} endIndex
 * @returns {boolean}
 */
function hasNewlineInRange(text, startIndex, endIndex) {
  for (let i = startIndex; i < endIndex; ++i) {
    if (isNewlineCharacter(text.charAt(i))) {
      return true;
    }
  }
  return false;
}

export default hasNewlineInRange;
