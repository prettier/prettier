import getVisitorKeys from "./get-visitor-keys.js";
import { massageAstNode } from "./massage-ast/index.js";
import { insertPragma } from "./pragma.js";
import { printComment } from "./print/comment.js";
import { print } from "./printer-graphql.js";
import { canAttachComment } from "./utilities/can-attach-comment.js";
import { hasPrettierIgnore } from "./utilities/has-prettier-ignore.js";

const features = {
  experimental_stripTrailingHardlineFromEmbeddedDocs: false,
};

const graphql = {
  features,
  print,
  massageAstNode,
  hasPrettierIgnore,
  insertPragma,
  printComment,
  canAttachComment,
  getVisitorKeys,
};

export { graphql };
