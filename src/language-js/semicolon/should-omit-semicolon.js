import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { isDefaultExport } from "../utilities/is-default-export.js";
import { isForXStatementInitializer } from "../utilities/is-for-x-statement-initializer.js";
import { isExportDeclaration } from "../utilities/node-types.js";

const declarationsShouldOmitSemicolon = createTypeCheckFunction([
  "ClassDeclaration",
  "StructDeclaration",
  "FunctionDeclaration",

  "TSDeclareFunction",
  "TSInterfaceDeclaration",

  "ComponentDeclaration",
  "DeclareClass",
  "DeclareComponent",
  "DeclareFunction",
  "DeclareHook",
  "HookDeclaration",
  "EnumDeclaration",
]);

const shouldExportDeclarationOmitSemicolon = (node) =>
  node.declaration &&
  (!isDefaultExport(node) || declarationsShouldOmitSemicolon(node.declaration));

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

export { shouldExportDeclarationOmitSemicolon, shouldOmitSemicolon };
