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
import isModuleRuleName from "./utilities/is-module-rule-name.js";
import isScssNestedPropertyNode from "./utilities/is-scss-nested-property-node.js";

const DEFAULT_SCSS_DIRECTIVE = /(\s*)(!default).*$/;
const GLOBAL_SCSS_DIRECTIVE = /(\s*)(!global).*$/;

function parseLessVariableValue(node, value, options) {
  const text = value.trim();
  if (text.startsWith("&")) {
    node.selector = parseSelector(text);
    delete node.value;
  } else {
    node.value = parseValue(value, options);
  }
}

function parseLessMixinArgument(parse, node, options) {
  const { params } = node.raws;
  if (
    node.raws.afterName.trim() ||
    !/^\(\s*\{/u.test(params) ||
    !/\}\s*\)$/u.test(params)
  ) {
    return;
  }

  // Keep offsets in the detached ruleset relative to the original file so
  // comments and prettier-ignore can still slice the source text.
  const openBrace = params.indexOf("{");
  const start =
    node.source.start.offset +
    node.raws.identifier.length +
    node.name.length +
    node.raws.afterName.length +
    openBrace;
  const block = params.slice(openBrace, params.lastIndexOf("}") + 1);
  if (!options.originalText.startsWith(block, start)) {
    return;
  }
  const prefix = replaceNonLineBreaksWithSpace(
    options.originalText.slice(0, start),
  );
  try {
    const text = prefix + block;
    const { nodes } = parse(text, { ...options, originalText: text });
    if (
      nodes.length === 1 &&
      nodes[0].type === "css-rule" &&
      !nodes[0].selector
    ) {
      return {
        type: "css-rule",
        nodes: nodes[0].nodes,
        source: nodes[0].source,
      };
    }
  } catch {
    // Other argument lists can start and end with a ruleset.
  }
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

    if (options.parser === "less" && node.variable) {
      parseLessVariableValue(node, value, options);
    } else {
      node.value = parseValue(value, options);
    }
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
        const argument = parseLessMixinArgument(parse, node, options);
        if (argument) {
          node.value = argument;
          delete node.params;
          return node;
        }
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
        return node;
      }
    }

    // only CSS support custom-selector
    if (options.parser === "css" && node.name === "custom-selector") {
      const { params } = node;
      const match = params.match(/^(?<customSelector>:--\S+)\s/);
      if (match) {
        const { customSelector } = match.groups;
        node.customSelector = customSelector;
        node.selector = parseSelector(
          params.slice(customSelector.length).trim(),
        );
        delete node.params;
        return node;
      }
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

        parseLessVariableValue(node, value, options);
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
            parseLessVariableValue(node, text, options);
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
