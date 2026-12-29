import {
  dedent,
  group,
  hardline,
  ifBreak,
  indent,
  join,
  removeLines,
  softline,
} from "../../../document/index.js";
import { locEnd } from "../../loc.js";
import {
  hasComposesNode,
  insideIcssRuleNode,
  isAtWordPlaceholderNode,
  isTemplatePropNode,
  lastLineHasInlineComment,
  maybeToLowerCase,
} from "../../utilities/index.js";
import printSequence from "../sequence.js";
import {
  hasTrailingListComment,
  shouldBreakList,
} from "../value/parenthesized-value-group.js";

function printCssDeclaration(path, options, print) {
  const { node, parent } = path;

  const { between: rawBetween } = node.raws;
  const trimmedBetween = rawBetween.trim();
  const isColon = trimmedBetween === ":";
  const hasLeadingComment =
    options.parser === "scss" &&
    node.prop.startsWith("$") &&
    node.value.type === "value-root" &&
    /^:[ \t]*\n\s*\/\//.test(trimmedBetween);
  const valueGroup = node.value?.group?.group;
  const isList = valueGroup?.type === "value-paren_group" && !valueGroup.open;
  const endsWithLineComment =
    valueGroup?.type === "value-comma_group" &&
    valueGroup.groups.at(-1)?.inline;

  // The value parser drops the final empty comma group, but its comma is
  // significant in a custom property or a single-item SCSS list.
  const preserveTrailingComma =
    (node.prop.startsWith("--") ||
      (hasLeadingComment && !isList && !endsWithLineComment)) &&
    node.value.type === "value-root" &&
    node.value.text.trimEnd().endsWith(",");

  const hasSpaceAfterColon = rawBetween.endsWith(" ") && isColon;
  const isValueAllSpace =
    typeof node.value === "string" && /^ *$/.test(node.value);
  let value = typeof node.value === "string" ? node.value : print("value");

  value = hasComposesNode(node) ? removeLines(value) : value;

  if (
    !isColon &&
    lastLineHasInlineComment(trimmedBetween) &&
    !path.call(
      () => shouldBreakList(path) || hasTrailingListComment(path, options),
      "value",
      "group",
      "group",
    )
  ) {
    value = indent([hardline, dedent(value)]);
  }

  const parts = [
    node.raws.before.replaceAll(/[\s;]/g, ""),
    // Less variable
    (parent.type === "css-atrule" && parent.variable) ||
    insideIcssRuleNode(path)
      ? node.prop
      : maybeToLowerCase(node.prop),
  ];

  if (trimmedBetween.startsWith("//")) {
    parts.push(" ");
  }

  if (hasLeadingComment && (isList || preserveTrailingComma)) {
    // PostCSS stores comments before the first list item with the colon.
    const lines = trimmedBetween.split("\n").map((line) => line.trim());
    parts.push(indent(join(hardline, lines)));
  } else {
    parts.push(trimmedBetween);
  }

  if (!(
    node.extend ||
    isValueAllSpace ||
    (!hasSpaceAfterColon &&
      node.isNested &&
      (isAtWordPlaceholderNode(node.value.group.group) ||
        isAtWordPlaceholderNode(node.value.group.group.groups?.[0])))
  )) {
    parts.push(" ");
  }

  if (options.parser === "less" && node.extend && node.selector) {
    parts.push(
      node.selector.nodes.length > 1
        ? group([
            "extend(",
            indent([softline, print("selector")]),
            softline,
            ")",
          ])
        : ["extend(", print("selector"), ")"],
    );
  }

  parts.push(value);

  if (preserveTrailingComma) {
    parts.push(",");
  }

  if (node.raws.important) {
    const directive = `${isValueAllSpace ? "" : " "}!important`;
    parts.push(node.raws.important.replace(/\s*!\s*important/i, directive));
  } else if (node.important) {
    parts.push(" !important");
  }

  if (node.raws.scssDefault) {
    parts.push(node.raws.scssDefault.replace(/\s*!default/i, " !default"));
  } else if (node.scssDefault) {
    parts.push(" !default");
  }

  if (node.raws.scssGlobal) {
    parts.push(node.raws.scssGlobal.replace(/\s*!global/i, " !global"));
  } else if (node.scssGlobal) {
    parts.push(" !global");
  }

  if (node.nodes) {
    parts.push([
      " {",
      node.nodes.length > 0
        ? indent([softline, printSequence(path, options, print)])
        : "",
      softline,
      "}",
    ]);
  } else if (!(
    isTemplatePropNode(node) &&
    !parent.raws.semicolon &&
    options.originalText[locEnd(node) - 1] !== ";"
  )) {
    parts.push(
      options.__isHTMLStyleAttribute && path.isLast ? ifBreak(";") : ";",
    );
  }

  return parts;
}

export { printCssDeclaration };
