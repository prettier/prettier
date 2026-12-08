runFormatTest(import.meta, ["typescript"], {
  errors: {
    typescript: ["attributes.ts"],
    "babel-ts": ["attributes.ts"],
    "yuku-ts": ["attributes.ts"],
  },
});
