import getPrettier from "../../../config/get-prettier.js";

runFormatTest(import.meta, ["less"]);

let prettier;
beforeAll(async () => {
  prettier = await getPrettier();
});

test("keeps --cursor-offset in Less each() detached ruleset arguments", async () => {
  const code =
    "each(range(2), {\n  .col-@{value} {\n    height: (@value * 50px);\n  }\n});";

  await expect(
    prettier.formatWithCursor(code, { parser: "less", cursorOffset: 4 }),
  ).resolves.toMatchObject({ formatted: `${code}\n`, cursorOffset: 4 });
  await expect(
    prettier.formatWithCursor(code, { parser: "less", cursorOffset: 5 }),
  ).resolves.toMatchObject({ formatted: `${code}\n`, cursorOffset: 5 });
});

test("keeps --cursor-offset with an empty Less detached ruleset", async () => {
  const code = "each(@list, {});";

  await expect(
    prettier.formatWithCursor(code, { parser: "less", cursorOffset: 0 }),
  ).resolves.toMatchObject({
    formatted: "each(@list, {\n});\n",
    cursorOffset: 0,
  });
  await expect(
    prettier.formatWithCursor(code, { parser: "less", cursorOffset: 4 }),
  ).resolves.toMatchObject({
    formatted: "each(@list, {\n});\n",
    cursorOffset: 4,
  });
});
