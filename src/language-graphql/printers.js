import getVisitorKeys from "./get-visitor-keys.js";
import { massageAstNode } from "./massage-ast/index.js";
import { insertPragma } from "./pragma.js";
import { printComment } from "./print/comment.js";
import { print } from "./print/index.js";
import { hasPrettierIgnore } from "./utilities/has-prettier-ignore.js";

const graphql = {
  print,
  massageAstNode,
  hasPrettierIgnore,
  insertPragma,
  printComment,
  canAttachComment: (/* node , ancestors */) => true,
  getVisitorKeys,
};

export { graphql };
