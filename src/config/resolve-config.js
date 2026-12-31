import path from "node:path";
import { pathToFileURL } from "node:url";
import { resolve as resolveModule } from "import-meta-resolve";
import micromatch from "micromatch";
import { isUrl, toPath } from "url-or-path";
import {
  clearEditorconfigCache,
  loadEditorconfig as loadEditorconfigForFile,
} from "./editorconfig/index.js";
import {
  clearPrettierConfigCache,
  loadPrettierConfig as loadPrettierConfigFile,
  searchPrettierConfig,
} from "./prettier-config/index.js";

function clearCache() {
  clearPrettierConfigCache();
  clearEditorconfigCache();
}

/**
@param {string} file
@param {{
  editorconfig?: boolean,
  useCache?: boolean,
}} options
*/
function loadEditorconfig(file, options) {
  if (!file || !options.editorconfig) {
    return;
  }

  const shouldCache = options.useCache;
  return loadEditorconfigForFile(file, { shouldCache });
}

/**
@param {string} file
@param {{
  useCache?: boolean,
  config?: string | URL
}} options
@returns {{
  config: any,
  configFile: string,
} | void}
*/
async function loadPrettierConfig(file, options) {
  const shouldCache = options.useCache;
  let configFile = options.config;

  if (!configFile) {
    const directory = file ? path.dirname(path.resolve(file)) : undefined;
    configFile = await searchPrettierConfig(directory, { shouldCache });
  }

  if (!configFile) {
    return;
  }

  configFile = toPath(configFile);
  const config = await loadPrettierConfigFile(configFile, { shouldCache });

  return { config, configFile };
}

/**
@param {string | URL} fileUrlOrPath
@param {*} options
*/
async function resolveConfig(fileUrlOrPath, options) {
  options = { useCache: true, ...options };
  const filePath = toPath(fileUrlOrPath);

  const [result, editorConfigured] = await Promise.all([
    loadPrettierConfig(filePath, options),
    loadEditorconfig(filePath, options),
  ]);

  if (!result && !editorConfigured) {
    return null;
  }

  const merged = {
    ...editorConfigured,
    ...mergeOverrides(result, filePath),
  };

  if (Array.isArray(merged.plugins) && result?.configFile) {
    merged.plugins = merged.plugins.map((value) =>
      resolvePlugin(value, result.configFile),
    );
  }

  return merged;
}

/**
@param {unknown} plugin
@param {string} configFile
*/
function resolvePlugin(plugin, configFile) {
  if (typeof plugin !== "string" || isUrl(plugin) || path.isAbsolute(plugin)) {
    return plugin;
  }

  if (plugin.startsWith(".")) {
    // Relative path
    return path.resolve(path.dirname(configFile), plugin);
  }

  try {
    // Resolve package names relative to the config file
    const url = resolveModule(plugin, pathToFileURL(configFile).href);
    return toPath(url);
  } catch {
    // Keep the original specifier, the error will be thrown when loading it
    return plugin;
  }
}

/**
@param {string | URL} fileUrlOrPath
*/
async function resolveConfigFile(fileUrlOrPath) {
  const directory = fileUrlOrPath
    ? path.dirname(path.resolve(toPath(fileUrlOrPath)))
    : undefined;
  const result = await searchPrettierConfig(directory, { shouldCache: false });
  return result ?? null;
}

function mergeOverrides(configResult, filePath) {
  const { config, configFile } = configResult || {};
  const { overrides, ...options } = config || {};
  if (filePath && overrides) {
    const relativeFilePath = path.relative(path.dirname(configFile), filePath);
    for (const override of overrides) {
      if (
        pathMatchesGlobs(
          relativeFilePath,
          override.files,
          override.excludeFiles,
        )
      ) {
        Object.assign(options, override.options);
      }
    }
  }

  return options;
}

// Based on ESLint: https://github.com/eslint/eslint/blob/master/lib/config/config-ops.js
function pathMatchesGlobs(filePath, patterns, excludedPatterns) {
  const patternList = Array.isArray(patterns) ? patterns : [patterns];
  // micromatch always matches against basename when the option is enabled
  // use only patterns without slashes with it to match minimatch behavior
  const { withSlashes = [], withoutSlashes = [] } = Object.groupBy(
    patternList,
    (pattern) => (pattern.includes("/") ? "withSlashes" : "withoutSlashes"),
  );

  return (
    micromatch.isMatch(filePath, withoutSlashes, {
      ignore: excludedPatterns,
      basename: true,
      dot: true,
    }) ||
    micromatch.isMatch(filePath, withSlashes, {
      ignore: excludedPatterns,
      basename: false,
      dot: true,
    })
  );
}

export { clearCache, resolveConfig, resolveConfigFile };
