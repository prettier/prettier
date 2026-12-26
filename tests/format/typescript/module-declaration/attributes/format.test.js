runFormatTest(import.meta, ["typescript"], {
  errors: {
    typescript: [
      "attributes.ts",
      "single-type-attributes.ts",
      "object-wrap.ts",
      "comments.ts",
    ],
    "babel-ts": [
      "attributes.ts",
      "single-type-attributes.ts",
      "object-wrap.ts",
      "comments.ts",
    ],
  },
});
