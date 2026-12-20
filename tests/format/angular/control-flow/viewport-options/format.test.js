runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      "@defer (prefetch on timer(1s), viewport({threshold:[0,0.5,1]}), immediate) {} @placeholder {<div></div>}",
      "@defer (on viewport({threshold:[0,0.5,1]}), immediate) {} @placeholder {<div></div>}",
    ],
  },
  ["angular"],
  { printWidth: 30 },
);
