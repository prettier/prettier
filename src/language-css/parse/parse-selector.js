import postcssSelectorParser from "postcss-selector-parser";
import { removeQuotedStrings } from "../print/misc.js";

/**
@param {string} selector
*/
function parseSelector(selector) {
  // The selector parser doesn't understand Less and SCSS line comments.
  const unquoted = removeQuotedStrings(selector);
  if (unquoted.includes("//")) {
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
    // Block comments can be hidden in raw spaces on arbitrary nodes. Only
    // format the selector if we can account for every comment we print.
    let remainingComments = unquoted.includes("/*")
      ? selector.split("/*").length - 1
      : 0;
    // @ts-expect-error -- Expected
    result.type = `selector-${result.type}`;
    result.walk((node) => {
      const { type } = node;

      if (remainingComments && type === "combinator" && node.value === " ") {
        remainingComments -= String(node).split("/*").length - 1;
      }

      // https://github.com/postcss/postcss-selector-parser/issues/370
      if (type === "string" && node.value.startsWith("(")) {
        isInvalid = true;
        return false;
      }

      // @ts-expect-error -- Expected
      node.type = `selector-${type}`;
    });
    if (remainingComments) {
      isInvalid = true;
    }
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
