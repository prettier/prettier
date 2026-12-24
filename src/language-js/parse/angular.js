import {
  parseAction,
  parseBinding,
  parseDeferredBlockParameters,
  parseInterpolationExpression,
  parseTemplateBindings,
} from "angular-estree-parser";
import createError from "../../common/parser-create-error.js";
import { locEnd, locStart } from "../location/index.js";
import postprocess from "./postprocess/index.js";
import wrapExpression from "./utilities/wrap-expression.js";

/**
@import {TupleTypeAnnotation} from "@babel/types"
*/

function createParseError(error) {
  /* c8 ignore next 3 */
  if (!error?.location) {
    return error;
  }

  const {
    message,
    location: { line, col: column },
  } = error;

  return createError(message, {
    loc: {
      start: { line: line + 1, column: Math.max(column, 1) },
    },
    cause: error,
  });
}

/**
@typedef {
  | parseAction
  | parseBinding
  | parseInterpolationExpression
  | parseTemplateBindings
} Parsers
*/

/**
@template {Parsers} ParseMethod
@param {ParseMethod} parseMethod
*/
function createParser(parseMethod) {
  return {
    astFormat: "estree",
    parse(text) {
      /** @type {Exclude<ReturnType<ParseMethod>, TupleTypeAnnotation>} */
      let node;

      try {
        // @ts-expect-error -- safe
        node = parseMethod(text);
      } catch (error) {
        throw createParseError(error);
      }

      // @ts-expect-error -- safe
      const { comments } = node;
      // @ts-expect-error -- safe
      delete node.comments;

      if (parseMethod === parseAction && node.type !== "NGChainedExpression") {
        node = { ...node, type: "NGChainedExpression", expressions: [node] };
      }

      const ast = wrapExpression({
        type: "NGRoot",
        expression: node,
        comments,
        text,
      });

      return postprocess(ast, { text });
    },
    locStart,
    locEnd,
  };
}

export const __ng_action = /* #__PURE__ */ createParser(parseAction);
export const __ng_binding = /* #__PURE__ */ createParser(parseBinding);
export const __ng_interpolation = /* #__PURE__ */ createParser(
  parseInterpolationExpression,
);
export const __ng_directive = /* #__PURE__ */ createParser(
  parseTemplateBindings,
);

export const __ng_defer = {
  astFormat: "estree",
  parse(text) {
    let node;
    try {
      node = parseDeferredBlockParameters(text);
    } catch {
      // Angular may reject an incomplete or invalid header.
      return wrapExpression({ type: "NGRoot", text });
    }

    for (const trigger of [
      ...node.triggers,
      ...node.prefetchTriggers,
      ...node.hydrateTriggers,
    ]) {
      if (trigger.type !== "NGViewportDeferredTrigger" || !trigger.options) {
        continue;
      }

      // Angular extracts the trigger reference from the object. Earlier
      // compilers also misplace options after a comma (angular/angular#72619).
      const start = text.indexOf("{", trigger.start);
      if (trigger.reference !== null || trigger.options.start !== start) {
        const end = text.lastIndexOf("}", trigger.end - 1) + 1;
        // Keep offsets relative to the complete header.
        const options = parseBinding(
          " ".repeat(start) + text.slice(start, end),
        );
        if (options.type !== "ObjectExpression") {
          return wrapExpression({ type: "NGRoot", text });
        }
        trigger.options = options;
      }
    }

    return postprocess(
      wrapExpression({ type: "NGRoot", expression: node, text }),
      { text },
    );
  },
  locStart,
  locEnd,
};
