import postcssMediaQueryParser from "postcss-media-query-parser";
import { hasInlineComment } from "../utilities/index.js";

const parse = postcssMediaQueryParser.default;

/**
@param {string} source
@param {{ parser?: string }} [options]
*/
function parseMediaQuery(source, options) {
  // `postcss-media-query-parser` does not support `//` inline comments and
  // collapses newlines after them, commenting out subsequent code (e.g. #12600).
  if (options?.parser !== "css" && hasInlineComment(source)) {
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
