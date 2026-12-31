import { format } from "../../src/index.js";
import normalizeFormatOptions from "../../src/main/normalize-format-options.js";
import createPlugin from "../config/utilities/create-plugin.cjs";

const parser = "normalize-format-options-test";
const createStringOption = (properties) => ({
  type: "string",
  category: "test",
  default: "default",
  description: "Test",
  ...properties,
});

describe("normalizeFormatOptions with `parentOptions`", () => {
  const normalized = [];
  const plugin = {
    ...createPlugin({ name: parser, print: (text) => text }),
    options: {
      foo: createStringOption({
        // Called every time a value is normalized
        exception(value) {
          normalized.push(value);
          return false;
        },
      }),
    },
  };
  let parentOptions;

  beforeEach(async () => {
    parentOptions = await normalizeFormatOptions({ parser, plugins: [plugin] });
    normalized.length = 0;
  });

  test("does not normalize unchanged values", async () => {
    const options = await normalizeFormatOptions(
      { ...parentOptions, tabWidth: 8 },
      { passThrough: true, parentOptions },
    );

    expect(options).toMatchObject({ foo: "default", tabWidth: 8 });
    expect(normalized).toStrictEqual([]);
  });

  test("normalizes changed values", async () => {
    const options = await normalizeFormatOptions(
      { ...parentOptions, foo: "changed" },
      { passThrough: true, parentOptions },
    );

    expect(options.foo).toBe("changed");
    expect(normalized).toStrictEqual(["changed"]);
    await expect(
      normalizeFormatOptions(
        { ...parentOptions, foo: 1 },
        { passThrough: true, parentOptions },
      ),
    ).rejects.toThrow("Invalid foo value.");
  });
});

describe("options changed by `embed`", () => {
  const createEmbeddedPlugin = () => ({
    ...createPlugin({
      name: parser,
      print: (text, options) => String(options.foo),
      finalNewLine: false,
    }),
    options: { foo: createStringOption() },
  });
  const createParentPlugin = (beforeEmbed) => {
    const plugin = createPlugin({ name: "parent", print: (text) => text });
    plugin.printers.parent.embed = () => (textToDoc, print, path, options) => {
      beforeEmbed(options);
      return textToDoc("text", { parser });
    };
    return plugin;
  };

  test("added plugin", async () => {
    const parentPlugin = createParentPlugin(({ plugins }) => {
      plugins.push(createEmbeddedPlugin());
    });

    expect(
      await format("text", { parser: "parent", plugins: [parentPlugin] }),
    ).toBe("default");
  });

  test("added option", async () => {
    const embeddedPlugin = createEmbeddedPlugin();
    const { options } = embeddedPlugin;
    embeddedPlugin.options = {};
    const parentPlugin = createParentPlugin(() => {
      Object.assign(embeddedPlugin.options, options);
    });

    expect(
      await format("text", {
        parser: "parent",
        plugins: [parentPlugin, embeddedPlugin],
      }),
    ).toBe("default");
  });
});
