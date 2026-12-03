import { commentsPropertyInOptions } from "../../constants.js";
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

function getIgnoreRanges(options) {
  const comments = options?.[commentsPropertyInOptions];
  if (!isNonEmptyArray(comments)) {
    return [];
  }

  let ranges = ignoreRangesCache.get(comments);
  if (ranges) {
    return ranges;
  }

  ranges = [];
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

  ignoreRangesCache.set(comments, ranges);
  return ranges;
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
  if (typeof start !== "number" || typeof end !== "number") {
    return false;
  }

  return ranges.some(
    ([rangeStart, rangeEnd]) => start >= rangeStart && end <= rangeEnd,
  );
}

export { isNodeInIgnoreRange };
