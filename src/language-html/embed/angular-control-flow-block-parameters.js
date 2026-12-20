import htmlWhitespace from "../../utilities/html-whitespace.js";
import isEmbeddedAngularBlockParameter from "../utilities/angular-control-flow-parameter.js";
import { formatAttributeValue, shouldHugJsExpression } from "./utilities.js";

function printAngularControlFlowBlockParameters(
  textToDoc,
  print,
  path,
  options,
) {
  const { node } = path;

  const content = options.originalText.slice(
    node.sourceSpan.start.offset,
    node.sourceSpan.end.offset,
  );
  const isEmpty = /^\s*$/.test(content);

  if (isEmpty) {
    return "";
  }

  return formatAttributeValue(
    content,
    textToDoc,
    {
      parser: "__ng_directive",
      __isInHtmlAttribute: false,
    },
    shouldHugJsExpression,
  );
}

function embedAngularControlFlowBlockParameter(path) {
  const { name } = path.grandparent;
  const expression = htmlWhitespace.trim(path.node.expression);
  if (isEmbeddedAngularBlockParameter(name, expression)) {
    return (textToDoc) =>
      formatAttributeValue(expression, textToDoc, {
        parser: "__ng_block_parameter",
        __ngBlockName: name,
        __isInHtmlAttribute: false,
      });
  }
}

export {
  embedAngularControlFlowBlockParameter,
  printAngularControlFlowBlockParameters,
};
