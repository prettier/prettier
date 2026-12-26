import postcssMediaQueryParser from "postcss-media-query-parser";

const parse = postcssMediaQueryParser.default;

function hasInlineComment(source) {
  for (let index = 0; index < source.length; index++) {
    const character = source[index];

    if (character === '"' || character === "'") {
      const quote = character;
      for (index++; index < source.length && source[index] !== quote; index++) {
        if (source[index] === "\\") {
          index++;
        }
      }
      continue;
    }

    if (character === "/") {
      if (source[index + 1] === "/") {
        return true;
      }

      if (source[index + 1] === "*") {
        const end = source.indexOf("*/", index + 2);
        if (end === -1) {
          return false;
        }
        index = end + 1;
        continue;
      }
    }

    if (
      (character === "u" || character === "U") &&
      source.slice(index, index + 4).toLowerCase() === "url(" &&
      !/[\w-]/.test(source[index - 1] ?? "")
    ) {
      let end = index + 4;
      while (/\s/.test(source[end] ?? "")) {
        end++;
      }

      if (source[end] !== '"' && source[end] !== "'") {
        const close = source.indexOf(")", end);
        if (close === -1) {
          return false;
        }
        index = close;
      }
    }
  }

  return false;
}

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
    hasInlineComment(source)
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
