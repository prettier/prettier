import postcssSelectorParser from "postcss-selector-parser";
import { removeQuotedStrings } from "../print/misc.js";
import { isNthPseudoClassNode } from "../utilities/index.js";

/**
@param {string} selector
*/
function parseSelector(selector) {
  // If there's a comment inside of a selector, the parser tries to parse
  // the content of the comment as selectors which turns it into complete
  // garbage. Better to print the whole selector as-is and not try to parse
  // and reformat it.
  if (/\/[/*]/.test(removeQuotedStrings(selector))) {
    return {
      type: "selector-unknown",
      value: selector.trim(),
    };
  }

  let result;

  try {
    result = postcssSelectorParser().astSync(selector);
  } catch {
    // No op
  }

  let isInvalid =
    !result ||
    // https://github.com/postcss/postcss-selector-parser/issues/366
    String(result) !== selector;

  if (!isInvalid) {
    // @ts-expect-error -- Expected
    result.type = `selector-${result.type}`;
    result.walk((node) => {
      const { type } = node;

      // https://github.com/postcss/postcss-selector-parser/issues/370
      if (type === "string" && node.value.startsWith("(")) {
        isInvalid = true;
        return false;
      }

      // @ts-expect-error -- Expected
      node.type = `selector-${type}`;

      if (type === "pseudo" && isNthPseudoClassNode(node) && node.first) {
        normalizeNthSubtraction(node.first, selector);
      }
    });
  }

  // Fail silently. It's better to print it as is than to try and parse it
  // Note: A common failure is for SCSS nested properties. `background:
  // none { color: red; }` is parsed as a NestedDeclaration by
  // postcss-scss, while `background: { color: red; }` is parsed as a Rule
  // with a selector ending with a colon. See:
  // https://github.com/postcss/postcss-scss/issues/39
  if (isInvalid) {
    return {
      type: "selector-unknown",
      value: selector,
    };
  }

  return result;
}

function normalizeNthSubtraction(selector, text) {
  const first =
    selector.first?.value === "+" ? selector.nodes[1] : selector.first;
  if (first?.type !== "tag" || first.namespace) {
    return;
  }

  const { sourceIndex } = first;
  const match = /^(-?\d*n)\s*-\s*(\d+)(?=\s*\)|\s+of\b)/i.exec(
    text.slice(sourceIndex),
  );
  if (!match) {
    return;
  }

  const [formula, an, b] = match;
  const end = sourceIndex + formula.length;
  while (first.next()?.sourceIndex < end) {
    first.next().remove();
  }
  first.replaceWith(
    postcssSelectorParser.tag({ value: an, sourceIndex }),
    postcssSelectorParser.combinator({
      value: "-",
      sourceIndex: sourceIndex + formula.lastIndexOf("-"),
    }),
    postcssSelectorParser.tag({ value: b, sourceIndex: end - b.length }),
  );
}

export default parseSelector;
