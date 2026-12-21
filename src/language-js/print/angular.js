import {
  breakParent,
  conditionalGroup,
  group,
  indent,
  join,
  line,
  printDocToString,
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
    case "NGDeferredParameters": {
      // Preserve the phase, delimiters and original duration units.
      let offset = 0;
      const triggers = path.map(({ node: trigger }) => {
        const prefix = options.originalText.slice(offset, trigger.start);
        offset = trigger.end;
        const separator = prefix.indexOf(";");
        return separator === -1
          ? [prefix, print()]
          : [";", line, prefix.slice(separator + 1).trimStart(), print()];
      }, "triggers");
      return [
        indent([softline, ...triggers, options.originalText.slice(offset)]),
        softline,
      ];
    }
    case "NGViewportTrigger":
      if (node.options) {
        const argument = print("options");
        return [
          willBreak(argument) ? breakParent : "",
          "viewport",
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
    case "NGIdleTrigger":
    case "NGTimerTrigger":
    case "NGImmediateTrigger":
    case "NGNeverTrigger":
    case "NGInteractionTrigger":
    case "NGHoverTrigger":
    case "NGWhenTrigger":
      return options.originalText.slice(node.start, node.end);
    case "NGErrorParameters": {
      const expression = group(print("expression"));
      // A line break inside the condition would change what Angular reads.
      const { formatted } = printDocToString(expression, {
        ...options,
        printWidth: Number.POSITIVE_INFINITY,
      });
      return /[\r\n\u2028\u2029]/u.test(formatted)
        ? options.originalText
        : ["when ", formatted];
    }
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
