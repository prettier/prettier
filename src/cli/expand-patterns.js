import fs from "node:fs";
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
 * @param {(directory: string) => boolean} [isIgnoredDirectory]
 */
async function* expandPatterns(context, isIgnoredDirectory) {
  const seen = new Set();
  let noResults = true;

  const results = expandPatternsInternal(context, isIgnoredDirectory);
  for await (const { filePaths, ignoreUnknown, error } of results) {
    noResults = false;
    if (error) {
      yield { error };
      continue;
    }

    for (const filePath of filePaths) {
      const filename = path.resolve(filePath);

      // filter out duplicates
      if (seen.has(filename)) {
        continue;
      }

      seen.add(filename);
      yield { filename, ignoreUnknown };
    }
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
 * @param {(directory: string) => boolean} [isIgnoredDirectory]
 */
async function* expandPatternsInternal(context, isIgnoredDirectory) {
  const errorOnUnmatchedPattern =
    context.argv.errorOnUnmatchedPattern !== false;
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

    let stat;
    try {
      stat = await lstatSafe(absolutePath);
    } catch (error) {
      // Even the literal path check can fail inside an unreadable directory.
      // Check the glob's base, since "data/**" may match a rule like "data/*".
      if (
        error.code === "EACCES" &&
        isIgnoredDirectory &&
        fastGlob
          .generateTasks(fixWindowsSlashes(pattern))
          .every(({ base }) => isIgnoredDirectory(base))
      ) {
        yield { filePaths: [] };
        continue;
      }
      throw error;
    }
    if (stat) {
      if (stat.isSymbolicLink()) {
        if (errorOnUnmatchedPattern) {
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
      globOptions.ignore.push(fixWindowsSlashes(pattern.slice(1)));
    } else {
      entries.push({
        type: "glob",
        glob: fixWindowsSlashes(pattern),
        input: pattern,
      });
    }
  }

  for (const { type, glob, input, ignoreUnknown } of entries) {
    let result;
    let hasIgnoredMatches = false;

    try {
      result = await fastGlob(glob, {
        ...globOptions,
        fs: {
          readdir(directory, options, callback) {
            if (isIgnoredDirectory?.(directory)) {
              hasIgnoredMatches = true;
              queueMicrotask(() => callback(null, []));
              return;
            }
            fs.readdir(directory, options, callback);
          },
        },
      });

      // Only explicit globs need to distinguish no matches from ignored matches.
      // The first pass already reported any errors outside ignored directories.
      if (
        type === "glob" &&
        result.length === 0 &&
        hasIgnoredMatches &&
        errorOnUnmatchedPattern
      ) {
        const matches = await fastGlob(glob, {
          ...globOptions,
          suppressErrors: true,
        });
        hasIgnoredMatches = matches.length > 0;
      }
    } catch ({ message }) {
      /* c8 ignore next 4 */
      yield {
        error: `${errorMessages.globError[type]}: "${input}".\n${message}`,
      };
      continue;
    }

    if (result.length === 0 && !hasIgnoredMatches) {
      if (errorOnUnmatchedPattern) {
        yield { error: `${errorMessages.emptyResults[type]}: "${input}".` };
      }
    } else {
      yield { filePaths: sortPaths(result), ignoreUnknown };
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

export { expandPatterns };
