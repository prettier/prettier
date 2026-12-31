runFormatTest(import.meta, ["babel", "typescript", "flow"], {
  bracketSameLine: true,
  errors: {
    typescript: ["in-end-tag.js"],
    flow: ["1209-jsx-element-value.js"],
  },
});
