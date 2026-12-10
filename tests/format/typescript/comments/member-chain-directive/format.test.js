const code = `const value = { nested: {} };
value.nested
  // @ts-expect-error
  .unknown;
`;

runFormatTest({ importMeta: import.meta, snippets: [{ code, output: code }] }, [
  "typescript",
]);
