async function getSkeletonAnswers(): Promise<SkeletonAnswers> {
  let defaultAuthor = "";
  try {
    defaultAuthor = ( // $FlowFixMe
      await spawn("git", ["config", "user.name"], { maxBuffer: 1024 })
    ).stdout
      .toString("utf8")
      .trim();
  } catch (error) {}
  return { defaultAuthor };
}

async function f() {
  x = ( // c
    await a
  ) as T;
}

async function g() {
  x = ( // c
    await a
  )!;
}
