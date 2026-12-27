import { GraphQLError } from "graphql/error/GraphQLError";
import { Location } from "graphql/language/ast";
import * as Kind from "graphql/language/kinds_";
import { Lexer } from "graphql/language/lexer";
import { parse as parseGraphql } from "graphql/language/parser";
import { Source } from "graphql/language/source";
import { TokenKind } from "graphql/language/tokenKind";
import createError from "../../common/parser-create-error.js";

/**
@import {ParseOptions} from "graphql"
*/

function parseComments(ast) {
  const comments = [];
  const { startToken, endToken } = ast.loc;
  for (let token = startToken; token !== endToken; token = token.next) {
    if (token.kind === TokenKind.COMMENT) {
      comments.push({ ...token, loc: { start: token.start, end: token.end } });
    }
  }

  return comments;
}

/** @type {ParseOptions} */
const parseOptions = {
  experimentalFragmentArguments: true,
};

function createParseError(error) {
  /* c8 ignore next 3 */
  if (!(error instanceof GraphQLError)) {
    return error;
  }

  const {
    message,
    locations: [start],
  } = error;
  return createError(message, { loc: { start }, cause: error });
}

/** @param {string} text */
function parseCommentOnlyDocument(text) {
  const source = new Source(text);
  const lexer = new Lexer(source);
  const startToken = lexer.token;
  let endToken;
  try {
    endToken = lexer.lookahead();
  } catch {
    return;
  }
  if (
    endToken.kind === TokenKind.EOF &&
    startToken.next?.kind === TokenKind.COMMENT
  ) {
    return {
      kind: Kind.DOCUMENT,
      definitions: [],
      loc: new Location(startToken, endToken, source),
    };
  }
}

function parse(text /* , options */) {
  let ast;
  try {
    ast = parseGraphql(text, parseOptions);
  } catch (error) {
    // Some GraphQL tools use files containing only import comments.
    ast = error instanceof GraphQLError && parseCommentOnlyDocument(text);
    if (!ast) {
      throw createParseError(error);
    }
  }

  // @ts-expect-error -- expected
  ast.comments = parseComments(ast);
  return ast;
}

export { parse };
