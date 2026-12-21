import { commentsPropertyInOptions } from "../../constants.js";
import { getOrInsertComputed } from "../../utilities/get-or-insert.js";
import isNonEmptyArray from "../../utilities/is-non-empty-array.js";
import { locEnd, locStart } from "../location/index.js";

const ignoreRangesCache = new WeakMap();

function computeIgnoreRanges(comments) {
  const ranges = [];
  const starts = [];

  for (const comment of comments) {
    const value = comment.value.trim();
    if (value === "prettier-ignore-start") {
      starts.push(locEnd(comment));
    } else if (value === "prettier-ignore-end" && starts.length > 0) {
      ranges.push([starts.pop(), locStart(comment)]);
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
