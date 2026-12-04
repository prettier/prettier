for (
  let i of a // Hello
) {

}

for (
  let i in a // Hello
) {

}

for (const foo of bar // comment
) {
  console.log(foo)
}

async function f() {
  for await (const foo of bar // comment
  ) {
    console.log(foo)
  }
}

for (const foo of bar // comment
) console.log(foo);
