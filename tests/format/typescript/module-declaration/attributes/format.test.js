runFormatTest(import.meta, ["typescript"], {
  errors: {
    typescript: ["attributes.ts", "single-type-attributes.ts"],
    "babel-ts": ["attributes.ts", "single-type-attributes.ts"],
    "yuku-ts": ["attributes.ts", "single-type-attributes.ts"],
  },
});
