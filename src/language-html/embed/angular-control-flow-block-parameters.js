import htmlWhitespace from "../../utilities/html-whitespace.js";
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
  if (path.parent.name === "defer") {
    if (!content.includes("viewport") || !content.includes("{")) {
      return;
    }
    return formatAttributeValue(htmlWhitespace.trim(content), textToDoc, {
      parser: "__ng_defer",
      __isInHtmlAttribute: false,
    });
  }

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

export default printAngularControlFlowBlockParameters;
