import * as prettier from "../../src/index.js";
import * as standalone from "../../src/standalone.js";
import createPlugin from "../config/utilities/create-plugin.cjs";

const parser = "reused-plugins-array-test";
const plugin = {
  ...createPlugin({
    name: parser,
    print: (text, options) => options.foo,
    finalNewLine: false,
  }),
  options: {
    foo: {
      type: "string",
      category: "test",
      default: "default",
      description: "Foo",
    },
  },
};

test.each([
  ["index", prettier],
  ["standalone", standalone],
])(
  "%s: uses the options of a plugin added to a reused `plugins` array",
  async (_, { format }) => {
    const plugins = [createPlugin({ name: "other", print: (text) => text })];
    await format("text", { parser: "other", plugins });

    plugins.push(plugin);

    expect(await format("text", { parser, plugins })).toBe("default");
    expect(await format("text", { parser, plugins, foo: "bar" })).toBe("bar");
    await expect(format("text", { parser, plugins, foo: 5 })).rejects.toThrow(
      "Invalid foo value.",
    );
  },
);
