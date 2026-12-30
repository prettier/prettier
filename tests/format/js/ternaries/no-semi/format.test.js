runFormatTest(import.meta, ["babel", "flow", "typescript"], { semi: false });
runFormatTest(import.meta, ["babel", "flow", "typescript"], {
  semi: false,
  experimentalTernaries: true,
});
