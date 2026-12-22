import { isUnionMember } from "./utilities/is-union-member.js";

/**
@import AstPath from "../common/ast-path.js";
*/

/**
 * @param {AstPath} path
 * @returns {boolean}
 */
function willPrintOwnComments(path /* , options*/) {
  if (isUnionMember(path)) {
    return true;
  }

  return false;
}

export { willPrintOwnComments };
