import { GraphQLError } from "graphql/error/GraphQLError";
import { Location } from "graphql/language/ast";
import * as Kind from "graphql/language/kinds_";
import { Parser } from "graphql/language/parser";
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
  const {
    message,
    locations: [start],
  } = error;
  return createError(message, { loc: { start }, cause: error });
}

function isCommentOnlyDocument(startToken, endToken) {
  if (!(startToken.kind === TokenKind.SOF && endToken.kind === TokenKind.EOF)) {
    return false;
  }

  for (let token = startToken.next; token !== endToken; token = token.next) {
    if (token.kind !== TokenKind.COMMENT) {
      return false;
    }
  }

  return true;
}

function parseDocument(text) {
  const parser = new Parser(text, parseOptions);

  try {
    return parser.parseDocument();
  } catch (error) {
    /* c8 ignore next 3 */
    if (!(error instanceof GraphQLError)) {
      throw error;
    }

    if (error.message === "Syntax Error: Unexpected <EOF>.") {
      // @ts-expect-error -- Safe, avoid construct `lexer` ourself
      const lexer = parser._lexer;
      const { lastToken: startToken, token: endToken } = lexer;
      if (isCommentOnlyDocument(startToken, endToken)) {
        return {
          kind: Kind.DOCUMENT,
          definitions: [],
          loc: new Location(startToken, endToken, lexer.source),
        };
      }
    }

    throw createParseError(error);
  }
}

function parse(text /* , options */) {
  const document = parseDocument(text);
  const comments = parseComments(document);

  return { ...document, comments };
}

export { parse };
