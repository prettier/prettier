/**
 * @import AstPath from "../../common/ast-path.js";
 * @import {Doc} from "../../document/index.js";
 */

/**
 * @param {AstPath} path
 * @param {*} options
 * @returns {Doc}
 */
function printPrettierIgnored(path, options) {
  const originalText = options.originalText.slice(
    path.node.position.start.offset,
    path.node.position.end.offset,
  );

  if (options.parser === "mdx") {
    // MDX can include trailing blank lines in an import or export.
    // The parent printer already supplies the line breaks.
    if (path.node.type === "import" || path.node.type === "export") {
      return originalText.trimEnd();
    }

    return originalText;
  }

  switch (path.node.type) {
    case "list":
      if (
        path.findAncestor((p) => p.type === "blockquote") &&
        options.proseWrap !== "always"
      ) {
        return originalText.replace(/\n>\s*$/, "");
      }
      return originalText;
    default:
      return originalText;
  }
}

export { printPrettierIgnored };
