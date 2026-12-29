import { printKey } from "./key.js";
import { printDeclareToken } from "./miscellaneous.js";
import { printEnumBody } from "./object.js";

function printFlowEnumBody(path, options, print) {
  const { node } = path;
  return [
    node.explicitType ? `of ${node.explicitType} ` : "",
    printEnumBody(path, options, print),
  ];
}

/*
- `EnumBooleanMember`(flow)
- `EnumNumberMember`(flow)
- `EnumBigIntMember`(flow)
- `EnumStringMember`(flow)
- `EnumDefaultedMember`(flow)
- `TSEnumMember`(TypeScript)
*/
function printEnumMember(path, options, print) {
  const { node } = path;
  const isTsEnumMember = node.type === "TSEnumMember";

  const idDoc = isTsEnumMember
    ? printKey(path, options, print)
    : // Flow only allow identifier
      print("id");
  const initializerProperty = isTsEnumMember ? "initializer" : "init";
  if (!node[initializerProperty]) {
    return idDoc;
  }

  return [idDoc, " = ", print(initializerProperty)];
}

/*
- `DeclareEnum`(flow)
- `EnumDeclaration`(flow)
- `TSEnumDeclaration`(TypeScript)
*/
function printEnumDeclaration(path, print) {
  const { node } = path;
  return [
    printDeclareToken(path),
    node.const ? "const " : "",
    "enum ",
    print("id"),
    " ",
    print("body"),
  ];
}

export { printEnumDeclaration, printEnumMember, printFlowEnumBody };
