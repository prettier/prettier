import {
  breakParent,
  conditionalGroup,
  group,
  indent,
  join,
  line,
  softline,
  willBreak,
} from "../../document/index.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { hasNode } from "../utilities/has-node.js";
import { printBinaryishExpression } from "./binaryish.js";
import { printTrailingComma } from "./miscellaneous.js";

/** @import AstPath from "../../common/ast-path.js" */

function printAngular(path, options, print) {
  const { node } = path;

  // Angular nodes always starts with `NG`
  if (!node.type.startsWith("NG")) {
    return;
  }

  switch (node.type) {
    case "NGRoot":
      return node.node ? print("node") : options.originalText;
    case "NGDeferredBlockParameters": {
      // Angular groups triggers by phase, which can be interleaved in the input.
      const triggers = ["triggers", "prefetchTriggers", "hydrateTriggers"]
        .flatMap((key) => path.map(({ node }) => ({ node, doc: print() }), key))
        .sort((a, b) => a.node.start - b.node.start);
      const parts = [];
      let offset = 0;
      for (const { node: trigger, doc } of triggers) {
        const gap = options.originalText.slice(offset, trigger.start);
        parts.push(gap.trim() === ";" ? [";", line] : gap, doc);
        offset = trigger.end;
      }
      return [
        indent([softline, ...parts, options.originalText.slice(offset)]),
        softline,
      ];
    }
    case "NGViewportDeferredTrigger":
      if (node.options) {
        const text = options.originalText.slice(node.start, node.end);
        const argument = print("options");
        return [
          willBreak(argument) ? breakParent : "",
          text.slice(0, text.indexOf("(")).trimEnd(),
          conditionalGroup([
            ["(", argument, ")"],
            ["(", group(argument, { shouldBreak: true }), ")"],
            group(
              [
                "(",
                indent([line, argument]),
                printTrailingComma(options, "all"),
                line,
                ")",
              ],
              { shouldBreak: true },
            ),
          ]),
        ];
      }
      return options.originalText.slice(node.start, node.end);
    case "NGIdleDeferredTrigger":
    case "NGTimerDeferredTrigger":
    case "NGImmediateDeferredTrigger":
    case "NGNeverDeferredTrigger":
    case "NGInteractionDeferredTrigger":
    case "NGHoverDeferredTrigger":
    case "NGBoundDeferredTrigger":
      return options.originalText.slice(node.start, node.end);
    case "NGPipeExpression":
      return printBinaryishExpression(path, options, print);
    case "NGChainedExpression":
      return group(
        join(
          [";", line],
          path.map(
            () => (hasNgSideEffect(path) ? print() : ["(", print(), ")"]),
            "expressions",
          ),
        ),
      );
    case "NGEmptyExpression":
      return "";
    case "NGMicrosyntax":
      return path.map(
        () => [
          path.isFirst ? "" : isNgForOf(path) ? " " : [";", line],
          print(),
        ],
        "body",
      );
    case "NGMicrosyntaxKey":
      return /^[$_a-z][\w$]*(?:-[$_a-z][\w$])*$/i.test(node.name)
        ? node.name
        : JSON.stringify(node.name);
    case "NGMicrosyntaxExpression":
      return [
        print("expression"),
        node.alias === null ? "" : [" as ", print("alias")],
      ];
    case "NGMicrosyntaxKeyedExpression": {
      const { index, parent } = path;
      // https://github.com/prettier/angular-estree-parser/issues/267
      const shouldNotPrintColon =
        isNgForOf(path) ||
        isNgForOfTrack(path) ||
        (parent.body[0].type === "NGMicrosyntaxExpression" &&
          (node.key.name === "then" ||
            node.key.name === "else" ||
            node.key.name === "as" ||
            (index === 2 && node.key.name === "track")));
      return [
        print("key"),
        shouldNotPrintColon ? " " : ": ",
        print("expression"),
      ];
    }
    case "NGMicrosyntaxLet":
      return [
        "let ",
        print("key"),
        node.value === null ? "" : [" = ", print("value")],
      ];
    case "NGMicrosyntaxAs":
      return [print("key"), " as ", print("alias")];
    default:
      /* c8 ignore next */
      throw new UnexpectedNodeError(node, "Angular");
  }
}

function isNgForOf({ node, index }) {
  return (
    node.type === "NGMicrosyntaxKeyedExpression" &&
    node.key.name === "of" &&
    index === 1
  );
}

function isNgForOfTrack(path) {
  const { node } = path;
  return (
    path.parent.body[1].key.name === "of" &&
    node.type === "NGMicrosyntaxKeyedExpression" &&
    node.key.name === "track" &&
    node.key.type === "NGMicrosyntaxKey"
  );
}

const hasSideEffect = createTypeCheckFunction([
  "CallExpression",
  "OptionalCallExpression",
  "AssignmentExpression",
  "UpdateExpression",
]);
/** identify if an angular expression seems to have side effects */
/**
 * @param {AstPath} path
 * @returns {boolean}
 */
function hasNgSideEffect({ node }) {
  return hasNode(node, hasSideEffect);
}

export { printAngular };
