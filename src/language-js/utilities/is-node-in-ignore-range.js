import { commentsPropertyInOptions } from "../../constants.js";
import { getOrInsertComputed } from "../../utilities/get-or-insert.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { locEnd, locStart } from "../location/index.js";
import { createTypeCheckFunction } from "./create-type-check-function.js";

const ignoreRangesCache = new WeakMap();

const isRootNode = createTypeCheckFunction([
  "File",
  "Program",
  "JsExpressionRoot",
  "JsonRoot",
]);

function computeIgnoreRanges(comments) {
  const ranges = [];
  let start = null;

  for (const comment of comments) {
    const value = comment.value.trim();
    if (value === "prettier-ignore-start") {
      if (start === null) {
        start = locEnd(comment);
      }
    } else if (value === "prettier-ignore-end" && start !== null) {
      ranges.push([start, locStart(comment)]);
      start = null;
    }
  }

  return ranges;
}

function getIgnoreRanges(options) {
  const comments = options?.[commentsPropertyInOptions];
  if (!isNonEmptyArray(comments)) {
    return [];
  }

  return getOrInsertComputed(ignoreRangesCache, comments, computeIgnoreRanges);
}

function isNodeInIgnoreRange(node, options) {
  if (!node || isRootNode(node)) {
    return false;
  }

  const ranges = getIgnoreRanges(options);
  if (ranges.length === 0) {
    return false;
  }

  const start = locStart(node);
  const end = locEnd(node);

  return ranges.some(
    ([rangeStart, rangeEnd]) => start >= rangeStart && end <= rangeEnd,
  );
}

export { isNodeInIgnoreRange };
