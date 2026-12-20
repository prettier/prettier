import isVueSfcWithTypescriptScript from "../utilities/is-vue-sfc-with-typescript-script.js";
import { formatAttributeValue } from "./utilities.js";
import { unescapeVueExpressionEntities } from "./vue-html-entities.js";

/**
 * @import {Doc} from "../../document/index.js"
 */

/**
 * @returns {Promise<Doc>}
 */
function printVueBindings(textToDoc, print, path, options) {
  const text = unescapeVueExpressionEntities(path.node.value);
  const parser = isVueSfcWithTypescriptScript(path, options)
    ? "babel-ts"
    : "babel";
  return formatAttributeValue(`function _(${text}) {}`, textToDoc, {
    parser,
    __isVueBindings: true,
  });
}

export { printVueBindings };
