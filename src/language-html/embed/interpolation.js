import { indent, line } from "../../document/index.js";
import { needsToBorrowPrevClosingTagEndMarker } from "../print/tag.js";
import isVueSfcWithTypescriptScript from "../utilities/is-vue-sfc-with-typescript-script.js";
import {
  analyzeAmpProtectedEntities,
  escapeVueInterpolationDoc,
  unescapeVueHtmlEntities,
} from "../utilities/vue-html-entities.js";

async function printInterpolationExpression(textToDoc, print, path, options) {
  const { node } = path;
  const textToDocOptions = {
    __isInHtmlInterpolation: true, // to avoid unexpected `}}`
    __embeddedInHtml: true,
  };
  let text = node.value;
  let extraSuffixes;
  const isVue = options.parser === "vue";
  if (options.parser === "angular") {
    textToDocOptions.parser = "__ng_interpolation";
  } else if (isVue) {
    let ambiguous;
    ({ ambiguous, extraSuffixes } = analyzeAmpProtectedEntities(text));
    if (ambiguous) {
      return;
    }
    textToDocOptions.parser = isVueSfcWithTypescriptScript(path, options)
      ? "__vue_ts_expression"
      : "__vue_expression";
    text = unescapeVueHtmlEntities(text);
  } else {
    textToDocOptions.parser = "__js_expression";
  }

  let doc = await textToDoc(text, textToDocOptions);
  if (isVue) {
    doc = escapeVueInterpolationDoc(doc, extraSuffixes);
  }

  return [
    indent([line, doc]),
    node.parent.next && needsToBorrowPrevClosingTagEndMarker(node.parent.next)
      ? " "
      : line,
  ];
}

export { printInterpolationExpression };
