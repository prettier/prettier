/**
 * modified from https://github.com/mdx-js/mdx/blob/c91b00c673bcf3e7c28b861fd692b69016026c45/packages/remark-mdx/index.js
 *
 * The MIT License (MIT)
 *
 * Copyright (c) 2017-2018 Compositor and Zeit, Inc.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

const IMPORT_REGEX = /^import\s/;
const EXPORT_REGEX = /^export\s/;
const BLOCKS_REGEX = String.raw`[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)*|`;
const COMMENT_REGEX = /<!---->|<!---?[^>-](?:-?[^-])*-->/;
const ES_COMMENT_REGEX = /^\{\s*\/\*(.*?)\*\/\s*\}/s;
const EMPTY_NEWLINE = "\n\n";

const isImport = (text) => IMPORT_REGEX.test(text);
const isExport = (text) => EXPORT_REGEX.test(text);
const isImportOrExport = (text) => isImport(text) || isExport(text);

const tokenizeEsSyntax = (eat, value) => {
  const index = value.indexOf(EMPTY_NEWLINE);
  const subvalue = index === -1 ? value : value.slice(0, index);

  if (isImportOrExport(subvalue)) {
    return eat(subvalue)({
      type: isExport(subvalue) ? "export" : "import",
      value: subvalue,
    });
  }
};

tokenizeEsSyntax.notInBlock = true;

tokenizeEsSyntax.locator = (value /* , fromIndex*/) =>
  isImportOrExport(value) ? -1 : 1;

const tokenizeEsComment = (eat, value) => {
  const match = ES_COMMENT_REGEX.exec(value);

  if (match) {
    return eat(match[0])({
      type: "esComment",
      // Keep multi-line comments as written; only single-line ones are normalized
      value: match[1].includes("\n") ? match[1] : match[1].trim(),
    });
  }
};

tokenizeEsComment.locator = (value, fromIndex) => value.indexOf("{", fromIndex);

// A multi-line comment on its own lines is tokenized at block level: otherwise
// a blank line, or a line starting with `*` or `-`, inside it would be parsed
// as markdown before the inline tokenizer sees it
const tokenizeEsCommentBlock = (eat, value) => {
  const match = ES_COMMENT_REGEX.exec(value);

  if (
    match?.[1].includes("\n") &&
    /^[^\S\n]*(?:\n|$)/.test(value.slice(match[0].length))
  ) {
    // Wrapped in a paragraph so it is separated like the inline form
    const paragraph = eat(match[0])({ type: "paragraph", children: [] });
    paragraph.children.push({
      type: "esComment",
      value: match[1],
      position: paragraph.position,
    });
    return paragraph;
  }
};

/** @import {Plugin, Settings} from "unified" */

/**
 * @type {Plugin<[], Settings>}
 */
const esSyntax = function () {
  const { Parser } = this;
  const { blockTokenizers, blockMethods, inlineTokenizers, inlineMethods } =
    Parser.prototype;

  blockTokenizers.esSyntax = tokenizeEsSyntax;
  blockTokenizers.esComment = tokenizeEsCommentBlock;
  inlineTokenizers.esComment = tokenizeEsComment;

  blockMethods.splice(blockMethods.indexOf("paragraph"), 0, "esSyntax");
  blockMethods.splice(blockMethods.indexOf("paragraph"), 0, "esComment");
  inlineMethods.splice(inlineMethods.indexOf("text"), 0, "esComment");
};

export { BLOCKS_REGEX, COMMENT_REGEX, esSyntax };
