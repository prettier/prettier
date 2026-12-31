import * as Kind from "graphql/language/kinds_";

function massageAstNode(original, cloned, parent) {
  // Only descriptions are trimmed when expanding single-line block strings.
  if (
    original.kind === Kind.STRING &&
    original.block &&
    parent?.description === original &&
    !original.value.includes("\n")
  ) {
    cloned.value = original.value.trim();
  }
}

massageAstNode.ignoredProperties = new Set(["loc", "comments"]);

export { massageAstNode };
