import postcssMediaQueryParser from "postcss-media-query-parser";
import hasComment from "../utilities/has-comment.js";

const parse = postcssMediaQueryParser.default;

/**
@param {string} source
@param {object} options
*/
function parseMediaQuery(source, options) {
  // The media query parser doesn't understand comments and turns them into
  // query tokens, which joins the rest of the query onto one line. Better to
  // print the params as-is and not try to parse and reformat them.
  if (
    (options.parser === "scss" || options.parser === "less") &&
    hasComment(source)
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
