function canAttachComment(node /* , ancestors */) {
  return node.kind !== "Comment";
}

export { canAttachComment };
