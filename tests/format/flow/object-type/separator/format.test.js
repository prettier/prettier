runFormatTest(import.meta, ["flow"]);
runFormatTest(import.meta, ["flow"], { semi: false });
runFormatTest(import.meta, ["flow"], { trailingComma: "none" });
runFormatTest(import.meta, ["flow"], { semi: false, trailingComma: "none" });
runFormatTest(import.meta, ["flow"], { semi: false, objectWrap: "collapse" });
