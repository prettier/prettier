import {
  printCommentsAfterToken,
  printTypeAnnotationProperty,
} from "./type-annotation.js";

function printRestOrSpreadElement(path, options, print) {
  const commentsAfterToken = printCommentsAfterToken(path, options);
  return [
    "...",
    commentsAfterToken ? [commentsAfterToken, " "] : "",
    print("argument"),
    printTypeAnnotationProperty(path, print),
  ];
}

export {
  printRestOrSpreadElement as printRestElement,
  printRestOrSpreadElement as printSpreadElement,
};
