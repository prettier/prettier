import { createTypeCheckFunction } from "../utilities/create-type-check-function.js";
import { isDefaultExport } from "../utilities/is-default-export.js";

const declarationsShouldOmitSemicolonInExportDeclaration =
  createTypeCheckFunction([
    "ClassDeclaration",
    "StructDeclaration",
    "FunctionDeclaration",

    "TSDeclareFunction",
    "TSInterfaceDeclaration",
    "TSEnumDeclaration",

    "ComponentDeclaration",
    "HookDeclaration",
    "EnumDeclaration",
    "DeclareFunction",
    "DeclareClass",
    "DeclareComponent",
    "DeclareHook",
  ]);

// Declarations ending with a block. Unlike `export declare function f(): void;`,
// an ignored export of one never takes a semicolon.
const isDeclarationEndingWithBlock = createTypeCheckFunction([
  "ClassDeclaration",
  "StructDeclaration",
  "FunctionDeclaration",

  "TSInterfaceDeclaration",
  "TSEnumDeclaration",
  "TSModuleDeclaration",

  "ComponentDeclaration",
  "HookDeclaration",
  "EnumDeclaration",
  "InterfaceDeclaration",
  "DeclareClass",
  "DeclareEnum",
  "DeclareInterface",
]);

const shouldIgnoredExportDeclarationOmitSemicolon = (node) =>
  node.declaration && isDeclarationEndingWithBlock(node.declaration);
const shouldExportDeclarationOmitSemicolon = (node) =>
  node.declaration &&
  (!isDefaultExport(node) ||
    declarationsShouldOmitSemicolonInExportDeclaration(node.declaration));

export {
  shouldExportDeclarationOmitSemicolon,
  shouldIgnoredExportDeclarationOmitSemicolon,
};
