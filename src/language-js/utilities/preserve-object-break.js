import { findInDoc, mapDoc } from "../../document/index.js";

/** @import {Doc} from "../../document/index.js" */

const PRESERVE_OBJECT_BREAK_SYMBOL = Symbol("prettier.preserveObjectBreak");
const DOC_FIT_CONTENTS = Symbol.for("prettier.doc.fitContents");

/**
 * Mark a group whose `shouldBreak` came solely from `objectWrap: "preserve"`.
 * @template {Doc} T
 * @param {T} doc
 * @returns {T}
 */
function markPreserveObjectBreak(doc) {
  doc[PRESERVE_OBJECT_BREAK_SYMBOL] = true;
  return doc;
}

/**
 * @param {Doc} doc
 * @returns {boolean}
 */
function hasPreserveObjectBreak(doc) {
  return findInDoc(
    doc,
    (currentDoc) => {
      if (
        currentDoc?.type === "group" &&
        currentDoc.break &&
        currentDoc[PRESERVE_OBJECT_BREAK_SYMBOL]
      ) {
        return true;
      }
    },
    false,
  );
}

/**
 * Check whether a doc contains any break other than preserved object breaks.
 * @param {Doc} doc
 * @returns {boolean}
 */
function willBreakWithoutPreserveObjectBreak(doc) {
  return findInDoc(
    doc,
    (currentDoc) => {
      if (
        currentDoc?.type === "group" &&
        currentDoc.break &&
        !currentDoc[PRESERVE_OBJECT_BREAK_SYMBOL]
      ) {
        return true;
      }
      if (currentDoc?.type === "line" && currentDoc.hard) {
        return true;
      }
      if (currentDoc?.type === "break-parent") {
        return true;
      }
    },
    false,
  );
}

/**
 * Return a copy of `doc` with `break` cleared on preserved-object-break groups.
 * @param {Doc} doc
 * @returns {Doc}
 */
function stripPreserveObjectBreaks(doc) {
  return mapDoc(doc, (currentDoc) =>
    currentDoc?.type === "group" && currentDoc[PRESERVE_OBJECT_BREAK_SYMBOL]
      ? { ...currentDoc, break: false }
      : currentDoc,
  );
}

export {
  DOC_FIT_CONTENTS,
  hasPreserveObjectBreak,
  markPreserveObjectBreak,
  stripPreserveObjectBreaks,
  willBreakWithoutPreserveObjectBreak,
};
