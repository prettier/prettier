import getVisitorKeys from "./get-visitor-keys.js";
import { massageAstNode } from "./massage-ast/index.js";
import { insertPragma } from "./pragma.js";
import { printComment } from "./print/comment.js";
import { print } from "./print/index.js";
import { hasPrettierIgnore } from "./utilities/has-prettier-ignore.js";
import { willPrintOwnComments } from "./will-print-own-comments.js";

const graphql = {
  print,
  massageAstNode,
  hasPrettierIgnore,
  insertPragma,
  printComment,
  canAttachComment: (/* node , ancestors */) => true,
  willPrintOwnComments,
  getVisitorKeys,
};

export { graphql };
