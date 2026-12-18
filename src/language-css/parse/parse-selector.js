import postcssSelectorParser from "postcss-selector-parser";
import { hasSelectorComment } from "../print/misc.js";

/**
@param {string} selector
*/
function parseSelector(selector) {
  // The selector parser does not support Less and SCSS line comments.
  if (hasSelectorComment(selector, "//")) {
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

export default parseSelector;
