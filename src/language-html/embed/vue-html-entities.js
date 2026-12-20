import {
  DOC_TYPE_ALIGN,
  DOC_TYPE_ARRAY,
  DOC_TYPE_BREAK_PARENT,
  DOC_TYPE_CURSOR,
  DOC_TYPE_FILL,
  DOC_TYPE_GROUP,
  DOC_TYPE_IF_BREAK,
  DOC_TYPE_INDENT,
  DOC_TYPE_INDENT_IF_BREAK,
  DOC_TYPE_LABEL,
  DOC_TYPE_LINE,
  DOC_TYPE_LINE_SUFFIX,
  DOC_TYPE_LINE_SUFFIX_BOUNDARY,
  DOC_TYPE_TRIM,
  getDocType,
  InvalidDocError,
} from "../../document/index.js";
import { getOrInsertComputed } from "../../utilities/get-or-insert.js";

/**
 * @import {Doc} from "../../document/index.js"
 */

const HTML_ENTITIES = new Map([
  ["&lt;", "<"],
  ["&LT;", "<"],
  ["&gt;", ">"],
  ["&GT;", ">"],
  ["&quot;", '"'],
  ["&QUOT;", '"'],
  ["&apos;", "'"],
  ["&amp;", "&"],
  ["&AMP;", "&"],
]);

const HTML_ENTITY_REGEX =
  /&(?:lt|LT|gt|GT|quot|QUOT|apos);|&(?:amp|AMP);(?!(?:#\d+|#[xX][\da-fA-F]+|[a-zA-Z][\da-zA-Z]*);)/g;

const TAG_START_REGEX = /<(?=[a-z/!?])/gi;
const TAG_START_CHAR_REGEX = /^[a-z/!?]/i;

const CAN_BE_EMPTY = 1;
const CAN_START_WITH_TAG_CHAR = 1 << 1;

/**
 * @param {string} text
 * @returns {string}
 */
function unescapeVueExpressionEntities(text) {
  if (!text.includes("&")) {
    return text;
  }

  return text.replaceAll(
    HTML_ENTITY_REGEX,
    (entity) => HTML_ENTITIES.get(entity) ?? entity,
  );
}

/**
 * @param {string} text
 * @param {boolean} nextCanStartWithTagChar
 * @returns {string}
 */
function escapeString(text, nextCanStartWithTagChar) {
  if (!text.includes("<")) {
    return text;
  }

  let result = text.replaceAll(TAG_START_REGEX, "&lt;");
  if (nextCanStartWithTagChar && result.endsWith("<")) {
    result = `${result.slice(0, -1)}&lt;`;
  }

  return result;
}

/**
 * Re-escape `<` followed by `[a-zA-Z/!?]` (including across Doc leaf boundaries)
 * so HTML5 / `angular-html-parser` does not treat it as a tag start.
 *
 * @param {Doc} doc
 * @returns {Doc}
 */
function escapeInterpolationDoc(doc) {
  if (typeof doc === "string") {
    return escapeString(doc, false);
  }

  const infoCache = new Map();
  const escapeCacheWithTagChar = new Map();
  const escapeCacheWithoutTagChar = new Map();

  return escape(doc, false);

  function getInfo(currentDoc) {
    if (typeof currentDoc === "string") {
      if (currentDoc === "") {
        return CAN_BE_EMPTY;
      }

      return TAG_START_CHAR_REGEX.test(currentDoc)
        ? CAN_START_WITH_TAG_CHAR
        : 0;
    }

    return getOrInsertComputed(infoCache, currentDoc, computeInfo);
  }

  function getSequenceInfo(parts) {
    let info = 0;
    for (const part of parts) {
      const partInfo = getInfo(part);
      info |= partInfo & CAN_START_WITH_TAG_CHAR;
      if (!(partInfo & CAN_BE_EMPTY)) {
        return info;
      }
    }
    return info | CAN_BE_EMPTY;
  }

  function computeInfo(currentDoc) {
    switch (getDocType(currentDoc)) {
      case DOC_TYPE_ARRAY:
        return getSequenceInfo(currentDoc);

      case DOC_TYPE_FILL:
        return getSequenceInfo(currentDoc.parts);

      case DOC_TYPE_IF_BREAK:
        return (
          getInfo(currentDoc.breakContents) | getInfo(currentDoc.flatContents)
        );

      case DOC_TYPE_GROUP:
        if (currentDoc.expandedStates) {
          let info = 0;
          for (const state of currentDoc.expandedStates) {
            info |= getInfo(state);
          }
          return info;
        }
        return getInfo(currentDoc.contents);

      case DOC_TYPE_ALIGN:
      case DOC_TYPE_INDENT:
      case DOC_TYPE_INDENT_IF_BREAK:
      case DOC_TYPE_LABEL:
        return getInfo(currentDoc.contents);

      case DOC_TYPE_LINE_SUFFIX:
        return getInfo(currentDoc.contents) | CAN_BE_EMPTY;

      case DOC_TYPE_LINE:
        return currentDoc.soft ? CAN_BE_EMPTY : 0;

      case DOC_TYPE_BREAK_PARENT:
      case DOC_TYPE_CURSOR:
      case DOC_TYPE_LINE_SUFFIX_BOUNDARY:
      case DOC_TYPE_TRIM:
        return CAN_BE_EMPTY;

      default:
        /* c8 ignore next */
        throw new InvalidDocError(currentDoc);
    }
  }

  function escapeSequence(parts, nextCanStartWithTagChar) {
    let following = nextCanStartWithTagChar;
    let result;

    for (let index = parts.length - 1; index >= 0; index--) {
      const part = parts[index];
      const nextPart = escape(part, following);
      if (nextPart !== part) {
        result ??= [...parts];
        result[index] = nextPart;
      }

      const partInfo = getInfo(part);
      following =
        Boolean(partInfo & CAN_START_WITH_TAG_CHAR) ||
        (Boolean(partInfo & CAN_BE_EMPTY) && following);
    }

    return result ?? parts;
  }

  function escape(currentDoc, nextCanStartWithTagChar) {
    if (typeof currentDoc === "string") {
      return escapeString(currentDoc, nextCanStartWithTagChar);
    }

    const cache = nextCanStartWithTagChar
      ? escapeCacheWithTagChar
      : escapeCacheWithoutTagChar;

    return getOrInsertComputed(cache, currentDoc, (targetDoc) =>
      escapeObjectDoc(targetDoc, nextCanStartWithTagChar),
    );
  }

  function escapeObjectDoc(currentDoc, nextCanStartWithTagChar) {
    switch (getDocType(currentDoc)) {
      case DOC_TYPE_ARRAY:
        return escapeSequence(currentDoc, nextCanStartWithTagChar);

      case DOC_TYPE_FILL: {
        const parts = escapeSequence(currentDoc.parts, nextCanStartWithTagChar);
        return parts === currentDoc.parts
          ? currentDoc
          : { ...currentDoc, parts };
      }

      case DOC_TYPE_IF_BREAK: {
        const breakContents = escape(
          currentDoc.breakContents,
          nextCanStartWithTagChar,
        );
        const flatContents = escape(
          currentDoc.flatContents,
          nextCanStartWithTagChar,
        );
        return breakContents === currentDoc.breakContents &&
          flatContents === currentDoc.flatContents
          ? currentDoc
          : { ...currentDoc, breakContents, flatContents };
      }

      case DOC_TYPE_GROUP: {
        if (currentDoc.expandedStates) {
          let changed = false;
          const expandedStates = currentDoc.expandedStates.map((state) => {
            const nextState = escape(state, nextCanStartWithTagChar);
            if (nextState !== state) {
              changed = true;
            }
            return nextState;
          });
          return changed
            ? {
                ...currentDoc,
                contents: expandedStates[0],
                expandedStates,
              }
            : currentDoc;
        }

        const contents = escape(currentDoc.contents, nextCanStartWithTagChar);
        return contents === currentDoc.contents
          ? currentDoc
          : { ...currentDoc, contents };
      }

      case DOC_TYPE_ALIGN:
      case DOC_TYPE_INDENT:
      case DOC_TYPE_INDENT_IF_BREAK:
      case DOC_TYPE_LABEL: {
        const contents = escape(currentDoc.contents, nextCanStartWithTagChar);
        return contents === currentDoc.contents
          ? currentDoc
          : { ...currentDoc, contents };
      }

      case DOC_TYPE_LINE_SUFFIX: {
        const contents = escape(currentDoc.contents, false);
        return contents === currentDoc.contents
          ? currentDoc
          : { ...currentDoc, contents };
      }

      case DOC_TYPE_BREAK_PARENT:
      case DOC_TYPE_CURSOR:
      case DOC_TYPE_LINE:
      case DOC_TYPE_LINE_SUFFIX_BOUNDARY:
      case DOC_TYPE_TRIM:
        return currentDoc;

      default:
        /* c8 ignore next */
        throw new InvalidDocError(currentDoc);
    }
  }
}

export { escapeInterpolationDoc, unescapeVueExpressionEntities };
