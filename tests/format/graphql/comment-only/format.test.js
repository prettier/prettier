runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        code: "",
        name: "empty-1.graphql",
      },
      {
        code: "  \n  ",
        name: "empty-2.graphql",
      },
    ],
  },
  ["graphql"],
);
