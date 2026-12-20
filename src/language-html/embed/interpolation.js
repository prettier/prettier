import { indent, line } from "../../document/index.js";
import { needsToBorrowPrevClosingTagEndMarker } from "../print/tag.js";
import isVueSfcWithTypescriptScript from "../utilities/is-vue-sfc-with-typescript-script.js";
import {
  escapeInterpolationDoc,
  unescapeVueExpressionEntities,
} from "./vue-html-entities.js";

async function printInterpolationExpression(textToDoc, print, path, options) {
  const { node } = path;
  const textToDocOptions = {
    __isInHtmlInterpolation: true, // to avoid unexpected `}}`
    __embeddedInHtml: true,
  };
  const isVue = options.parser === "vue";
  let { value } = node;
  if (options.parser === "angular") {
    textToDocOptions.parser = "__ng_interpolation";
  } else if (isVue) {
    textToDocOptions.parser = isVueSfcWithTypescriptScript(path, options)
      ? "__vue_ts_expression"
      : "__vue_expression";
    value = unescapeVueExpressionEntities(value);
  } else {
    textToDocOptions.parser = "__js_expression";
  }

  let expressionDoc = await textToDoc(value, textToDocOptions);
  if (isVue) {
    expressionDoc = escapeInterpolationDoc(expressionDoc);
  }

  return [
    indent([line, expressionDoc]),
    node.parent.next && needsToBorrowPrevClosingTagEndMarker(node.parent.next)
      ? " "
      : line,
  ];
}

export { printInterpolationExpression };
