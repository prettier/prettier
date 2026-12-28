import { GraphQLError } from "graphql/error/GraphQLError";
import { Location } from "graphql/language/ast";
import * as Kind from "graphql/language/kinds_";
import { Lexer } from "graphql/language/lexer";
import { Parser } from "graphql/language/parser";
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
  const source = new Source(text);
  const lexer = new Lexer(source);
  const parser = new Parser(source, { ...parseOptions, lexer });

  try {
    return parser.parseDocument();
  } catch (error) {
    /* c8 ignore next 3 */
    if (!(error instanceof GraphQLError)) {
      throw error;
    }

    if (error.message === "Syntax Error: Unexpected <EOF>.") {
      const { lastToken: startToken, token: endToken } = lexer;
      if (isCommentOnlyDocument(startToken, endToken)) {
        return {
          kind: Kind.DOCUMENT,
          definitions: [],
          loc: new Location(startToken, endToken, source),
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
