runFormatTest(import.meta, ["babel", "typescript", "flow"]);
runFormatTest(import.meta, ["babel", "typescript", "flow"], { printWidth: 40 });
runFormatTest(import.meta, ["babel", "typescript", "flow"], {
  printWidth: 8,
  singleQuote: true,
});
