import normalizeFormatOptions from "../../src/main/normalize-format-options.js";
import createPlugin from "../config/utilities/create-plugin.cjs";

const parser = "normalize-format-options-test";

// Counts how many times the options supported by the plugin are collected
function createPluginWithOptions(options) {
  let reads = 0;
  const plugin = {
    ...createPlugin({ name: parser, print: (text) => text }),
    get options() {
      reads++;
      return options;
    },
  };

  return { plugin, getReads: () => reads };
}

const fooOption = {
  type: "choice",
  category: "test",
  default: "a",
  description: "Foo",
  choices: [
    { value: "a", description: "A" },
    { value: "b", description: "B" },
  ],
};

describe("normalizeFormatOptions", () => {
  test("collects supported options once per `plugins` array", async () => {
    const { plugin, getReads } = createPluginWithOptions({ foo: fooOption });
    const plugins = [plugin];

    await normalizeFormatOptions({ parser, plugins });
    const reads = getReads();
    expect(reads).toBeGreaterThan(0);

    await normalizeFormatOptions({ parser, plugins, foo: "b" });
    await normalizeFormatOptions({ parser, plugins }, { passThrough: true });
    expect(getReads()).toBe(reads);

    await normalizeFormatOptions({ parser, plugins: [plugin] });
    expect(getReads()).toBe(reads * 2);
  });

  test("does not share values between calls with the same `plugins`", async () => {
    const { plugin } = createPluginWithOptions({ foo: fooOption });
    const plugins = [plugin];

    const first = await normalizeFormatOptions({
      parser,
      plugins,
      foo: "b",
      tabWidth: 8,
    });
    const second = await normalizeFormatOptions({ parser, plugins });

    expect(first).toMatchObject({ foo: "b", tabWidth: 8 });
    expect(second).toMatchObject({ foo: "a", tabWidth: 2 });
  });

  test("validates values on every call with the same `plugins`", async () => {
    const { plugin } = createPluginWithOptions({ foo: fooOption });
    const plugins = [plugin];

    await normalizeFormatOptions({ parser, plugins, foo: "a" });

    for (let index = 0; index < 2; index++) {
      await expect(
        normalizeFormatOptions({ parser, plugins, foo: "c" }),
      ).rejects.toThrow("Invalid foo value.");
    }
  });

  test("uses the options of the plugins it is called with", async () => {
    const { plugin: pluginA } = createPluginWithOptions({ foo: fooOption });
    const { plugin: pluginB } = createPluginWithOptions({
      foo: { ...fooOption, default: "b" },
    });

    const optionsA = await normalizeFormatOptions({
      parser,
      plugins: [pluginA],
    });
    const optionsB = await normalizeFormatOptions({
      parser,
      plugins: [pluginB],
    });

    expect(optionsA.foo).toBe("a");
    expect(optionsB.foo).toBe("b");
  });
});
