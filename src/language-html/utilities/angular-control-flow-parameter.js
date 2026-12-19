// cspell:ignore Tmpl
import {
  parseTemplate,
  TmplAstBoundaryBlock,
  TmplAstDeferredBlock,
} from "@angular/compiler";

function getAngularParameterExpressionRange(blockName, expression) {
  if (blockName === "defer" && expression.includes("viewport")) {
    // A placeholder is required for viewport triggers without a reference.
    const prefix = "@defer (";
    const { nodes, errors } = parseTemplate(
      prefix + expression + ") {} @placeholder {<div></div>}",
      "",
    );
    const [block] = nodes;
    if (errors || !(block instanceof TmplAstDeferredBlock)) {
      return;
    }

    const viewport =
      block.triggers.viewport ??
      block.prefetchTriggers.viewport ??
      block.hydrateTriggers.viewport;
    if (viewport?.options && viewport.nameSpan) {
      return {
        start: viewport.nameSpan.start.offset - prefix.length,
        end: viewport.sourceSpan.end.offset - prefix.length,
      };
    }
  }

  if (blockName === "error") {
    const prefix = "@boundary {} @error (";
    const { nodes, errors } = parseTemplate(prefix + expression + ") {}", "");
    const [block] = nodes;
    if (errors || !(block instanceof TmplAstBoundaryBlock)) {
      return;
    }

    const condition = block.errorBlocks[0]?.expression;
    if (condition) {
      const start = condition.sourceSpan.start - prefix.length;
      const end = condition.sourceSpan.end - prefix.length;

      // Preserve source the compiler did not include in the condition, and
      // avoid changing the meaning of conditions spanning multiple lines.
      if (
        expression.slice(0, start).trim() === "when" &&
        !expression.slice(end).trim() &&
        !/[\r\n\u2028\u2029]/u.test(expression.slice(start, end))
      ) {
        return { start, end };
      }
    }
  }
}

export default getAngularParameterExpressionRange;
