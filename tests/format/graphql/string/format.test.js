runFormatTest(
  {
    importMeta: import.meta,
    snippets: [
      {
        name: "escaped unicode string",
        code: String.raw`{ field(arg: "\u{1F4A9} \uD83D\uDCA9 💩") }`,
        output:
          String.raw`{
  field(arg: "\u{1F4A9} \uD83D\uDCA9 💩")
}` + "\n",
      },
      {
        name: "string escape sequences",
        code: String.raw`{
  field(
    short: "first\rsecond"
    unicode: "first\u000Dsecond"
    escapedQuote: "a\"b"
    backslash: "a\\b"
    lineSeparator: "first\u{2028}second"
  )
}`,
        output:
          String.raw`{
  field(
    short: "first\rsecond"
    unicode: "first\u000Dsecond"
    escapedQuote: "a\"b"
    backslash: "a\\b"
    lineSeparator: "first\u{2028}second"
  )
}` + "\n",
      },
    ],
  },
  ["graphql"],
);
