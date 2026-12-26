import isVueSfcWithTypescriptScript from "../utilities/is-vue-sfc-with-typescript-script.js";
import { unescapeVueHtmlEntities } from "../utilities/vue-html-entities.js";
import { formatAttributeValue } from "./utilities.js";

/**
 * @import {Doc} from "../../document/index.js"
 */

/**
 * @returns {Promise<Doc>}
 */
function printVueBindings(textToDoc, print, path, options) {
  const text = unescapeVueHtmlEntities(path.node.value);
  const parser = isVueSfcWithTypescriptScript(path, options)
    ? "babel-ts"
    : "babel";
  return formatAttributeValue(`function _(${text}) {}`, textToDoc, {
    parser,
    __isVueBindings: true,
  });
}

export { printVueBindings };
