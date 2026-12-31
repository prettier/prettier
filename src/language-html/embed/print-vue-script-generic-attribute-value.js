import { unescapeVueHtmlEntities } from "../utilities/vue-html-entities.js";
import { formatAttributeValue, shouldHugJsExpression } from "./utilities.js";

/**
 * @import {Doc} from "../../document/index.js"
 */

/**
 * @returns {Promise<Doc>}
 */
function printVueScriptGenericAttributeValue(
  textToDoc,
  print,
  path,
  /* , options*/
) {
  const value = unescapeVueHtmlEntities(path.node.value);

  return formatAttributeValue(
    `type T<${value}> = any`,
    textToDoc,
    {
      parser: "babel-ts",
      __isEmbeddedTypescriptGenericParameters: true,
    },
    shouldHugJsExpression,
  );
}

export { printVueScriptGenericAttributeValue };
