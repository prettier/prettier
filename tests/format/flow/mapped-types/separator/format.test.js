runFormatTest(import.meta, ["flow", "typescript"]);
runFormatTest(import.meta, ["flow", "typescript"], { semi: false });
runFormatTest(import.meta, ["flow", "typescript"], { trailingComma: "none" });
