import { formatAttributeValue, shouldHugJsExpression } from "./utilities.js";
import { unescapeVueExpressionEntities } from "./vue-html-entities.js";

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
  const value = unescapeVueExpressionEntities(path.node.value);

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
