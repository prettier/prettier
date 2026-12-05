import { printDocToString } from "../../document/index.js";
import htmlWhitespace from "../../utilities/html-whitespace.js";
import getAngularParameterExpressionRange from "../utilities/angular-control-flow-parameter.js";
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

function embedAngularControlFlowBlockParameter(path, options) {
  const { name } = path.grandparent;
  const expression = htmlWhitespace.trim(path.node.expression);
  const range = getAngularParameterExpressionRange(name, expression);
  if (!range) {
    return;
  }

  const { start, end } = range;
  return async (textToDoc) => {
    let source = expression.slice(start, end);
    if (name === "defer") {
      // Defer triggers accept a trailing comma that binding expressions reject.
      source = source.replace(/,\s*\)$/u, ")");
    }
    const doc = await formatAttributeValue(source, textToDoc, {
      parser: "__ng_binding",
      __isInHtmlAttribute: false,
    });
    if (name === "error") {
      // A line break inside the condition would change what Angular reads.
      const { formatted } = printDocToString(doc, {
        ...options,
        printWidth: Number.POSITIVE_INFINITY,
      });
      if (!/[\r\n\u2028\u2029]/u.test(formatted)) {
        return ["when ", formatted];
      }
      return;
    }
    return [expression.slice(0, start), doc, expression.slice(end)];
  };
}

export {
  embedAngularControlFlowBlockParameter,
  printAngularControlFlowBlockParameters,
};
