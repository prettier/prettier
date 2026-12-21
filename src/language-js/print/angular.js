import { group, hardline, join, line } from "../../document/index.js";
import UnexpectedNodeError from "../../utilities/unexpected-node-error.js";
import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { hasNode } from "../utilities/has-node.js";
import { printBinaryishExpression } from "./binaryish.js";
import printCallArguments from "./call-arguments.js";
import { printCallExpression } from "./call-expression.js";

/** @import AstPath from "../../common/ast-path.js" */

function printAngular(path, options, print) {
  const { node } = path;

  // Angular nodes always starts with `NG`
  if (!node.type.startsWith("NG")) {
    return;
  }

  switch (node.type) {
    case "NGRoot":
      return print("node");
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

    case "NGDeferredBlockParameters": {
      const parts = [];
      for (const property of [
        "triggers",
        "prefetchTriggers",
        "hydrateTriggers",
      ]) {
        const triggers = node[property];
        if (triggers.length === 0) {
          continue;
        }

        parts.push(join(",", path.map(print, property)));
      }

      return join(hardline, parts);
    }

    case "NGViewportDeferredTrigger":
      return ["viewport", node.options ? ["(", print("options"), ")"] : ""];

    case "NGIdleDeferredTrigger":
      return "on idle";
    case "NGTimerDeferredTrigger":
    case "NGImmediateDeferredTrigger":
    case "NGHoverDeferredTrigger":
    case "NGBoundDeferredTrigger":
      return node.raw;

    case "NGNeverDeferredTrigger":
      return "never";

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
