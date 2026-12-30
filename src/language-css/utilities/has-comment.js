import { removeQuotedStrings } from "../print/misc.js";

/**
Media query and selector parsers don't understand comments, they parse the
content of the comment as part of the query/selector and turn it into garbage.
Detect them so the value can be printed as-is instead.
@param {string} value
*/
function hasComment(value) {
  return /\/[/*]/.test(removeQuotedStrings(value));
}

export default hasComment;
