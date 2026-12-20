import { ArgExpansionBailout } from "../../common/errors.js";
import {
  group,
  hardline,
  indent,
  line,
  removeLines,
  softline,
  willBreak,
} from "../../document/index.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { isNonEmptyClassBody } from "../utilities/class-members.js";
import { hasComment } from "../utilities/comments.js";
import {
  getFunctionParameters,
  hasRestParameter,
  iterateFunctionParametersPath,
} from "../utilities/function-parameters.js";
import { hasNode } from "../utilities/has-node.js";
import { isFlowObjectTypePropertyAFunction } from "../utilities/is-flow-object-type-property-a-function.js";
import { isNextLineEmpty } from "../utilities/is-next-line-empty.js";
import { isSimpleType } from "../utilities/is-simple-type.js";
import { isTypeAnnotationAFunction } from "../utilities/is-type-annotation-a-function.js";
import {
  isArrayExpression,
  isExportAssignment,
  isObjectExpression,
  isObjectType,
  isParameterProperty,
  isTypeAnnotation,
} from "../utilities/node-types.js";
import { isTestCall } from "../utilities/test-libraries.js";
import {
  printDanglingCommentsInList,
  printTrailingComma,
} from "./miscellaneous.js";

/** @import AstPath from "../../common/ast-path.js" */

// Arrow functions can have dangling comments outside their parameter list.
const functionParameterDanglingCommentFilter = (comment) =>
  comment.marker !== "commentBeforeArrow";

/*
- `ArrowFunctionExpression`
- `FunctionDeclaration`
- `FunctionExpression`
- `ObjectMethod`
- `Property`
- `ObjectProperty`
- `ClassMethod`
- `ClassPrivateMethod`
- `MethodDefinition
- `TSFunctionType` (TypeScript)
- `TSCallSignatureDeclaration` (TypeScript)
- `TSConstructorType` (TypeScript)
- `TSConstructSignatureDeclaration` (TypeScript)
- `TSDeclareFunction`(TypeScript)
- `TSAbstractMethodDefinition` (TypeScript)
- `TSDeclareMethod` (TypeScript)
- `TSEmptyBodyFunctionExpression` (TypeScript)
- `TSMethodSignature` (TypeScript)
- `FunctionTypeAnnotation` (Flow)
- `ConstructorTypeAnnotation` (Flow)
- `HookDeclaration` (Flow)
- `HookTypeAnnotation` (Flow)
- `ComponentDeclaration` (Flow)
- `DeclareComponent` (Flow)
- `ComponentTypeAnnotation` (Flow)
*/
function printFunctionParameters(
  path,
  options,
  print,
  shouldExpandParameters,
  shouldPrintTypeParameters,
) {
  const functionNode = path.node;
  const parameters = getFunctionParameters(functionNode);
  const typeParametersDoc =
    shouldPrintTypeParameters && functionNode.typeParameters
      ? print("typeParameters")
      : "";

  if (parameters.length === 0) {
    return [
      typeParametersDoc,
      "(",
      printDanglingCommentsInList(
        path,
        options,
        functionParameterDanglingCommentFilter,
      ),
      ")",
    ];
  }

  const { parent } = path;
  const isParametersInTestCall = isTestCall(parent);
  const shouldHugParameters = shouldHugTheOnlyFunctionParameter(functionNode);
  const printed = [];
  iterateFunctionParametersPath(path, (parameterPath, index) => {
    const isLastParameter = index === parameters.length - 1;
    if (isLastParameter && functionNode.rest) {
      printed.push("...");
    }
    printed.push(print());
    if (isLastParameter) {
      return;
    }
    printed.push(",");
    if (isParametersInTestCall || shouldHugParameters) {
      printed.push(" ");
    } else if (isNextLineEmpty(parameters[index], options)) {
      printed.push(hardline, hardline);
    } else {
      printed.push(line);
    }
  });

  // If the parent is a call with the first/last argument expansion and this is the
  // params of the first/last argument, we don't want the arguments to break and instead
  // want the whole expression to be on a new line.
  //
  // Good:                 Bad:
  //   verylongcall(         verylongcall((
  //     (a, b) => {           a,
  //     }                     b,
  //   )                     ) => {
  //                         })
  if (shouldExpandParameters && !isDecoratedFunction(path)) {
    if (willBreak(typeParametersDoc) || willBreak(printed)) {
      // Removing lines in this case leads to broken or ugly output
      throw new ArgExpansionBailout();
    }
    return group([
      removeLines(typeParametersDoc),
      "(",
      removeLines(printed),
      ")",
    ]);
  }

  // Single object destructuring should hug
  //
  // function({
  //   a,
  //   b,
  //   c
  // }) {}
  const hasNotParameterDecorator = parameters.every(
    (node) => !isNonEmptyArray(node.decorators),
  );
  if (shouldHugParameters && hasNotParameterDecorator) {
    return [typeParametersDoc, "(", ...printed, ")"];
  }

  // don't break in specs, eg; `it("should maintain parens around done even when long", (done) => {})`
  if (isParametersInTestCall) {
    return [typeParametersDoc, "(", ...printed, ")"];
  }

  const isFlowShorthandWithOneArg =
    functionNode.type !== "ConstructorTypeAnnotation" &&
    (isFlowObjectTypePropertyAFunction(parent) ||
      isTypeAnnotationAFunction(parent) ||
      parent.type === "TypeAlias" ||
      parent.type === "UnionTypeAnnotation" ||
      parent.type === "IntersectionTypeAnnotation" ||
      (parent.type === "FunctionTypeAnnotation" &&
        parent.returnType === functionNode)) &&
    parameters.length === 1 &&
    parameters[0].name === null &&
    // `type q = (this: string) => void;`
    functionNode.this !== parameters[0] &&
    parameters[0].typeAnnotation &&
    functionNode.typeParameters === null &&
    isSimpleType(parameters[0].typeAnnotation) &&
    !functionNode.rest;

  if (isFlowShorthandWithOneArg) {
    if (
      options.arrowParens === "always" ||
      functionNode.type === "HookTypeAnnotation"
    ) {
      return ["(", ...printed, ")"];
    }
    return printed;
  }

  return [
    typeParametersDoc,
    "(",
    indent([softline, ...printed]),
    !hasRestParameter(functionNode) &&
    // Angular does not allow trailing comma
    path.root.type !== "NGRoot"
      ? printTrailingComma(options, "all")
      : "",
    softline,
    ")",
  ];
}

function shouldHugTheOnlyFunctionParameter(node) {
  if (!node) {
    return false;
  }
  const parameters = getFunctionParameters(node);
  if (parameters.length !== 1) {
    return false;
  }
  const [parameter] = parameters;
  return (
    !hasComment(parameter) &&
    (parameter.type === "ObjectPattern" ||
      parameter.type === "ArrayPattern" ||
      (parameter.type === "Identifier" &&
        isTypeAnnotation(parameter.typeAnnotation) &&
        isObjectType(parameter.typeAnnotation.typeAnnotation)) ||
      (parameter.type === "FunctionTypeParam" &&
        isObjectType(parameter.typeAnnotation) &&
        parameter !== node.rest) ||
      (parameter.type === "AssignmentPattern" &&
        (parameter.left.type === "ObjectPattern" ||
          parameter.left.type === "ArrayPattern") &&
        (parameter.right.type === "Identifier" ||
          (isObjectExpression(parameter.right) &&
            parameter.right.properties.length === 0) ||
          (isArrayExpression(parameter.right) &&
            parameter.right.elements.length === 0))))
  );
}

function getReturnTypeNode(functionNode) {
  let returnTypeNode;
  if (functionNode.returnType) {
    returnTypeNode = functionNode.returnType;
    if (returnTypeNode.typeAnnotation) {
      returnTypeNode = returnTypeNode.typeAnnotation;
    }
  } else if (functionNode.typeAnnotation) {
    returnTypeNode = functionNode.typeAnnotation;
  }
  return returnTypeNode;
}

// When parameters are grouped, the return type annotation breaks first.
function shouldGroupFunctionParameters(functionNode, returnTypeDoc) {
  const returnTypeNode = getReturnTypeNode(functionNode);
  if (!returnTypeNode) {
    return false;
  }

  const typeParameters = functionNode.typeParameters?.params;
  if (typeParameters) {
    if (typeParameters.length > 1) {
      return false;
    }
    if (typeParameters.length === 1) {
      const typeParameter = typeParameters[0];
      if (typeParameter.constraint || typeParameter.default) {
        return false;
      }
    }
  }

  return (
    getFunctionParameters(functionNode).length === 1 &&
    // An object type nested in the return type (for example `Promise<{ a: 1 }>`)
    // is printed like a class body, so it keeps the line breaks of the input.
    // That used to make the grouping below depend on how the input was
    // formatted: an already broken object type grouped the parameters while a
    // single line did not, and the same code was formatted differently on the
    // second pass. Looking at the node instead of the printed doc keeps the
    // decision stable.
    (willBreak(returnTypeDoc) || hasNode(returnTypeNode, isNonEmptyObjectType))
  );
}

// `printClassBody` only keeps a line break inside an object type that has a
// member, because it looks for a newline before the first member. An empty
// object type, whose printed doc is always `{}`, does not depend on the input
// and cannot make the grouping above unstable. Counting it would only group
// the parameter and break unrelated type arguments, as in `Record<string, {}>`.
function isNonEmptyObjectType(node) {
  if (!isObjectType(node)) {
    return false;
  }

  if (node.type === "TSTypeLiteral") {
    return node.members.length > 0;
  }

  if (node.type === "ObjectTypeAnnotation") {
    return isNonEmptyClassBody(node);
  }

  // `TSMappedType` always prints a member
  return true;
}

/**
 * The "decorated function" pattern.
 * The arrow function should be kept hugged even if its signature breaks.
 *
 * ```
 * const decoratedFn = decorator(param1, param2)((
 *   ...
 * ) => {
 *   ...
 * });
 * ```
 * @param {AstPath} path
 */
function isDecoratedFunction(path) {
  return path.match(
    (node) =>
      node.type === "ArrowFunctionExpression" &&
      node.body.type === "BlockStatement",
    (node, name) => {
      if (
        node.type === "CallExpression" &&
        name === "arguments" &&
        node.arguments.length === 1 &&
        node.callee.type === "CallExpression"
      ) {
        const decorator = node.callee.callee;
        return (
          decorator.type === "Identifier" ||
          (decorator.type === "MemberExpression" &&
            !decorator.computed &&
            decorator.object.type === "Identifier" &&
            decorator.property.type === "Identifier")
        );
      }
      return false;
    },
    (node, name) =>
      (node.type === "VariableDeclarator" && name === "init") ||
      (node.type === "ExportDefaultDeclaration" && name === "declaration") ||
      (isExportAssignment(node) && name === "expression") ||
      (node.type === "AssignmentExpression" &&
        name === "right" &&
        node.left.type === "MemberExpression" &&
        node.left.object.type === "Identifier" &&
        node.left.object.name === "module" &&
        node.left.property.type === "Identifier" &&
        node.left.property.name === "exports"),
    (node) =>
      node.type !== "VariableDeclaration" ||
      (node.kind === "const" && node.declarations.length === 1),
  );
}

function shouldBreakFunctionParameters(functionNode) {
  const parameters = getFunctionParameters(functionNode);
  return parameters.length > 1 && parameters.some(isParameterProperty);
}

function shouldHugTheOnlyParameter(node, name) {
  return (
    (name === "params" || name === "this" || name === "rest") &&
    shouldHugTheOnlyFunctionParameter(node)
  );
}

export {
  printFunctionParameters,
  shouldBreakFunctionParameters,
  shouldGroupFunctionParameters,
  shouldHugTheOnlyParameter,
};
