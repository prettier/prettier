import {
  parseAction,
  parseBinding,
  parseBlockParameters,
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

export const __ng_block_parameter = {
  astFormat: "estree",
  parse(text, { __ngBlockName }) {
    const ast = parseBlockParameters(__ngBlockName, text);
    if (ast?.type === "NGDeferredParameters") {
      for (const trigger of ast.triggers) {
        if (
          trigger.type === "NGViewportTrigger" &&
          trigger.options &&
          trigger.reference &&
          !restoreViewportReference(trigger, text)
        ) {
          return wrapExpression({ type: "NGRoot", text });
        }
      }
    }
    return ast
      ? postprocess(ast, { text })
      : wrapExpression({ type: "NGRoot", text });
  },
  locStart,
  locEnd,
};

// Angular extracts the reference from the options. The gap between the
// remaining properties identifies its original position without another parse.
function restoreViewportReference({ options, reference }, text) {
  const { properties } = options;
  let start = options.start + 1;
  for (let index = 0; index <= properties.length; index++) {
    const end = properties[index]?.start ?? options.end - 1;
    const gap = text.slice(start, end);
    const keyOffset = gap.indexOf("trigger");
    const valueOffset = gap.lastIndexOf(reference);
    if (keyOffset !== -1 && valueOffset >= keyOffset) {
      const keyStart = start + keyOffset;
      const valueStart = start + valueOffset;
      const valueEnd = valueStart + reference.length;
      properties.splice(index, 0, {
        type: "ObjectProperty",
        key: {
          type: "Identifier",
          name: "trigger",
          range: [keyStart, keyStart + "trigger".length],
        },
        value: {
          type: "Identifier",
          name: reference,
          range: [valueStart, valueEnd],
        },
        shorthand: keyStart === valueStart,
        computed: false,
        range: [keyStart, valueEnd],
      });
      return true;
    }
    start = properties[index]?.end;
  }
  return false;
}
