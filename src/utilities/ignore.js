import fs from "node:fs/promises";
import path from "node:path";
import url from "node:url";
import createIgnore from "ignore";
import { isUrl, toPath } from "url-or-path";
import readFile from "./read-file.js";

/** @type {(filePath: string) => string} */
const slash =
  path.sep === "\\"
    ? (filePath) => filePath.replaceAll("\\", "/")
    : (filePath) => filePath;

/**
 * @param {string | URL} file
 * @param {string | URL | undefined} ignoreFile
 * @returns {string}
 */
function getRelativePath(file, ignoreFile) {
  const ignoreFilePath = toPath(ignoreFile);
  const filePath = isUrl(file) ? url.fileURLToPath(file) : path.resolve(file);

  return path.relative(
    // If there's an ignore-path set, the filename must be relative to the
    // ignore path, not the current working directory.
    ignoreFilePath ? path.dirname(ignoreFilePath) : process.cwd(),
    filePath,
  );
}

/**
 * Check the ignore file's directory without writing to the file system.
 * @param {string | URL} file
 */
async function isCaseSensitivePrettierIgnore(file) {
  const filePath = toPath(file);
  const { dir, base } = path.parse(filePath);
  // Git and custom ignore files keep the default case-insensitive matching.
  if (base !== ".prettierignore") {
    return false;
  }

  // A symlink may point to another source, such as .gitignore.
  const original = await fs
    .lstat(filePath, { bigint: true })
    .catch(() => undefined);
  if (!original?.isFile()) {
    return false;
  }

  // path.join would collapse ".." before the file system follows symlinks.
  const otherCase = base.toUpperCase();
  const otherPath = filePath.slice(0, -base.length) + otherCase;
  let other;
  try {
    other = await fs.lstat(otherPath, { bigint: true });
  } catch (/** @type {any} */ error) {
    // Only a missing alternate spelling establishes case sensitivity.
    return error.code === "ENOENT";
  }

  if (other.dev !== original.dev || other.ino !== original.ino) {
    return true;
  }

  // Two hard links share an inode but have separate directory entries.
  if (original.nlink > 1n) {
    const entries = await fs.readdir(dir || ".").catch(() => []);
    return entries.includes(base) && entries.includes(otherCase);
  }

  return false;
}

/**
 * @param {string | URL | undefined} ignoreFile
 * @param {boolean} [withNodeModules]
 * @returns {Promise<(file: string | URL) => boolean>}
 */
async function createSingleIsIgnoredFunction(ignoreFile, withNodeModules) {
  const content = ignoreFile && (await readFile(ignoreFile));
  if (!content && withNodeModules) {
    return;
  }

  const ignore = createIgnore({ allowRelativePaths: true });
  if (content) {
    ignore.add(
      (await isCaseSensitivePrettierIgnore(ignoreFile))
        ? createIgnore({ ignorecase: false }).add(content)
        : content,
    );
  }

  // Keep the built-in exclusion case-insensitive.
  if (!withNodeModules) {
    ignore.add("node_modules");
  }

  return (file) =>
    ignore.checkIgnore(slash(getRelativePath(file, ignoreFile))).ignored;
}

/**
 * @param {(string | URL)[]} ignoreFiles
 * @param {boolean?} withNodeModules
 * @returns {Promise<(file: string | URL) => boolean>}
 */
async function createIsIgnoredFunction(ignoreFiles, withNodeModules) {
  // If `ignoreFilePaths` is empty, we still want `withNodeModules` to work
  if (ignoreFiles.length === 0 && !withNodeModules) {
    ignoreFiles = [undefined];
  }

  const isIgnoredFunctions = (
    await Promise.all(
      ignoreFiles.map((ignoreFile) =>
        createSingleIsIgnoredFunction(ignoreFile, withNodeModules),
      ),
    )
  ).filter(Boolean);

  return (file) => isIgnoredFunctions.some((isIgnored) => isIgnored(file));
}

/**
 * @param {string | URL} file
 * @param {{ignorePath: string[], withNodeModules?: boolean}} options
 * @returns {Promise<boolean>}
 */
async function isIgnored(file, options) {
  const { ignorePath: ignoreFiles, withNodeModules } = options;
  const isIgnored = await createIsIgnoredFunction(ignoreFiles, withNodeModules);
  return isIgnored(file);
}

export { createIsIgnoredFunction, isIgnored };
