import {
  DOC_TYPE_ALIGN,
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
  InvalidDocError,
  mapDoc,
} from "../../document/index.js";

/**
@import {Doc} from "../../document/index.js";
*/

const HTML_SYNTAX_ENTITIES = new Map([
  ["lt", "<"],
  ["LT", "<"],
  ["gt", ">"],
  ["GT", ">"],
  ["amp", "&"],
  ["AMP", "&"],
  ["quot", '"'],
  ["QUOT", '"'],
  ["apos", "'"],
]);

const HTML_SYNTAX_CHAR_CODES = new Set([
  34, // "
  38, // &
  39, // '
  60, // <
  62, // >
]);

const HTML_SYNTAX_ENTITY_REGEX =
  /&(lt|LT|gt|GT|amp|AMP|quot|QUOT|apos|#\d+|#[xX][\da-fA-F]+);/g;
const AMP_ENTITY_FOLLOWED_BY_SUFFIX_REGEX =
  /^(?:[a-z\d]+;|#\d+;|#x[\da-f]+;|[a-z]+)/i;
const POTENTIAL_ENTITY_AFTER_AMP_REGEX =
  /&([a-z\d]+;|#\d+;|#x[\da-f]+;|[a-z]+)/gi;
const UNSAFE_LT_IN_STRING_REGEX = /<(?=[a-z!/?])/gi;
const UNSAFE_LEADING_CHAR_REGEX = /^[a-z!/?]/i;

/**
 * @param {Doc} node
 * @returns {node is readonly Doc[]}
 */
function isDocArray(node) {
  return Array.isArray(node);
}

/**
 * Numeric references outside `HTML_SYNTAX_CHAR_CODES` (such as `&#169;` or
 * `&#10;`) are intentionally left as-is so non-syntax characters are not turned
 * into literal control/invisible characters inside JS strings.
 *
 * @param {string} entity
 * @returns {string | undefined}
 */
function getDecodedHtmlSyntaxEntity(entity) {
  const named = HTML_SYNTAX_ENTITIES.get(entity);
  if (named !== undefined) {
    return named;
  }

  let codePoint;
  if (entity.startsWith("#x") || entity.startsWith("#X")) {
    codePoint = Number.parseInt(entity.slice(2), 16);
  } else if (entity.startsWith("#")) {
    codePoint = Number(entity.slice(1));
  }

  return HTML_SYNTAX_CHAR_CODES.has(codePoint)
    ? String.fromCodePoint(codePoint)
    : undefined;
}

/**
 * @param {string} match
 * @param {string} entity
 * @returns {string}
 */
function decodeHtmlSyntaxEntity(match, entity) {
  return getDecodedHtmlSyntaxEntity(entity) ?? match;
}

/**
 * Unescape HTML syntax entities before parsing embedded Vue expressions.
 *
 * @param {string} text
 * @returns {string}
 */
function unescapeVueHtmlEntities(text) {
  if (!text.includes("&")) {
    return text;
  }

  return text.replaceAll(HTML_SYNTAX_ENTITY_REGEX, decodeHtmlSyntaxEntity);
}

/**
 * Check if `rawText` mixes a standalone non-syntax entity (such as `&copy;`)
 * with an `&amp;`-escaped occurrence of the same suffix (`&amp;copy;`), and
 * collect the non-syntax suffixes that require `&amp;` re-escaping.
 *
 * @param {string} rawText
 * @returns {{ ambiguous: boolean, extraSuffixes?: Set<string> }}
 */
function analyzeAmpProtectedEntities(rawText) {
  if (!rawText.includes("&")) {
    return { ambiguous: false };
  }

  /** @type {Set<string> | undefined} */
  let extraSuffixes;
  /** @type {Set<string> | undefined} */
  let rawNonSyntaxSuffixes;

  for (const match of rawText.matchAll(POTENTIAL_ENTITY_AFTER_AMP_REGEX)) {
    const [fullMatch, suffix] = match;
    const decoded = suffix.endsWith(";")
      ? getDecodedHtmlSyntaxEntity(suffix.slice(0, -1))
      : undefined;

    if (decoded !== undefined) {
      if (decoded === "&") {
        const afterAmp = rawText.slice(match.index + fullMatch.length);
        const nextSuffix =
          AMP_ENTITY_FOLLOWED_BY_SUFFIX_REGEX.exec(afterAmp)?.[0];
        const isNextDecodedSyntax =
          nextSuffix !== undefined &&
          nextSuffix.endsWith(";") &&
          getDecodedHtmlSyntaxEntity(nextSuffix.slice(0, -1)) !== undefined;
        if (nextSuffix !== undefined && !isNextDecodedSyntax) {
          extraSuffixes ??= new Set();
          extraSuffixes.add(nextSuffix);
        }
      }
      continue;
    }

    rawNonSyntaxSuffixes ??= new Set();
    rawNonSyntaxSuffixes.add(suffix);
  }

  if (extraSuffixes && rawNonSyntaxSuffixes) {
    for (const suffix of extraSuffixes) {
      if (rawNonSyntaxSuffixes.has(suffix)) {
        return { ambiguous: true };
      }
    }
  }

  return { ambiguous: false, extraSuffixes };
}

/**
 * @param {string} text
 * @param {Set<string> | undefined} extraSuffixes
 * @returns {string}
 */
function escapeHtmlSyntaxAmpersands(text, extraSuffixes) {
  if (!text.includes("&")) {
    return text;
  }

  return text.replaceAll(POTENTIAL_ENTITY_AFTER_AMP_REGEX, (match, suffix) => {
    const shouldEscape =
      (suffix.endsWith(";") &&
        getDecodedHtmlSyntaxEntity(suffix.slice(0, -1)) !== undefined) ||
      extraSuffixes?.has(suffix);
    return shouldEscape ? `&amp;${suffix}` : match;
  });
}

/**
 * Re-escape ampersands that would otherwise be decoded as HTML character
 * references when re-parsing a formatted Vue attribute value.
 *
 * @param {Doc} doc
 * @param {Set<string>} [extraSuffixes]
 * @returns {Doc}
 */
function escapeVueAttributeDoc(doc, extraSuffixes) {
  if (!doc) {
    return doc;
  }

  return mapDoc(doc, (part) =>
    typeof part === "string"
      ? escapeHtmlSyntaxAmpersands(part, extraSuffixes)
      : part,
  );
}

/**
 * Re-escape HTML-unsafe `<` sequences (such as `<b`, `</`, `<!`, `<?` in
 * strings, comments, or TypeScript generics) and `&` before HTML character
 * references in a formatted Vue interpolation Doc so HTML/Vue parsing remains
 * valid and idempotent.
 *
 * @param {Doc} doc
 * @param {Set<string>} [extraSuffixes]
 * @returns {Doc}
 */
function escapeVueInterpolationDoc(doc, extraSuffixes) {
  /** @type {WeakMap<object, "unsafe" | "safe" | "empty">} */
  const safetyCache = new WeakMap();
  /** @type {WeakMap<object, Doc>} */
  const transformFalseCache = new WeakMap();
  /** @type {WeakMap<object, Doc>} */
  const transformTrueCache = new WeakMap();

  return transform(doc, false);

  /**
   * @param {Doc} node
   * @returns {"unsafe" | "safe" | "empty"}
   */
  function getLeadingCharSafety(node) {
    if (typeof node === "string") {
      if (node.length === 0) {
        return "empty";
      }
      return UNSAFE_LEADING_CHAR_REGEX.test(node) ? "unsafe" : "safe";
    }

    const cached = safetyCache.get(node);
    if (cached !== undefined) {
      return cached;
    }

    const result = computeLeadingCharSafety(node);
    safetyCache.set(node, result);
    return result;
  }

  /**
   * @param {Exclude<Doc, string>} node
   * @returns {"unsafe" | "safe" | "empty"}
   */
  function computeLeadingCharSafety(node) {
    if (isDocArray(node)) {
      return getSequenceLeadingCharSafety(node);
    }

    switch (node.type) {
      case DOC_TYPE_FILL:
        return getSequenceLeadingCharSafety(node.parts);

      case DOC_TYPE_LINE:
        return "soft" in node && node.soft ? "empty" : "safe";

      case DOC_TYPE_IF_BREAK:
        return combineBranchSafety([node.flatContents, node.breakContents]);

      case DOC_TYPE_GROUP:
        return node.expandedStates
          ? combineBranchSafety(node.expandedStates)
          : getLeadingCharSafety(node.contents);

      case DOC_TYPE_ALIGN:
      case DOC_TYPE_INDENT:
      case DOC_TYPE_INDENT_IF_BREAK:
      case DOC_TYPE_LABEL:
        return getLeadingCharSafety(node.contents);

      case DOC_TYPE_CURSOR:
      case DOC_TYPE_TRIM:
      case DOC_TYPE_LINE_SUFFIX:
      case DOC_TYPE_LINE_SUFFIX_BOUNDARY:
      case DOC_TYPE_BREAK_PARENT:
        return "empty";

      default:
        /* c8 ignore next 2 */
        throw new InvalidDocError(node);
    }
  }

  /**
   * @param {readonly Doc[]} parts
   * @returns {"unsafe" | "safe" | "empty"}
   */
  function getSequenceLeadingCharSafety(parts) {
    for (const part of parts) {
      const safety = getLeadingCharSafety(part);
      if (safety !== "empty") {
        return safety;
      }
    }
    return "empty";
  }

  /**
   * @param {readonly Doc[]} branches
   * @returns {"unsafe" | "safe" | "empty"}
   */
  function combineBranchSafety(branches) {
    let hasEmpty = false;
    for (const branch of branches) {
      const safety = getLeadingCharSafety(branch);
      if (safety === "unsafe") {
        return "unsafe";
      }
      if (safety === "empty") {
        hasEmpty = true;
      }
    }
    return hasEmpty ? "empty" : "safe";
  }

  /**
   * @param {Doc} node
   * @param {boolean} followingUnsafe
   * @returns {Doc}
   */
  function transform(node, followingUnsafe) {
    if (typeof node === "string") {
      let result = escapeHtmlSyntaxAmpersands(node, extraSuffixes).replaceAll(
        UNSAFE_LT_IN_STRING_REGEX,
        "&lt;",
      );
      if (followingUnsafe && result.endsWith("<")) {
        result = `${result.slice(0, -1)}&lt;`;
      }
      return result;
    }

    const cache = followingUnsafe ? transformTrueCache : transformFalseCache;
    if (cache.has(node)) {
      return cache.get(node);
    }

    const result = transformObject(node, followingUnsafe);
    cache.set(node, result);
    return result;
  }

  /**
   * @param {Exclude<Doc, string>} node
   * @param {boolean} followingUnsafe
   * @returns {Doc}
   */
  function transformObject(node, followingUnsafe) {
    if (isDocArray(node)) {
      return transformSequence(node, followingUnsafe);
    }

    switch (node.type) {
      case DOC_TYPE_FILL:
        return {
          ...node,
          parts: transformSequence(node.parts, followingUnsafe),
        };

      case DOC_TYPE_IF_BREAK:
        return {
          ...node,
          breakContents: transform(node.breakContents, followingUnsafe),
          flatContents: transform(node.flatContents, followingUnsafe),
        };

      case DOC_TYPE_GROUP:
        if (node.expandedStates) {
          const expandedStates = node.expandedStates.map((state) =>
            transform(state, followingUnsafe),
          );
          // Conditional groups always keep expandedStates[0] as their contents.
          return { ...node, expandedStates, contents: expandedStates[0] };
        }
        return { ...node, contents: transform(node.contents, followingUnsafe) };

      case DOC_TYPE_ALIGN:
      case DOC_TYPE_INDENT:
      case DOC_TYPE_INDENT_IF_BREAK:
      case DOC_TYPE_LABEL:
        return { ...node, contents: transform(node.contents, followingUnsafe) };

      case DOC_TYPE_LINE_SUFFIX:
        return { ...node, contents: transform(node.contents, false) };

      case DOC_TYPE_CURSOR:
      case DOC_TYPE_TRIM:
      case DOC_TYPE_LINE_SUFFIX_BOUNDARY:
      case DOC_TYPE_LINE:
      case DOC_TYPE_BREAK_PARENT:
        return node;

      default:
        /* c8 ignore next 2 */
        throw new InvalidDocError(node);
    }
  }

  /**
   * @param {readonly Doc[]} parts
   * @param {boolean} followingUnsafe
   * @returns {Doc[]}
   */
  function transformSequence(parts, followingUnsafe) {
    const result = Array.from({ length: parts.length });
    let nextUnsafe = followingUnsafe;
    for (let index = parts.length - 1; index >= 0; index--) {
      const part = parts[index];
      result[index] = transform(part, nextUnsafe);
      const safety = getLeadingCharSafety(part);
      if (safety !== "empty") {
        nextUnsafe = safety === "unsafe";
      }
    }
    return result;
  }
}

export {
  analyzeAmpProtectedEntities,
  escapeVueAttributeDoc,
  escapeVueInterpolationDoc,
  unescapeVueHtmlEntities,
};
