const colorAdjusterFunctions = new Set([
  "red",
  "green",
  "blue",
  "alpha",
  "a",
  "rgb",
  "hue",
  "h",
  "saturation",
  "s",
  "lightness",
  "l",
  "whiteness",
  "w",
  "blackness",
  "b",
  "tint",
  "shade",
  "blend",
  "blenda",
  "contrast",
  "hsl",
  "hsla",
  "hwb",
  "hwba",
]);

function getPropOfDeclNode(path) {
  return path
    .findAncestor((node) => node.type === "css-decl")
    ?.prop?.toLowerCase();
}

const wideKeywords = new Set(["initial", "inherit", "unset", "revert"]);
function isWideKeywords(value) {
  return wideKeywords.has(value.toLowerCase());
}

const nthPseudoClasses = new Set([
  ":nth-child",
  ":nth-last-child",
  ":nth-of-type",
  ":nth-last-of-type",
]);
function isNthPseudoClassNode(node) {
  return (
    node?.type === "selector-pseudo" &&
    nthPseudoClasses.has(node.value.toLowerCase())
  );
}

function isKeyframeAtRuleKeywords(path, value) {
  const atRuleAncestorNode = path.findAncestor(
    (node) => node.type === "css-atrule",
  );
  return (
    atRuleAncestorNode?.name?.toLowerCase().endsWith("keyframes") &&
    ["from", "to"].includes(value.toLowerCase())
  );
}

function maybeToLowerCase(value) {
  return value.includes("$") ||
    value.includes("@") ||
    value.includes("#") ||
    value.startsWith("%") ||
    value.startsWith("--") ||
    value.startsWith(":--") ||
    (value.includes("(") && value.includes(")"))
    ? value
    : value.toLowerCase();
}

function insideValueFunctionNode(path, functionName) {
  const funcAncestorNode = path.findAncestor(
    (node) => node.type === "value-func",
  );
  return funcAncestorNode?.value?.toLowerCase() === functionName;
}

// https://github.com/css-modules/icss
function insideIcssRuleNode(path) {
  return path.hasAncestor((node) => {
    if (node.type !== "css-rule") {
      return false;
    }

    const selector = node.raws?.selector;
    return (
      selector &&
      (selector.startsWith(":import") || selector.startsWith(":export"))
    );
  });
}

function insideAtRuleNode(path, atRuleNameOrAtRuleNames) {
  const atRuleNames = Array.isArray(atRuleNameOrAtRuleNames)
    ? atRuleNameOrAtRuleNames
    : [atRuleNameOrAtRuleNames];
  const atRuleAncestorNode = path.findAncestor(
    (node) => node.type === "css-atrule",
  );

  return (
    atRuleAncestorNode &&
    atRuleNames.includes(atRuleAncestorNode.name.toLowerCase())
  );
}

function insideURLFunctionInImportAtRuleNode(path) {
  const { node } = path;
  return (
    node.groups[0]?.value === "url" &&
    node.groups.length === 2 &&
    path.findAncestor((node) => node.type === "css-atrule")?.name === "import"
  );
}

function isURLFunctionNode(node) {
  return node.type === "value-func" && node.value.toLowerCase() === "url";
}

function isVarFunctionNode(node) {
  return node.type === "value-func" && node.value.toLowerCase() === "var";
}

function isDetachedRulesetDeclarationNode(node) {
  const { selector } = node;
  // If a Less file ends up being parsed with the SCSS parser, Less
  // variable declarations will be parsed as atrules with names ending
  // with a colon, so keep the original case then.
  /* c8 ignore next 3 */
  if (!selector) {
    return false;
  }

  return (
    (typeof selector === "string" && /^@.+:.*$/.test(selector)) ||
    (selector.value && /^@.+:.*$/.test(selector.value))
  );
}

function isForKeywordNode(node) {
  return (
    node.type === "value-word" &&
    ["from", "through", "end"].includes(node.value)
  );
}

function isIfElseKeywordNode(node) {
  return (
    node.type === "value-word" && ["and", "or", "not"].includes(node.value)
  );
}

function isEachKeywordNode(node) {
  return node.type === "value-word" && node.value === "in";
}

function isMultiplicationNode(node) {
  return node.type === "value-operator" && node.value === "*";
}

function isDivisionNode(node) {
  return node?.type === "value-operator" && node.value === "/";
}

function isAdditionNode(node) {
  return node?.type === "value-operator" && node.value === "+";
}

function isSubtractionNode(node) {
  return node.type === "value-operator" && node.value === "-";
}

function isModuloNode(node) {
  return node.type === "value-operator" && node.value === "%";
}

function isMathOperatorNode(node) {
  return (
    isMultiplicationNode(node) ||
    isDivisionNode(node) ||
    isAdditionNode(node) ||
    isSubtractionNode(node) ||
    isModuloNode(node)
  );
}

function isEqualityOperatorNode(node) {
  return node.type === "value-word" && ["==", "!="].includes(node.value);
}

function isRelationalOperatorNode(node) {
  return (
    node.type === "value-word" && ["<", ">", "<=", ">="].includes(node.value)
  );
}

function isSCSSControlDirectiveNode(node, options) {
  return (
    options.parser === "scss" &&
    node.type === "css-atrule" &&
    ["if", "else", "for", "each", "while"].includes(node.name)
  );
}

function isDetachedRulesetCallNode(node) {
  return node.raws?.params && /^\(\s*\)$/.test(node.raws.params);
}

function isTemplatePlaceholderNode(node) {
  return node.name.startsWith("prettier-placeholder");
}

function isTemplatePropNode(node) {
  return node.prop.startsWith("@prettier-placeholder");
}

function isPostcssSimpleVarNode(currentNode, nextNode) {
  return (
    currentNode.value === "$$" &&
    currentNode.type === "value-func" &&
    nextNode?.type === "value-word" &&
    !nextNode.raws.before
  );
}

function hasComposesNode(node) {
  return (
    node.value?.type === "value-root" &&
    node.value.group?.type === "value-value" &&
    node.prop.toLowerCase() === "composes"
  );
}

function hasParensAroundNode(node) {
  return (
    node.value?.group?.group?.type === "value-paren_group" &&
    node.value.group.group.open !== null &&
    node.value.group.group.close !== null
  );
}

function hasEmptyRawBefore(node) {
  return node?.raws?.before === "";
}

// The SCSS parser attaches a comment before a map entry to that entry's group
function skipLeadingComments(groups) {
  const start = groups.findIndex((group) => group.type !== "value-comment");
  return start === -1 ? [] : groups.slice(start);
}

function isKeyValuePairNode(node) {
  return (
    node.type === "value-comma_group" &&
    node.groups &&
    skipLeadingComments(node.groups)[1]?.type === "value-colon"
  );
}

// `key: (…)` in an open paren group: the paren group dedents the whole entry,
// since its value is already indented by its own parentheses
function isDedentedMapEntryNode(node, parentNode) {
  if (
    parentNode?.type !== "value-paren_group" ||
    !parentNode.open ||
    !isKeyValuePairNode(node)
  ) {
    return false;
  }

  const [key, , value] = skipLeadingComments(node.groups);
  return (
    key.type !== "value-paren_group" && value?.type === "value-paren_group"
  );
}

function isKeyValuePairInParenGroupNode(node) {
  return (
    node.type === "value-paren_group" &&
    node.groups?.[0] &&
    isKeyValuePairNode(node.groups[0])
  );
}

function isSCSSMapItemNode(path, options) {
  if (options.parser !== "scss") {
    return false;
  }

  const { node } = path;

  // Ignore empty item (i.e. `$key: ()`)
  if (node.groups.length === 0) {
    return false;
  }

  // A parenthesized scalar (i.e. `$key: (value)`) isn't a single-item list.
  if (
    node.type === "value-paren_group" &&
    node.open &&
    node.close &&
    node.groups.length === 1 &&
    node.groups[0].type !== "value-comma_group"
  ) {
    return false;
  }

  const parentNode = path.parent;

  // Don't treat SCSS if function arguments as maps (`if(sass(condition): value; else: value)`)
  // https://sass-lang.com/documentation/breaking-changes/if-function/
  if (
    parentNode &&
    parentNode.type === "value-func" &&
    parentNode.value === "if"
  ) {
    return false;
  }

  const parentParentNode = path.grandparent;

  // Check open parens contain key/value pair (i.e. `(key: value)` and `(key: (value, other-value)`)
  if (
    !isKeyValuePairInParenGroupNode(node) &&
    !(parentParentNode && isKeyValuePairInParenGroupNode(parentParentNode))
  ) {
    return false;
  }

  const declNode = path.findAncestor((node) => node.type === "css-decl");

  // SCSS map declaration (i.e. `$map: (key: value, other-key: other-value)`)
  if (declNode?.prop?.startsWith("$")) {
    return true;
  }

  // List as value of key inside SCSS map (i.e. `$map: (key: (value other-value other-other-value))`)
  if (isKeyValuePairInParenGroupNode(parentParentNode)) {
    // If there is any operator in the value, it is not a map item
    if (parentNode.groups.some((node) => isMathOperatorNode(node))) {
      return false;
    }

    return true;
  }

  // SCSS Map is argument of function (i.e. `func((key: value, other-key: other-value))`)
  if (parentParentNode.type === "value-func") {
    return true;
  }

  return false;
}

function isInlineValueCommentNode(node) {
  return node.type === "value-comment" && node.inline;
}

function isHashNode(node) {
  return node.type === "value-word" && node.value === "#";
}

function isLeftCurlyBraceNode(node) {
  return node.type === "value-word" && node.value === "{";
}

function isRightCurlyBraceNode(node) {
  return node.type === "value-word" && node.value === "}";
}

function isWordNode(node) {
  return ["value-word", "value-atword"].includes(node.type);
}

function isColonNode(node) {
  return node?.type === "value-colon";
}

function isKeyInValuePairNode(node, parentNode) {
  if (!isKeyValuePairNode(parentNode)) {
    return false;
  }

  const { groups } = parentNode;
  const index = groups.indexOf(node);

  /* c8 ignore next 3 */
  if (index === -1) {
    return false;
  }

  return isColonNode(groups[index + 1]);
}

function isMediaAndSupportsKeywords(node) {
  return node.value && ["not", "and", "or"].includes(node.value.toLowerCase());
}

function isColorAdjusterFuncNode(node) {
  if (node.type !== "value-func") {
    return false;
  }

  return colorAdjusterFunctions.has(node.value.toLowerCase());
}

function scanInlineComments(text) {
  let hasAny = false;
  let hasOnCurrentLine = false;
  const { length } = text;

  for (let i = 0; i < length; i++) {
    const char = text[i];

    if (char === "\n" || char === "\r") {
      hasOnCurrentLine = false;
      continue;
    }

    if (char === '"' || char === "'") {
      const quote = char;
      for (i++; i < length; i++) {
        switch (text[i]) {
          case "\\":
            i++;
            continue;
          case quote:
            break;
          case "\n":
          case "\r":
            hasOnCurrentLine = false;
            continue;
          default:
            continue;
        }
        break;
      }
      continue;
    }

    if (char === "/" && text[i + 1] === "*") {
      const endIndex = text.indexOf("*/", i + 2);
      if (endIndex === -1) {
        if (text.includes("\n", i + 2) || text.includes("\r", i + 2)) {
          hasOnCurrentLine = false;
        }
        break;
      }
      const commentBody = text.slice(i + 2, endIndex);
      if (commentBody.includes("\n") || commentBody.includes("\r")) {
        hasOnCurrentLine = false;
      }
      i = endIndex + 1;
      continue;
    }

    if (char === "/" && text[i + 1] === "/") {
      hasAny = true;
      hasOnCurrentLine = true;
      for (i += 2; i < length; i++) {
        if (text[i] === "\n" || text[i] === "\r") {
          hasOnCurrentLine = false;
          break;
        }
      }
      continue;
    }

    if (
      (char === "u" || char === "U") &&
      (i === 0 || !/[\w$-]/.test(text[i - 1])) &&
      text.slice(i, i + 4).toLowerCase() === "url("
    ) {
      let j = i + 4;
      while (j < length && /\s/.test(text[j])) {
        if (text[j] === "\n" || text[j] === "\r") {
          hasOnCurrentLine = false;
        }
        j++;
      }
      if (j < length && text[j] !== '"' && text[j] !== "'") {
        for (; j < length; j++) {
          switch (text[j]) {
            case "\\":
              j++;
              continue;
            case ")":
              break;
            case "\n":
            case "\r":
              hasOnCurrentLine = false;
              continue;
            default:
              continue;
          }
          break;
        }
        i = j;
      } else {
        i = j - 1;
      }
    }
  }

  return { hasAny, hasOnLastLine: hasOnCurrentLine };
}

function hasInlineComment(text) {
  return scanInlineComments(text).hasAny;
}

function lastLineHasInlineComment(text) {
  return scanInlineComments(text).hasOnLastLine;
}

function isAtWordPlaceholderNode(node) {
  return (
    node?.type === "value-atword" &&
    node.value.startsWith("prettier-placeholder-")
  );
}

function isConfigurationNode(node, parentNode) {
  if (
    node.open?.value !== "(" ||
    node.close?.value !== ")" ||
    node.groups.some((group) => group.type !== "value-comma_group")
  ) {
    return false;
  }
  if (parentNode.type === "value-comma_group") {
    const prevIdx = parentNode.groups.indexOf(node) - 1;
    const maybeWithNode = parentNode.groups[prevIdx];
    if (
      maybeWithNode?.type === "value-word" &&
      maybeWithNode.value === "with"
    ) {
      return true;
    }
  }
  return false;
}

function isParenGroupNode(node) {
  return (
    node.type === "value-paren_group" &&
    node.open?.value === "(" &&
    node.close?.value === ")"
  );
}

export {
  getPropOfDeclNode,
  hasComposesNode,
  hasEmptyRawBefore,
  hasInlineComment,
  hasParensAroundNode,
  insideAtRuleNode,
  insideIcssRuleNode,
  insideURLFunctionInImportAtRuleNode,
  insideValueFunctionNode,
  isAdditionNode,
  isAtWordPlaceholderNode,
  isColonNode,
  isColorAdjusterFuncNode,
  isConfigurationNode,
  isDedentedMapEntryNode,
  isDetachedRulesetCallNode,
  isDetachedRulesetDeclarationNode,
  isDivisionNode,
  isEachKeywordNode,
  isEqualityOperatorNode,
  isForKeywordNode,
  isHashNode,
  isIfElseKeywordNode,
  isInlineValueCommentNode,
  isKeyframeAtRuleKeywords,
  isKeyInValuePairNode,
  isKeyValuePairNode,
  isLeftCurlyBraceNode,
  isMathOperatorNode,
  isMediaAndSupportsKeywords,
  isMultiplicationNode,
  isNthPseudoClassNode,
  isParenGroupNode,
  isPostcssSimpleVarNode,
  isRelationalOperatorNode,
  isRightCurlyBraceNode,
  isSCSSControlDirectiveNode,
  isSCSSMapItemNode,
  isSubtractionNode,
  isTemplatePlaceholderNode,
  isTemplatePropNode,
  isURLFunctionNode,
  isVarFunctionNode,
  isWideKeywords,
  isWordNode,
  lastLineHasInlineComment,
  maybeToLowerCase,
};
