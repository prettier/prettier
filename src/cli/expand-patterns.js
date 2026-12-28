import path from "node:path";
import {
  directoryIgnorerWithNodeModules,
  directoryIgnorerWithoutNodeModules,
} from "./directory-ignorer.js";
import { fastGlob } from "./prettier-internal.js";
import { lstatSafe, normalizeToPosix } from "./utilities.js";

/** @import {Context} from './context.js' */

/**
 * @param {Context} context
 */
async function* expandPatterns(context) {
  const seen = new Set();
  let noResults = true;

  for await (const { filePath, ignoreUnknown, error } of expandPatternsInternal(
    context,
  )) {
    noResults = false;
    if (error) {
      yield { error };
      continue;
    }

    const filename = path.resolve(filePath);

    // filter out duplicates
    if (seen.has(filename)) {
      continue;
    }

    seen.add(filename);
    yield { filename, ignoreUnknown };
  }

  if (noResults && context.argv.errorOnUnmatchedPattern !== false) {
    // If there was no files and no other errors, let's yield a general error.
    yield {
      error: `No matching files. Patterns: ${context.filePatterns.join(" ")}`,
    };
  }
}

/**
 * @param {Context} context
 */
async function* expandPatternsInternal(context) {
  const directoryIgnorer =
    context.argv.withNodeModules === true
      ? directoryIgnorerWithoutNodeModules
      : directoryIgnorerWithNodeModules;
  const globOptions = {
    dot: true,
    ignore: [...directoryIgnorer.ignorePatterns],
    followSymbolicLinks: false,
  };
  const cwd = process.cwd();

  /** @type {Array<{ type: 'file' | 'dir' | 'glob'; glob: string; input: string; }>} */
  const entries = [];

  for (const pattern of context.filePatterns) {
    const absolutePath = path.resolve(pattern);

    if (directoryIgnorer.shouldIgnore(absolutePath)) {
      continue;
    }

    const stat = await lstatSafe(absolutePath);
    if (stat) {
      if (stat.isSymbolicLink()) {
        if (context.argv.errorOnUnmatchedPattern !== false) {
          yield {
            error: `Explicitly specified pattern "${pattern}" is a symbolic link.`,
          };
        } else {
          context.logger.debug(
            `Skipping pattern "${pattern}", as it is a symbolic link.`,
          );
        }
      } else if (stat.isFile()) {
        entries.push({
          type: "file",
          glob: escapePathForGlob(fixWindowsSlashes(pattern)),
          input: pattern,
        });
      } else if (stat.isDirectory()) {
        /*
        1. Remove trailing `/`, `fast-glob` can't find files for `src//*.js` pattern
        2. Cleanup dirname, when glob `src/../*.js` pattern with `fast-glob`,
          it returns files like 'src/../index.js'
        */
        const relativePath = path.relative(cwd, absolutePath) || ".";
        const prefix = escapePathForGlob(fixWindowsSlashes(relativePath));
        entries.push({
          type: "dir",
          glob: `${prefix}/**/*`,
          input: pattern,
          ignoreUnknown: true,
        });
      }
    } else if (pattern[0] === "!") {
      // convert negative patterns to `ignore` entries
      const fixedPattern = fixWindowsSlashes(pattern.slice(1));
      const normalizedPattern = normalizeGlobPattern(
        fixedPattern,
        /* isNegative */ true,
      );
      globOptions.ignore.push(normalizedPattern);
      // Keep the unnormalized Windows drive pattern so fast-glob's DeepFilter
      // still matches entries from a positive drive-root glob that was not
      // collapsed to `C:/`.
      if (
        normalizedPattern !== fixedPattern &&
        /^[a-z]:\//i.test(normalizedPattern)
      ) {
        globOptions.ignore.push(fixedPattern);
      }
    } else {
      entries.push({
        type: "glob",
        glob: normalizeGlobPattern(pattern),
        input: pattern,
      });
    }
  }

  for (const { type, glob, input, ignoreUnknown } of entries) {
    let result;

    try {
      result = await fastGlob(glob, globOptions);
    } catch ({ message }) {
      /* c8 ignore next 4 */
      yield {
        error: `${errorMessages.globError[type]}: "${input}".\n${message}`,
      };
      continue;
    }

    if (result.length === 0) {
      if (context.argv.errorOnUnmatchedPattern !== false) {
        yield { error: `${errorMessages.emptyResults[type]}: "${input}".` };
      }
    } else {
      yield* sortPaths(result).map((filePath) => ({ filePath, ignoreUnknown }));
    }
  }
}

const errorMessages = {
  globError: {
    file: "Unable to resolve file",
    dir: "Unable to expand directory",
    glob: "Unable to expand glob pattern",
  },
  emptyResults: {
    file: "Explicitly specified file was ignored due to negative glob patterns",
    dir: "No supported files were found in the directory",
    glob: "No files matching the pattern were found",
  },
};

/**
 * @param {string[]} paths
 */
function sortPaths(paths) {
  return paths.sort((a, b) => a.localeCompare(b));
}

/**
 * This function should be replaced with `fastGlob.escapePath` when these issues are fixed:
 * - https://github.com/mrmlnc/fast-glob/issues/262
 * - https://github.com/mrmlnc/fast-glob/issues/494
 * @param {string} path
 */
function escapePathForGlob(path) {
  return fastGlob
    .escapePath(
      path.replaceAll("\\", "\0"), // Workaround for fast-glob#262 (part 1)
    )
    .replaceAll("\0", String.raw`@(\\)`) // Workaround for fast-glob#262 (part 2)
    .replaceAll('"', String.raw`@(\")`); // Workaround for fast-glob#494
}

/**
 * Using backslashes in globs is probably not okay, but not accepting
 * backslashes as path separators on Windows is even more not okay.
 * https://github.com/prettier/prettier/pull/6776#discussion_r380723717
 * https://github.com/mrmlnc/fast-glob#how-to-write-patterns-on-windows
 */
const fixWindowsSlashes = normalizeToPosix;

/**
 * @param {string} segment
 */
function isDynamicSegment(segment) {
  if (!segment) {
    return false;
  }

  if (
    fastGlob.isDynamicPattern(segment) ||
    segment.includes("{") ||
    segment.includes("[") ||
    /[!*+?@]\(/.test(segment)
  ) {
    return true;
  }

  // A group can span multiple path segments, but ordinary directory names
  // such as "Program Files (x86)" can contain balanced parentheses.
  let openParentheses = 0;
  for (const character of segment) {
    if (character === "(") {
      openParentheses++;
    } else if (character === ")" && openParentheses > 0) {
      openParentheses--;
    }
  }
  return openParentheses > 0;
}

/**
 * @param {string} pattern
 * @param {boolean} [isNegative]
 */
function normalizeGlobPattern(pattern, isNegative = false) {
  const fixedPattern = fixWindowsSlashes(pattern);
  if (!path.isAbsolute(fixedPattern)) {
    return fixedPattern;
  }

  const segments = fixedPattern.split("/");
  const dynamicIndex = segments.findIndex(isDynamicSegment);
  const staticSegments =
    dynamicIndex === -1 ? segments : segments.slice(0, dynamicIndex);

  if (!staticSegments.includes(".") && !staticSegments.includes("..")) {
    return fixedPattern;
  }

  const prefix = fixWindowsSlashes(path.normalize(staticSegments.join("/")));
  if (dynamicIndex === -1) {
    return prefix;
  }

  // On Windows, fast-glob extracts a bare drive letter (`C:`) as the task base
  // for patterns like `C:/*.js`, which `path.resolve(cwd, "C:")` resolves to
  // the current directory on that drive rather than `C:\`.
  if (!isNegative && /^[a-z]:\/$/i.test(prefix)) {
    return fixedPattern;
  }

  const separator = prefix.endsWith("/") ? "" : "/";
  return prefix + separator + segments.slice(dynamicIndex).join("/");
}

export { expandPatterns };
