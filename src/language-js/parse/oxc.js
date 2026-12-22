import indexToPosition from "index-to-position";
import { parseSync as oxcParse } from "oxc-parser";
import createError from "../../common/parser-create-error.js";
import { tryCombinationsSync } from "../../utilities/try-combinations.js";
import postprocess from "./postprocess/index.js";
import createParser from "./utilities/create-parser.js";
import { isDtsFile } from "./utilities/is-dts-file.js";
import jsxRegexp from "./utilities/jsx-regexp.evaluate.js";
import { shouldEnableJsx } from "./utilities/jsx-support.js";
import {
  getSourceType,
  SOURCE_TYPE_COMBINATIONS,
} from "./utilities/source-types.js";

/** @import {ParserOptions, OxcError} from "oxc-parser" */

/**
@param {OxcError} error
@param {{ text: string }} param1
*/
function createParseError(error, { text }) {
  /* c8 ignore next 3 */
  if (!error?.labels?.[0]) {
    return error;
  }

  const {
    message,
    labels: [{ start: startIndex, end: endIndex }],
  } = error;

  const [start, end] = [startIndex, endIndex].map((index) =>
    indexToPosition(text, index, { oneBased: true }),
  );

  return createError(message, {
    loc: {
      start,
      end,
    },
    cause: error,
  });
}

/**
@param {OxcError} error
@return {boolean}
*/
function isRecoverableError(error) {
  /*
  A 'return' statement can only be used within a function body.

  ```js test.mjs
  return;
  ```
  */
  if (
    error.severity === "Error" &&
    error.code?.scope === "TS" &&
    error.code.name === "1108"
  ) {
    return true;
  }

  /*
  Trailing comma not allowed.

  ```ts test.ts
  type A = Array<string,>;
  ```
  */
  if (
    error.severity === "Error" &&
    error.code?.scope === "TS" &&
    error.code.name === "1009"
  ) {
    return true;
  }

  return false;
}

/**
@param {string} filepath
@param {string} text
@param {ParserOptions} options
*/
function parseWithOptions(filepath, text, options) {
  const result = oxcParse(filepath, text, {
    preserveParens: true,
    showSemanticErrors: false,
    ...options,
  });

  const { errors } = result;
  for (const error of errors) {
    if (isRecoverableError(error)) {
      continue;
    }
    throw createParseError(error, { text });
  }

  return result;
}

function parseJs(text, options) {
  let filepath = options?.filepath;
  const sourceType = getSourceType(filepath);

  if (typeof filepath !== "string") {
    filepath = "prettier.jsx";
  }
  const combinations = (
    sourceType ? [sourceType] : SOURCE_TYPE_COMBINATIONS
  ).map(
    (sourceType) => () =>
      parseWithOptions(filepath, text, { sourceType, lang: "jsx" }),
  );

  let result;
  try {
    result = tryCombinationsSync(combinations);
  } catch ({
    // @ts-expect-error -- expected
    errors: [error],
  }) {
    throw error;
  }

  const { program: ast, comments } = result;

  // @ts-expect-error -- expected
  ast.comments = comments;

  return postprocess(ast, { text, astType: "oxc-js" });
}

/**
@returns {ParserOptions["lang"][]}
*/
function getLanguageCombinations(text, options) {
  const filepath = options?.filepath;

  if (isDtsFile(filepath)) {
    return ["dts"];
  }

  const isTsx = shouldEnableJsx(filepath);

  if (isTsx === true) {
    return ["tsx"];
  }

  if (isTsx === false) {
    return ["ts"];
  }

  return jsxRegexp.test(text) ? ["tsx", "ts", "dts"] : ["ts", "tsx", "dts"];
}

function parseTs(text, options) {
  let filepath = options?.filepath;

  const sourceType = getSourceType(filepath);
  const languageCombinations = getLanguageCombinations(text, options);

  if (typeof filepath !== "string") {
    filepath = "prettier.tsx";
  }

  const combinations = (
    sourceType ? [sourceType] : SOURCE_TYPE_COMBINATIONS
  ).flatMap((sourceType) =>
    languageCombinations.map(
      (lang) => () =>
        parseWithOptions(filepath, text, { astType: "ts", sourceType, lang }),
    ),
  );

  let result;
  try {
    result = tryCombinationsSync(combinations);
  } catch ({
    // @ts-expect-error -- expected
    errors: [error],
  }) {
    throw error;
  }

  const { program: ast, comments } = result;

  // @ts-expect-error -- expected
  ast.comments = comments;
  return postprocess(ast, { text, astType: "oxc-ts" });
}

const oxc = /* #__PURE__ */ createParser(parseJs);
const oxcTs = /* #__PURE__ */ createParser(parseTs);

export { oxc, oxcTs as "oxc-ts" };
