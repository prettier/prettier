const snippets = [
  {
    code: "[data-x=a\u{00a0}] {\n}\n",
    output: '[data-x="a\u{00a0}"] {\n}\n',
  },
];

runFormatTest({ importMeta: import.meta, snippets }, ["css"]);
runFormatTest(import.meta, ["css"], { singleQuote: true });
