test("should ignore files case sensitively", async () => {
  const { stdout } = await runCli("cli/ignore-case-sensitive", [
    "*.js",
    "--list-different",
  ]);

  // Should only ignore `bar.js` not `FOO.js`
  expect(stdout).toBe("FOO.js");
});
