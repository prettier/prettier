import normalizeFormatOptions from "../../src/main/normalize-format-options.js";
import createPlugin from "../config/utilities/create-plugin.cjs";

const parser = "normalize-format-options-test";
const options = {
  foo: {
    type: "choice",
    category: "test",
    default: "a",
    description: "Foo",
    choices: [
      { value: "a", description: "A" },
      { value: "b", description: "B" },
    ],
  },
};
const plugin = {
  ...createPlugin({ name: parser, print: (text) => text }),
  options,
};

describe("normalizeFormatOptions", () => {
  test("collects supported options once per `plugins` array", async () => {
    let reads = 0;
    const pluginWithCounter = {
      ...plugin,
      get options() {
        reads++;
        return options;
      },
    };
    const plugins = [pluginWithCounter];

    await normalizeFormatOptions({ parser, plugins });
    await normalizeFormatOptions({ parser, plugins, foo: "b" });
    await normalizeFormatOptions({ parser, plugins }, { passThrough: true });
    expect(reads).toBe(1);

    await normalizeFormatOptions({ parser, plugins: [pluginWithCounter] });
    expect(reads).toBe(2);
  });

  test("does not share values between calls with the same `plugins`", async () => {
    const plugins = [plugin];

    expect(
      await normalizeFormatOptions({ parser, plugins, foo: "b", tabWidth: 8 }),
    ).toMatchObject({ foo: "b", tabWidth: 8 });
    expect(await normalizeFormatOptions({ parser, plugins })).toMatchObject({
      foo: "a",
      tabWidth: 2,
    });
  });

  test("validates values on every call with the same `plugins`", async () => {
    const plugins = [plugin];
    await normalizeFormatOptions({ parser, plugins, foo: "a" });

    for (let index = 0; index < 2; index++) {
      await expect(
        normalizeFormatOptions({ parser, plugins, foo: "c" }),
      ).rejects.toThrow("Invalid foo value.");
    }
  });
});
