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

export { isScriptDataBlock };
