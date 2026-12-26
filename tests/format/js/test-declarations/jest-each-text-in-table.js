// Text after a row
test.each`
a | b | expected
${1} | ${1} | ${2} // comment
${11} | ${1}|${222}
`("$a + $b", () => {});

// Text between cells
test.each`
a | b | expected
${1} | /* comment */ ${1} | ${2}
${11} | ${1}|${222}
`("$a + $b", () => {});

// Own line text between rows
describe.each`
a | b | expected
${1} | ${1} | ${2}
// comment
${11} | ${1}|${222}
`("$a + $b", () => {});

// Own line text after the last row
describe.only.each`
a | b | expected
${1} | ${1} | ${2}
${11} | ${1}|${222}
// comment
`("$a + $b", () => {});

// Cell that is not an expression
test.each`
a | b
${1} | foo
`("$a + $b", () => {});

// Only the text of the table matters, not the expressions
test.each`
a | b
${"// not a comment"} | ${/* comment */ 1}
${1} | ${2}
`("$a + $b", () => {});
