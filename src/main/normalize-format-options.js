import { UndefinedParserError } from "../common/errors.js";
import { getSupportInfo } from "../main/support.js";
import { getOrInsertComputed } from "../utilities/get-or-insert.js";
import inferParser from "../utilities/infer-parser.js";
import normalizeOptions from "./normalize-options.js";
import {
  getParserPluginByParserName,
  getPrinterPluginByAstFormat,
  initParser,
  initPrinter,
} from "./parser-and-printer.js";

const formatOptionsHiddenDefaults = {
  astFormat: "estree",
  printer: {},
  originalText: undefined,
  locStart: null,
  locEnd: null,
  getVisitorKeys: null,
};

// Embedded code is normalized once per `textToDoc` call, all with the same
// `plugins` array, so only collect the options supported by those plugins once.
const supportOptionsCache = new WeakMap();
function getSupportOptions(plugins) {
  return getOrInsertComputed(
    supportOptionsCache,
    plugins,
    () => getSupportInfo({ plugins, showDeprecated: true }).options,
  );
}

// Copy options and fill in default values.
async function normalizeFormatOptions(options, opts = {}) {
  const rawOptions = { ...options };

  if (!rawOptions.parser) {
    if (!rawOptions.filepath) {
      throw new UndefinedParserError(
        "No parser and no file path given, couldn't infer a parser.",
      );
    }

    rawOptions.parser = inferParser(rawOptions, {
      physicalFile: rawOptions.filepath,
    });

    if (!rawOptions.parser) {
      throw new UndefinedParserError(
        `No parser could be inferred for file "${rawOptions.filepath}".`,
      );
    }
  }

  const supportOptions = getSupportOptions(options.plugins);

  const defaults = {
    ...formatOptionsHiddenDefaults,
    ...Object.fromEntries(
      supportOptions
        .filter((optionInfo) => optionInfo.default !== undefined)
        .map((option) => [option.name, option.default]),
    ),
  };

  const parserPlugin = getParserPluginByParserName(
    rawOptions.plugins,
    rawOptions.parser,
  );

  const parser = await initParser(parserPlugin, rawOptions.parser);
  rawOptions.astFormat = parser.astFormat;
  rawOptions.locEnd = parser.locEnd;
  rawOptions.locStart = parser.locStart;

  const printerPlugin = parserPlugin.printers?.[parser.astFormat]
    ? parserPlugin
    : getPrinterPluginByAstFormat(rawOptions.plugins, parser.astFormat);
  const printer = await initPrinter(printerPlugin, parser.astFormat);

  rawOptions.printer = printer;
  rawOptions.getVisitorKeys = printer.getVisitorKeys;

  const pluginDefaults = printerPlugin.defaultOptions
    ? Object.fromEntries(
        Object.entries(printerPlugin.defaultOptions).filter(
          ([, value]) => value !== undefined,
        ),
      )
    : {};

  const mixedDefaults = { ...defaults, ...pluginDefaults };

  for (const [k, value] of Object.entries(mixedDefaults)) {
    rawOptions[k] ??= value;
  }

  if (rawOptions.parser === "json") {
    rawOptions.trailingComma = "none";
  }

  return normalizeOptions(rawOptions, supportOptions, {
    passThrough: Object.keys(formatOptionsHiddenDefaults),
    ...opts,
  });
}

export default normalizeFormatOptions;
export { formatOptionsHiddenDefaults };
