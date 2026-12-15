runFormatTest(import.meta, ["typescript"], {
  errors: {
    typescript: ["type-operator-namespace-references.ts"],
    "babel-ts": ["type-operator-namespace-references.ts"],
    "yuku-ts": ["type-operator-namespace-references.ts"],
  },
});
