import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { isForXStatementInitializer } from "../utilities/is-for-x-statement-initializer.js";
import { isExportDeclaration } from "../utilities/node-types.js";

const declarationsShouldOmitSemicolon = createTypeCheckFunction([
  "ClassDeclaration",
  "StructDeclaration",
  "FunctionDeclaration",

  "TSDeclareFunction",
  "TSInterfaceDeclaration",
  "TSEnumDeclaration",

  "ComponentDeclaration",
  "DeclareClass",
  "DeclareComponent",
  "DeclareFunction",
  "DeclareHook",
  "HookDeclaration",
  "EnumDeclaration",
]);

const shouldExportDeclarationOmitSemicolon = (node) =>
  node.declaration && declarationsShouldOmitSemicolon(node.declaration);

function shouldOmitSemicolon(path) {
  if (isForXStatementInitializer(path)) {
    return true;
  }

  const { node } = path;
  if (isExportDeclaration(node) && shouldExportDeclarationOmitSemicolon(node)) {
    return true;
  }

  return false;
}

export { shouldOmitSemicolon };
