const hasPrettierIgnore = (path) =>
  path.node?.comments?.some(
    (comment) => comment.value.trim() === "prettier-ignore",
  );

export { hasPrettierIgnore };
