import cssParse from "postcss/lib/parse";
import lessParse from "postcss-less/lib/less-parse";
import scssParse from "postcss-scss/lib/scss-parse";
import createError from "../common/parser-create-error.js";
import { parseFrontMatter } from "../main/front-matter/index.js";
import replaceNonLineBreaksWithSpace from "../utilities/replace-non-line-breaks-with-space.js";
import { calculateLoc, locEnd, locStart } from "./loc.js";
import parseMediaQuery from "./parse/parse-media-query.js";
import parseSelector from "./parse/parse-selector.js";
import parseValue from "./parse/parse-value.js";
import { hasIgnorePragma, hasPragma } from "./pragma.js";
import { lastLineHasInlineComment } from "./utilities/index.js";
import isModuleRuleName from "./utilities/is-module-rule-name.js";
import isScssNestedPropertyNode from "./utilities/is-scss-nested-property-node.js";

const DEFAULT_SCSS_DIRECTIVE = /(\s*)(!default).*$/;
const GLOBAL_SCSS_DIRECTIVE = /(\s*)(!global).*$/;
const LESS_INTERPOLATION_PREFIXES = new Set(["@", "#"]);

function findUrlEnd(text, startIndex) {
  let depth = 1;
  let quote = null;

  for (let index = startIndex; index < text.length; index++) {
    const character = text[index];

    if (character === "\\") {
      index++;
      continue;
    }

    if (quote !== null) {
      if (character === quote) {
        quote = null;
      }
      continue;
    }

    switch (character) {
      case '"':
      case "'":
        quote = character;
        break;
      case "(":
        depth++;
        break;
      case ")":
        depth--;
        if (depth === 0) {
          return index;
        }
        break;
    }
  }

  return -1;
}

function findLessDetachedRulesets(text) {
  const blocks = [];
  let start = -1;
  let depth = 0;
  let quote = null;
  let comment = null;

  for (let index = 0; index < text.length; index++) {
    const character = text[index];

    if (comment === "inline") {
      if (character === "\n") {
        comment = null;
      }
      continue;
    }

    if (comment === "block") {
      if (character === "*" && text[index + 1] === "/") {
        comment = null;
        index++;
      }
      continue;
    }

    if (quote !== null) {
      if (character === "\\") {
        index++;
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }

    if (
      (character === "u" || character === "U") &&
      text.slice(index, index + 4).toLowerCase() === "url(" &&
      !/[-\w]/.test(text[index - 1] ?? "")
    ) {
      const urlEnd = findUrlEnd(text, index + 4);
      if (urlEnd === -1) {
        break;
      }
      index = urlEnd;
      continue;
    }

    switch (character) {
      case "/": {
        const nextCharacter = text[index + 1];
        if (nextCharacter === "*") {
          comment = "block";
          index++;
        } else if (nextCharacter === "/") {
          comment = "inline";
          index++;
        }
        break;
      }
      case '"':
      case "'":
      case "`":
        quote = character;
        break;
      case "\\":
        index++;
        break;
      case "{":
        if (depth === 0 && !LESS_INTERPOLATION_PREFIXES.has(text[index - 1])) {
          start = index;
        }
        depth++;
        break;
      case "}":
        if (depth > 0) {
          depth--;
          if (depth === 0 && start !== -1) {
            blocks.push([start, index]);
            start = -1;
          }
        }
        break;
    }
  }

  return blocks;
}

function normalizeLessFunctionSegment(segment, isAfterBlock, isBeforeBlock) {
  if (isAfterBlock) {
    segment = segment.trimStart();
    if (segment && !/^[,;)]/.test(segment)) {
      segment = ` ${segment}`;
    }
  }

  if (isBeforeBlock) {
    segment = segment.trimEnd();
    if (lastLineHasInlineComment(segment)) {
      return null;
    }
    if (!segment.endsWith("(")) {
      segment += " ";
    }
  }

  return segment;
}

function parseLessDetachedRuleset(parse, options, startOffset, endOffset) {
  const { originalText } = options;
  const prefix = replaceNonLineBreaksWithSpace(
    originalText.slice(0, startOffset),
  );
  let selectorIndex = startOffset - 1;
  while (selectorIndex >= 0 && /[\n\r]/.test(originalText[selectorIndex])) {
    selectorIndex--;
  }
  if (selectorIndex < 0) {
    return;
  }

  const fakeContent =
    prefix.slice(0, selectorIndex) +
    "a" +
    prefix.slice(selectorIndex + 1) +
    originalText.slice(startOffset, endOffset + 1);

  let ast;
  try {
    ast = parse(fakeContent, { ...options });
  } catch {
    return;
  }

  if (ast?.nodes?.length !== 1 || ast.nodes[0].type !== "css-rule") {
    return;
  }

  return {
    type: "css-rule",
    nodes: ast.nodes[0].nodes,
    source: { startOffset, endOffset: endOffset + 1 },
  };
}

function parseLessFunctionParams(parse, node, options) {
  const { params } = node.raws;
  const blocks = findLessDetachedRulesets(params);
  if (blocks.length === 0) {
    return;
  }

  const paramsStartOffset = node.source.start.offset + node.name.length;
  if (!options.originalText.startsWith(params, paramsStartOffset)) {
    return;
  }

  const parts = [];
  let segmentStart = 0;

  for (let index = 0; index <= blocks.length; index++) {
    const block = blocks[index];
    const segmentEnd = block ? block[0] : params.length;
    const segment = normalizeLessFunctionSegment(
      params.slice(segmentStart, segmentEnd),
      segmentStart !== 0,
      Boolean(block),
    );
    if (segment === null) {
      return;
    }
    if (segment) {
      parts.push({
        type: "value-unknown",
        value: segment,
        source: {
          startOffset: paramsStartOffset + segmentStart,
          endOffset: paramsStartOffset + segmentEnd,
        },
      });
    }

    if (!block) {
      break;
    }

    const ruleset = parseLessDetachedRuleset(
      parse,
      options,
      paramsStartOffset + block[0],
      paramsStartOffset + block[1],
    );
    if (!ruleset) {
      return;
    }
    parts.push(ruleset);
    segmentStart = block[1] + 1;
  }

  node.params = parts;
}

function parseNestedCSS(parse, node, options) {
  // Custom properties looks like declarations
  if (
    node.type === "css-decl" &&
    typeof node.prop === "string" &&
    node.prop.startsWith("--") &&
    typeof node.value === "string" &&
    node.value.startsWith("{")
  ) {
    let rules;
    if (node.value.trimEnd().endsWith("}")) {
      const textBefore = options.originalText.slice(
        0,
        node.source.start.offset,
      );
      const nodeText =
        "a".repeat(node.prop.length) +
        options.originalText.slice(
          node.source.start.offset + node.prop.length,
          node.source.end.offset,
        );
      const fakeContent = replaceNonLineBreaksWithSpace(textBefore) + nodeText;
      let ast;
      try {
        ast = parse(fakeContent, { ...options });
      } catch {
        // noop
      }
      if (ast?.nodes?.length === 1 && ast.nodes[0].type === "css-rule") {
        rules = ast.nodes[0].nodes;
      }
    }
    if (rules) {
      node.value = {
        type: "css-rule",
        nodes: rules,
      };
    } else {
      node.value = {
        type: "value-unknown",
        value: node.raws.value.raw,
      };
    }
    return node;
  }

  let selector = "";

  if (typeof node.selector === "string") {
    selector =
      node.raws.selector?.scss ??
      node.raws.selector?.less ??
      node.raws.selector?.raw ??
      node.selector;

    if (node.raws.between && node.raws.between.trim().length > 0) {
      selector += node.raws.between;
    }

    node.raws.selector = selector;
  }

  let value = "";
  if (typeof node.value === "string") {
    value =
      node.raws.value?.scss ??
      node.raws.value?.less ??
      node.raws.value?.raw ??
      node.value;

    node.raws.value = value.trim();
  }

  let params = "";

  if (typeof node.params === "string") {
    params =
      node.raws.params?.scss ??
      node.raws.params?.less ??
      node.raws.params?.raw ??
      node.params;

    if (node.raws.afterName && node.raws.afterName.trim().length > 0) {
      params = node.raws.afterName + params;
    }

    if (node.raws.between && node.raws.between.trim().length > 0) {
      params += node.raws.between;
    }

    params = params.trim();

    node.raws.params = params;
  }

  // Ignore LESS mixin declaration
  if (selector.trim().length > 0) {
    // TODO: confirm this code is dead
    /* c8 ignore next 3 */
    if (selector.startsWith("@") && selector.endsWith(":")) {
      return node;
    }

    // TODO: confirm this code is dead
    /* c8 ignore next 6 */
    // Ignore LESS mixins
    if (node.mixin) {
      node.selector = parseValue(selector, options);

      return node;
    }

    // Check on SCSS nested property
    if (isScssNestedPropertyNode(node, options)) {
      node.isScssNestedProperty = true;
    }

    node.selector = parseSelector(selector);

    return node;
  }

  if (value.trim().length > 0) {
    const defaultSCSSDirectiveIndex = value.match(DEFAULT_SCSS_DIRECTIVE);

    if (defaultSCSSDirectiveIndex) {
      value = value.slice(0, defaultSCSSDirectiveIndex.index);
      node.scssDefault = true;

      if (defaultSCSSDirectiveIndex[0].trim() !== "!default") {
        node.raws.scssDefault = defaultSCSSDirectiveIndex[0];
      }
    }

    const globalSCSSDirectiveIndex = value.match(GLOBAL_SCSS_DIRECTIVE);

    if (globalSCSSDirectiveIndex) {
      value = value.slice(0, globalSCSSDirectiveIndex.index);
      node.scssGlobal = true;

      if (globalSCSSDirectiveIndex[0].trim() !== "!global") {
        node.raws.scssGlobal = globalSCSSDirectiveIndex[0];
      }
    }

    if (value.startsWith("progid:")) {
      return {
        type: "value-unknown",
        value,
      };
    }

    node.value = parseValue(value, options);
  }

  // Clean spaces in between `+` and `:`
  // https://lesscss.org/features/#merge-feature
  if (
    options.parser === "less" &&
    node.type === "css-decl" &&
    typeof node.prop === "string" &&
    /^\s*\+\s*:/.test(node.raws.between)
  ) {
    // Add "+" to prop
    node.prop += "+";
    // Only ":" should be left in between
    node.raws.between = node.raws.between.replace("+", "");
  }

  if (
    options.parser === "less" &&
    node.type === "css-decl" &&
    value.startsWith("extend(")
  ) {
    // extend is missing
    node.extend ||= node.raws.between === ":";

    // `:extend()` is parsed as value
    if (node.extend && !node.selector) {
      delete node.value;
      node.selector = parseSelector(value.slice("extend(".length, -1));
    }
  }

  if (node.type === "css-atrule") {
    if (options.parser === "less") {
      // mixin
      if (node.mixin) {
        const source =
          node.raws.identifier +
          node.name +
          node.raws.afterName +
          node.raws.params;
        node.selector = parseSelector(source);
        delete node.params;
        return node;
      }

      // function
      if (node.function) {
        parseLessFunctionParams(parse, node, options);
        return node;
      }
    }

    // only CSS support custom-selector
    if (options.parser === "css" && node.name === "custom-selector") {
      const customSelector = node.params.match(/:--\S+\s+/)[0].trim();
      node.customSelector = customSelector;
      node.selector = parseSelector(
        node.params.slice(customSelector.length).trim(),
      );
      delete node.params;
      return node;
    }

    if (options.parser === "less") {
      // postcss-less doesn't recognize variables in some cases.
      // `@color: blue;` is recognized fine, but the cases below aren't:

      // `@color:blue;`
      if (node.name.includes(":")) {
        node.variable = true;
        const parts = node.name.split(":");
        node.name = parts[0];
        let value = parts.slice(1).join(":");

        // `@fooBackground:rgba(255, 255, 255, 1);`
        if (node.params) {
          value += node.params;
        }

        node.value = parseValue(value, options);
      }

      // `@color :blue;`
      if (
        !["page", "nest", "keyframes"].includes(node.name) &&
        node.params?.[0] === ":"
      ) {
        node.variable = true;

        let text = node.raws.params;
        if (text.startsWith(":")) {
          text = text.slice(1);
          if (text) {
            node.value = parseValue(text, options);
          }
        }

        node.raws.afterName += ":";
      }

      // Less variable
      if (node.variable) {
        delete node.params;

        if (!node.value) {
          delete node.value;
        }

        return node;
      }
    }
  }

  if (node.type === "css-atrule" && params.length > 0) {
    const { name } = node;

    if (name === "warn" || name === "error") {
      node.params = {
        type: "media-unknown",
        value: params,
      };

      return node;
    }

    if (name === "extend" || name === "nest") {
      const optionalFlag = /\s+!optional$/.exec(params);
      if (optionalFlag) {
        node.optional = true;
        params = params.slice(0, optionalFlag.index);
      }

      node.selector = parseSelector(params);
      delete node.params;

      return node;
    }

    if (name === "at-root") {
      if (/^\(\s*(?:without|with)\s*:.+\)$/s.test(params)) {
        node.params = parseValue(params, options);
      } else {
        node.selector = parseSelector(params);
        delete node.params;
      }

      return node;
    }

    const lowercasedName = name.toLowerCase();
    if (isModuleRuleName(lowercasedName)) {
      node.import = true;
      delete node.filename;
      node.params = parseValue(params, options);
      return node;
    }

    if (
      [
        "namespace",
        "supports",
        "if",
        "else",
        "for",
        "each",
        "while",
        "debug",
        "mixin",
        "include",
        "function",
        "return",
        "define-mixin",
        "add-mixin",
      ].includes(name)
    ) {
      // Remove unnecessary spaces in SCSS variable arguments
      // Move spaces after the `...`, so we can keep the range correct
      params = params.replace(/(\$\S+?)(\s+)?\.{3}/, "$1...$2");
      // Remove unnecessary spaces before SCSS control, mixin and function directives
      // Move spaces after the `(`, so we can keep the range correct
      // Only match the first function call at the beginning, not nested ones
      params = params.replace(/^(?!if)([^"'\s(]+)(\s+)\(/, "$1($2");

      node.value = parseValue(params, options);
      delete node.params;

      return node;
    }

    if (["media", "custom-media"].includes(lowercasedName)) {
      if (params.includes("#{")) {
        // Workaround for media at rule with scss interpolation
        return {
          type: "media-unknown",
          value: params,
        };
      }

      node.params = parseMediaQuery(params);

      return node;
    }

    node.params = params;

    return node;
  }

  return node;
}

/**
@param {typeof cssParse} parseSyntax
*/
function createParser(parseSyntax) {
  /**
  @param {string} text
  */
  const parse = (text, options = {}) => {
    const { frontMatter, content: textToParse } = parseFrontMatter(text);

    let result;

    try {
      result = parseSyntax(textToParse, {
        // Prevent file access https://github.com/postcss/postcss/blob/5a8174feb01de7a1fac6ccbb4ecd3376ebb3834a/lib/previous-map.js#L28
        map: false,
      });
    } catch (/** @type {any} */ error) {
      const { name, reason, line, column } = error;
      /* c8 ignore 3 */
      if (typeof line !== "number") {
        throw error;
      }

      throw createError(`${name}: ${reason}`, {
        loc: { start: { line, column } },
        cause: error,
      });
    }

    // @ts-expect-error -- Expected
    result.type = `css-${result.type}`;
    result.walk((node) => {
      // @ts-expect-error -- Expected
      node.type = `css-${node.type}`;
      parseNestedCSS(parse, node, options);
    });

    options.originalText = text;

    calculateLoc(result, text);

    if (frontMatter) {
      // @ts-expect-error -- Expected
      result.frontMatter = {
        ...frontMatter,
        type: "front-matter",
        source: {
          startOffset: frontMatter.start.index,
          endOffset: frontMatter.end.index,
        },
      };
    }

    return result;
  };

  const parser = {
    astFormat: "postcss",
    hasPragma,
    hasIgnorePragma,
    locStart,
    locEnd,
    parse,
  };

  return parser;
}

export const css = /* #__PURE__ */ createParser(cssParse);
export const less = /* #__PURE__ */ createParser(lessParse);
export const scss = /* #__PURE__ */ createParser(scssParse);
