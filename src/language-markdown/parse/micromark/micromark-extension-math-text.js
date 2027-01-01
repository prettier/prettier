// Copied from https://github.com/micromark/micromark-extension-math/blob/main/dev/lib/math-text.js
// and modified to recognize single-dollar inline math only when it looks
// like a TeX formula.
//
// Prettier disables `singleDollarTextMath` in the stock math extension
// because plain `$FOO ... $BAR` text was parsed as math, swallowing code
// spans and deleting spaces (#20135). That also stops genuine `$...$`
// formulas from being recognized, so `*` and `_` inside them are
// formatted as emphasis (#20199). This construct runs before the stock
// one (see `add: "before"`) and accepts a single-dollar span only when:
//
// - the opening `$` is not followed by a digit or whitespace (currency
//   amounts such as `$10` are not formulas),
// - the span contains no backtick or line ending (it must not cross a
//   code span, as in #20135),
// - the span contains a backslash (a TeX command such as `\alpha`) or
//   contains no spaces at all (`$x^2$` is a formula, `$a and $b` is not),
// - the closing `$` is not followed by an ASCII letter, digit or `_`.
//
// Anything else falls through to the stock extension, so `$$...$$` block
// math and double-dollar text math are untouched, and spans that fail
// these rules stay plain text exactly as they do today.

/**
 * @import {
 *   Code,
 *   Construct,
 *   Previous,
 *   Resolver,
 *   State,
 *   Token,
 *   TokenizeContext,
 *   Tokenizer
 * } from 'micromark-util-types'
 */

import { asciiAlphanumeric, markdownLineEnding } from "micromark-util-character";
import { ok as assert } from "devlop";
import { codes, types } from "micromark-util-symbol";

/** @type {Construct} */
const mathTextSingleDollar = {
  tokenize: tokenizeMathTextSingleDollar,
  resolve: resolveMathText,
  previous,
  name: "mathTextSingleDollar",
  add: "before",
};

/**
 * @this {TokenizeContext}
 * @type {Tokenizer}
 */
function tokenizeMathTextSingleDollar(effects, ok, nok) {
  const self = this;
  let sizeOpen = 0;
  /** @type {number} */
  let size;
  /** @type {Token} */
  let token;
  let seenBackslash = false;
  let seenSpace = false;

  return start;

  /**
   * Start of math (text).
   *
   * ```markdown
   * > | $a$
   *     ^
   * ```
   *
   * @type {State}
   */
  function start(code) {
    assert(code === codes.dollarSign, "expected `$`");
    assert(previous.call(self, self.previous), "expected correct previous");
    effects.enter("mathText");
    effects.enter("mathTextSequence");
    return sequenceOpen(code);
  }

  /**
   * In opening sequence.
   *
   * ```markdown
   * > | $a$
   *     ^
   * ```
   *
   * @type {State}
   */
  function sequenceOpen(code) {
    if (code === codes.dollarSign) {
      effects.consume(code);
      sizeOpen++;
      return sequenceOpen;
    }

    // Two or more dollars: leave it to the stock math extension.
    if (sizeOpen > 1) {
      return nok(code);
    }

    // A single dollar must not open on a digit or whitespace: currency
    // amounts such as `$10` and `$ 5` are not formulas.
    if (
      code === codes.eof ||
      (code >= codes.digit0 && code <= codes.digit9) ||
      code === codes.space ||
      code === codes.horizontalTab ||
      markdownLineEnding(code)
    ) {
      return nok(code);
    }

    effects.exit("mathTextSequence");
    return between(code);
  }

  /**
   * Between something and something else.
   *
   * ```markdown
   * > | $a$
   *      ^^
   * ```
   *
   * @type {State}
   */
  function between(code) {
    if (code === codes.eof) {
      return nok(code);
    }

    if (code === codes.dollarSign) {
      token = effects.enter("mathTextSequence");
      size = 0;
      return sequenceClose(code);
    }

    // Do not cross code spans or line endings: `$FOO ... $BAR` (#20135)
    // must stay plain text.
    if (code === codes.graveAccent || markdownLineEnding(code)) {
      return nok(code);
    }

    // Tabs don't work, and virtual spaces don't make sense.
    if (code === codes.space) {
      effects.enter("space");
      effects.consume(code);
      effects.exit("space");
      seenSpace = true;
      return between;
    }

    // Data.
    effects.enter("mathTextData");
    return data(code);
  }

  /**
   * In data.
   *
   * ```markdown
   * > | $a$
   *      ^^
   * ```
   *
   * @type {State}
   */
  function data(code) {
    if (
      code === codes.eof ||
      code === codes.space ||
      code === codes.dollarSign ||
      code === codes.graveAccent ||
      markdownLineEnding(code)
    ) {
      effects.exit("mathTextData");
      return between(code);
    }

    if (code === codes.backslash) {
      seenBackslash = true;
    }

    if (code === codes.horizontalTab) {
      seenSpace = true;
    }

    effects.consume(code);
    return data;
  }

  /**
   * In closing sequence.
   *
   * ```markdown
   * > | `a`
   *       ^
   * ```
   *
   * @type {State}
   */
  function sequenceClose(code) {
    // More.
    if (code === codes.dollarSign) {
      effects.consume(code);
      size++;
      return sequenceClose;
    }

    // Done!
    if (size === sizeOpen) {
      // A formula contains a TeX command or no spaces at all: `$FOO ...
      // $BAR` and `$10 - $20` stay plain text (#20135).
      if (!seenBackslash && seenSpace) {
        return nok(code);
      }

      // The closing dollar must not be followed by a letter, digit or
      // underscore: `$x$2` and `$x$y` are not formulas.
      if (
        (code !== codes.eof && asciiAlphanumeric(code)) ||
        code === codes.underscore
      ) {
        return nok(code);
      }

      effects.exit("mathTextSequence");
      effects.exit("mathText");
      return ok(code);
    }

    // More or less accents: mark as data.
    token.type = "mathTextData";
    return data(code);
  }
}

/** @type {Resolver} */
function resolveMathText(events) {
  let tailExitIndex = events.length - 4;
  let headEnterIndex = 3;
  /** @type {number} */
  let index;
  /** @type {number | undefined} */
  let enter;

  // If we start and end with an EOL or a space.
  if (
    (events[headEnterIndex][1].type === types.lineEnding ||
      events[headEnterIndex][1].type === "space") &&
    (events[tailExitIndex][1].type === types.lineEnding ||
      events[tailExitIndex][1].type === "space")
  ) {
    index = headEnterIndex;

    // And we have data.
    while (++index < tailExitIndex) {
      if (events[index][1].type === "mathTextData") {
        // Then we have padding.
        events[tailExitIndex][1].type = "mathTextPadding";
        events[headEnterIndex][1].type = "mathTextPadding";
        headEnterIndex += 2;
        tailExitIndex -= 2;
        break;
      }
    }
  }

  // Merge adjacent spaces and data.
  index = headEnterIndex - 1;
  tailExitIndex++;

  while (++index <= tailExitIndex) {
    if (enter === undefined) {
      if (
        index !== tailExitIndex &&
        events[index][1].type !== types.lineEnding
      ) {
        enter = index;
      }
    } else if (
      index === tailExitIndex ||
      events[index][1].type === types.lineEnding
    ) {
      events[enter][1].type = "mathTextData";

      if (index !== enter + 2) {
        events[enter][1].end = events[index - 1][1].end;
        events.splice(enter + 2, index - enter - 2);
        tailExitIndex -= index - enter - 2;
        index = enter + 2;
      }

      enter = undefined;
    }
  }

  return events;
}

/**
 * @this {TokenizeContext}
 * @type {Previous}
 */
function previous(code) {
  // If there is a previous code, there will always be a tail.
  return (
    code !== codes.dollarSign ||
    this.events[this.events.length - 1][1].type === types.characterEscape
  );
}

export { mathTextSingleDollar };
