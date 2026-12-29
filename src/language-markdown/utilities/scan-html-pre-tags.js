const SCAN_CANDIDATE_REGEXP =
  /<\/?(?:pre|script|style|textarea|title|xmp)[\t\n\f\r />]|<!--/i;
const COMMENT_END_REGEXP = /--!?>/g;
const TAG_NAME_REGEXP = /[a-z][a-z0-9-]*/iy;
const RAW_TEXT_CLOSE_REGEXPS = new Map([
  ["script", /<\/script(?:[\t\n\f\r /][^>]*)?>/gi],
  ["style", /<\/style(?:[\t\n\f\r /][^>]*)?>/gi],
  ["textarea", /<\/textarea(?:[\t\n\f\r /][^>]*)?>/gi],
  ["title", /<\/title(?:[\t\n\f\r /][^>]*)?>/gi],
  ["xmp", /<\/xmp(?:[\t\n\f\r /][^>]*)?>/gi],
]);

function isTagNameDelimiter(char) {
  return (
    char === ">" ||
    char === "/" ||
    char === " " ||
    char === "\t" ||
    char === "\n" ||
    char === "\f" ||
    char === "\r"
  );
}

/**
 * @typedef {{
 *   rawTextTag: string | null,
 *   inComment: boolean,
 * }} HtmlPreScanState
 */

/**
 * @returns {HtmlPreScanState}
 */
function createHtmlPreScanState() {
  return {
    rawTextTag: null,
    inComment: false,
  };
}

/**
 * @param {string} text
 * @param {HtmlPreScanState} state
 */
function advanceHtmlCommentState(text, state) {
  if (!state.inComment) {
    return;
  }

  COMMENT_END_REGEXP.lastIndex = 0;
  if (COMMENT_END_REGEXP.test(text)) {
    state.inComment = false;
  }
}

/**
 * @param {string} html
 * @param {HtmlPreScanState} state
 * @param {() => void} onOpen
 * @param {() => void} onClose
 */
function scanHtmlPreTags(html, state, onOpen, onClose) {
  let index = 0;

  if (state.inComment) {
    COMMENT_END_REGEXP.lastIndex = 0;
    const endMatch = COMMENT_END_REGEXP.exec(html);
    if (!endMatch) {
      return;
    }
    state.inComment = false;
    index = COMMENT_END_REGEXP.lastIndex;
  } else if (state.rawTextTag !== null) {
    const closeRegexp = RAW_TEXT_CLOSE_REGEXPS.get(state.rawTextTag);
    closeRegexp.lastIndex = 0;
    const closeMatch = closeRegexp.exec(html);
    if (!closeMatch) {
      return;
    }
    state.rawTextTag = null;
    index = closeRegexp.lastIndex;
  } else if (!SCAN_CANDIDATE_REGEXP.test(html)) {
    return;
  }

  while (index < html.length) {
    const ltIndex = html.indexOf("<", index);
    if (ltIndex === -1) {
      break;
    }

    if (html.startsWith("<!--", ltIndex)) {
      if (html.startsWith("<!-->", ltIndex)) {
        index = ltIndex + 5;
        continue;
      }
      if (html.startsWith("<!--->", ltIndex)) {
        index = ltIndex + 6;
        continue;
      }
      COMMENT_END_REGEXP.lastIndex = ltIndex + 4;
      const endMatch = COMMENT_END_REGEXP.exec(html);
      if (!endMatch) {
        state.inComment = true;
        break;
      }
      index = COMMENT_END_REGEXP.lastIndex;
      continue;
    }

    if (html.startsWith("<![CDATA[", ltIndex)) {
      const endIndex = html.indexOf("]]>", ltIndex + 9);
      if (endIndex === -1) {
        break;
      }
      index = endIndex + 3;
      continue;
    }

    if (html.startsWith("<?", ltIndex)) {
      const endIndex = html.indexOf("?>", ltIndex + 2);
      if (endIndex === -1) {
        break;
      }
      index = endIndex + 2;
      continue;
    }

    if (html.startsWith("<!", ltIndex)) {
      const endIndex = html.indexOf(">", ltIndex + 2);
      if (endIndex === -1) {
        break;
      }
      index = endIndex + 1;
      continue;
    }

    if (html[ltIndex + 1] === "/") {
      TAG_NAME_REGEXP.lastIndex = ltIndex + 2;
      const match = TAG_NAME_REGEXP.exec(html);
      if (!match) {
        index = ltIndex + 2;
        continue;
      }

      const tagName = match[0].toLowerCase();
      const nameEnd = TAG_NAME_REGEXP.lastIndex;
      const gtIndex = html.indexOf(">", nameEnd);
      if (gtIndex === -1) {
        break;
      }

      if (
        tagName === "pre" &&
        /^[\t\n\f\r ]*$/.test(html.slice(nameEnd, gtIndex))
      ) {
        onClose();
      }
      index = gtIndex + 1;
      continue;
    }

    TAG_NAME_REGEXP.lastIndex = ltIndex + 1;
    const match = TAG_NAME_REGEXP.exec(html);
    if (!match) {
      index = ltIndex + 1;
      continue;
    }

    const tagName = match[0].toLowerCase();
    const nameEnd = TAG_NAME_REGEXP.lastIndex;
    if (nameEnd < html.length && !isTagNameDelimiter(html[nameEnd])) {
      index = ltIndex + 1;
      continue;
    }

    let pos = nameEnd;
    let quote = "";
    while (pos < html.length) {
      const char = html[pos];
      if (quote) {
        if (char === quote) {
          quote = "";
        }
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === ">") {
        break;
      }
      pos++;
    }

    if (pos >= html.length) {
      break;
    }

    if (tagName === "pre") {
      onOpen();
      index = pos + 1;
      continue;
    }

    const rawTextCloseRegexp = RAW_TEXT_CLOSE_REGEXPS.get(tagName);
    if (rawTextCloseRegexp) {
      rawTextCloseRegexp.lastIndex = pos + 1;
      const closeMatch = rawTextCloseRegexp.exec(html);
      if (!closeMatch) {
        state.rawTextTag = tagName;
        break;
      }
      index = rawTextCloseRegexp.lastIndex;
      continue;
    }

    index = pos + 1;
  }
}

export { advanceHtmlCommentState, createHtmlPreScanState, scanHtmlPreTags };
