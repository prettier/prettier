import { group, join, lineSuffixBoundary } from "../../document/index.js";
import needsParentheses from "../parentheses/needs-parentheses.js";
import {
  getCallArguments,
  iterateCallArgumentsPath,
} from "../utilities/call-arguments.js";
import { hasComment } from "../utilities/comments.js";
import { isMemberish } from "../utilities/is-memberish.js";
import { isNodeMatches } from "../utilities/is-node-matches.js";
import { isTemplateOnItsOwnLine } from "../utilities/is-template-on-its-own-line.js";
import {
  isCallExpression,
  isExternalModuleReference,
  isImportType,
  isStringLiteral,
} from "../utilities/node-types.js";
import { isTestCall } from "../utilities/test-libraries.js";
import printCallArguments from "./call-arguments.js";
import printMemberChain from "./member-chain.js";
import { printOptionalToken } from "./miscellaneous.js";

/*
- `NewExpression`
- `ImportExpression`
- `OptionalCallExpression`
- `CallExpression`
- `TSImportType` (TypeScript)
- `TSExternalModuleReference` (TypeScript)
- `ImportType` (Flow)
- `ExternalModuleReference` (Flow)
- `DeclareClassExtendsCall` (Flow)
*/
function printCallExpression(path, options, print) {
  const { node } = path;
  const isNewExpression = node.type === "NewExpression";

  const optional = printOptionalToken(path);
  const args = getCallArguments(node);
  // `TSImportType.typeArguments` is after `qualifier`, not before the "arguments"
  const typeArgumentsDoc =
    node.type !== "TSImportType" && node.typeArguments
      ? [print("typeArguments"), lineSuffixBoundary]
      : "";

  const isTemplateLiteralSingleArg =
    args.length === 1 && isTemplateOnItsOwnLine(args[0], options.originalText);

  if (
    isTemplateLiteralSingleArg ||
    // Don't break simple `import()` with long module name
    isSimpleModuleImport(path) ||
    // Dangling comments are not handled, all these special cases should have arguments #9668
    // We want to keep CommonJS- and AMD-style require calls, and AMD-style
    // define calls, as a unit.
    // e.g. `define(["some/lib"], (lib) => {`
    isCommonsJsOrAmdModuleDefinition(path) ||
    // Keep test declarations on a single line
    // e.g. `it('long name', () => {`
    isTestCall(node, path.parent)
  ) {
    const printed = [];
    iterateCallArgumentsPath(path, () => {
      printed.push(print());
    });
    if (!(isTemplateLiteralSingleArg && printed[0].label?.embed)) {
      return [
        printCallee(path, print),
        optional,
        typeArgumentsDoc,
        "(",
        join(", ", printed),
        ")",
      ];
    }
  }

  const isDynamicImportLike =
    node.type === "ImportExpression" ||
    isImportType(node) ||
    isExternalModuleReference(node);

  // We detect calls on member lookups and possibly print them in a
  // special chain format. See `printMemberChain` for more info.
  if (
    !isDynamicImportLike &&
    !isNewExpression &&
    isMemberChainCallee(path, options)
  ) {
    return printMemberChain(path, options, print);
  }

  const contents = [
    printCallee(path, print),
    optional,
    typeArgumentsDoc,
    printCallArguments(path, options, print),
  ];

  // We group here when the callee is itself a call expression.
  // See `isLongCurriedCallExpression` for more info.
  if (isDynamicImportLike || isCallExpression(node.callee)) {
    return group(contents);
  }

  return contents;
}

function printCallee(path, print) {
  const { node } = path;

  if (node.type === "ImportExpression") {
    return `import${node.phase ? `.${node.phase}` : ""}${node.sync ? ".sync" : ""}`;
  }

  if (isImportType(node)) {
    return "import";
  }

  if (isExternalModuleReference(node)) {
    return "require";
  }

  return [
    node.type === "NewExpression" ? "new " : "",
    print("callee"),
    lineSuffixBoundary,
  ];
}

const moduleImportCallees = [
  "require",
  "require.resolve",
  "require.resolve.paths",
  "import.meta.resolve",
];
function isSimpleModuleImport(path) {
  const { node } = path;

  if (!(
    // `import("foo")` and `import.{defer,source}("foo")`
    node.type === "ImportExpression" ||
    // `type foo = import("foo")`
    isImportType(node) ||
    // `import type A = require("foo")`
    isExternalModuleReference(node) ||
    // `require("foo")`
    // `require.resolve("foo")`
    // `require.resolve.paths("foo")`
    // `import.meta.resolve("foo")`
    (node.type === "CallExpression" &&
      !node.optional &&
      isNodeMatches(node.callee, moduleImportCallees))
  )) {
    return false;
  }

  const args = getCallArguments(node);

  return args.length === 1 && isStringLiteral(args[0]) && !hasComment(args[0]);
}

function isCommonsJsOrAmdModuleDefinition(path) {
  const { node } = path;

  if (node.type !== "CallExpression" || node.optional) {
    return false;
  }

  if (node.callee.type !== "Identifier") {
    return false;
  }

  const args = getCallArguments(node);

  // AMD module
  if (node.callee.name === "require") {
    return (
      ((args.length === 1 && isStringLiteral(args[0])) || args.length > 1) &&
      !hasComment(args[0])
    );
  }

  // CommonJS module
  if (
    node.callee.name === "define" &&
    path.parent.type === "ExpressionStatement"
  ) {
    return (
      args.length === 1 ||
      (args.length === 2 && args[0].type === "ArrayExpression") ||
      (args.length === 3 &&
        isStringLiteral(args[0]) &&
        args[1].type === "ArrayExpression")
    );
  }

  return false;
}

function isMemberChainCall(path, options) {
  const { node } = path;
  if (!isCallExpression(node)) {
    return false;
  }

  const args = getCallArguments(node);
  const isTemplateLiteralSingleArg =
    args.length === 1 && isTemplateOnItsOwnLine(args[0], options.originalText);

  if (
    isTemplateLiteralSingleArg ||
    isSimpleModuleImport(path) ||
    isCommonsJsOrAmdModuleDefinition(path) ||
    isTestCall(node, path.parent)
  ) {
    return false;
  }

  return isMemberChainCallee(path, options);
}

function isMemberChainCallee(path, options) {
  const { node } = path;

  return (
    isMemberish(node.callee) &&
    !path.call(
      () => needsParentheses(path, options),
      "callee",
      ...(node.callee.type === "ChainExpression" ? ["expression"] : []),
    )
  );
}

export { isMemberChainCall, printCallExpression };
