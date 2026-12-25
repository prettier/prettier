import { indent, line, mapDoc } from "../../document/index.js";
import { needsToBorrowPrevClosingTagEndMarker } from "../print/tag.js";
import isVueSfcWithTypescriptScript from "../utilities/is-vue-sfc-with-typescript-script.js";

async function printInterpolationExpression(textToDoc, print, path, options) {
  const { node } = path;
  let { value } = node;
  const textToDocOptions = {
    __isInHtmlInterpolation: true, // to avoid unexpected `}}`
    __embeddedInHtml: true,
  };
  if (options.parser === "angular") {
    textToDocOptions.parser = "__ng_interpolation";
  } else if (options.parser === "vue") {
    value = value.replaceAll("&lt;", "<").replaceAll("&gt;", ">");
    textToDocOptions.parser = isVueSfcWithTypescriptScript(path, options)
      ? "__vue_ts_expression"
      : "__vue_expression";
  } else {
    textToDocOptions.parser = "__js_expression";
  }

  let doc = await textToDoc(value, textToDocOptions);
  if (value !== node.value) {
    // Restore escaped brackets without rewriting arrow functions.
    const lessThan = node.value.includes("&lt;") ? "&lt;" : "<";
    const greaterThan = node.value.includes("&gt;") ? "&gt;" : ">";
    doc = mapDoc(doc, (part) =>
      typeof part === "string"
        ? part.replaceAll("<", lessThan).replaceAll(/(?<!=)>/g, greaterThan)
        : part,
    );
  }

  return [
    indent([line, doc]),
    node.parent.next && needsToBorrowPrevClosingTagEndMarker(node.parent.next)
      ? " "
      : line,
  ];
}

export { printInterpolationExpression };
