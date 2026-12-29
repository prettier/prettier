import { TokenKind } from "graphql/language/tokenKind";

function printComment({ node: comment }) {
  /* c8 ignore next 3 */
  if (comment.kind !== TokenKind.COMMENT) {
    throw new Error("Not a comment: " + JSON.stringify(comment));
  }

  return "#" + comment.value.trimEnd();
}

export { printComment };
