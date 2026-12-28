import postcssMediaQueryParser from "postcss-media-query-parser";
import { removeQuotedStrings } from "../print/misc.js";

const parse = postcssMediaQueryParser.default;

/**
@param {string} source
@param {object} options
*/
function parseMediaQuery(source, options) {
  // The media query parser doesn't understand inline comments and turns them
  // into query tokens, which joins the rest of the query onto one line. Keep
  // the params as-is instead.
  if (
    (options.parser === "scss" || options.parser === "less") &&
    /\/\//.test(removeQuotedStrings(source))
  ) {
    return {
      type: "media-unknown",
      value: source,
    };
  }

  let result;

  try {
    result = parse(source);
  } catch {
    // Ignore bad media queries
    /* c8 ignore next 4 */
    return {
      type: "media-unknown",
      value: source,
    };
  }

  result.walk((node) => {
    const { type } = node;
    if (!type) {
      node.type = "media-unknown";
    } else if (!type.startsWith("media-")) {
      node.type = `media-${type}`;
    }
  });

  return result;
}

export default parseMediaQuery;
