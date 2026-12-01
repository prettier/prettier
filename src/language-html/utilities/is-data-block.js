const indentationInsensitiveScriptTypes = new Set([
  "module",
  "importmap",
  "speculationrules",
  // ["Legacy JavaScript MIME types"](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types#textjavascript)
  // and MIME types with charset were intentionally left off the list
  // since there is no reason to use them, and they still work without extra indentation.
  "text/javascript",
]);

function isScriptDataBlock(node) {
  if (!(node.kind === "element" && node.fullName === "script")) {
    return false;
  }

  const { type } = node.attrMap;
  return Boolean(type) && !indentationInsensitiveScriptTypes.has(type);
}

const styleSheetTypes = new Set([
  "text/css",
  // `text/x-scss` and `text/less` are the established `type` values for
  // SCSS and Less style blocks (see tests/format/html/css/scss.html and
  // less.html); their content is formatted by the CSS parser.
  "text/x-scss",
  "text/less",
]);

function isStyleDataBlock(node) {
  if (!(node.kind === "element" && node.fullName === "style")) {
    return false;
  }

  const { type } = node.attrMap;
  // A declared `type` outside the stylesheet types above is a data block,
  // mirroring isScriptDataBlock. No `type` means CSS (the default), and an
  // empty `type` is falsy, so it stays CSS as well.
  return Boolean(type) && !styleSheetTypes.has(type);
}

function isDataBlock(node) {
  return isScriptDataBlock(node) || isStyleDataBlock(node);
}

export { isDataBlock, isStyleDataBlock };
