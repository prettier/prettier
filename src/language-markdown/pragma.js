import { isFrontMatter, parseFrontMatter } from "../main/front-matter/index.js";
import {
  FORMAT_IGNORE_PRAGMAS,
  FORMAT_PRAGMA_TO_INSERT,
  FORMAT_PRAGMAS,
  MARKDOWN_HAS_IGNORE_PRAGMA_REGEXP,
  MARKDOWN_HAS_PRAGMA_REGEXP,
} from "../utilities/pragma/pragma.evaluate.js";

const hasPragma = (text) =>
  parseFrontMatter(text).content.trimStart().match(MARKDOWN_HAS_PRAGMA_REGEXP)
    ?.index === 0;

const hasIgnorePragma = (text) =>
  parseFrontMatter(text)
    .content.trimStart()
    .match(MARKDOWN_HAS_IGNORE_PRAGMA_REGEXP)?.index === 0;

const insertPragma = (text) => {
  const { frontMatter } = parseFrontMatter(text);
  const pragma = `<!-- @${FORMAT_PRAGMA_TO_INSERT} -->`;
  return frontMatter
    ? `${frontMatter.raw}\n\n${pragma}\n\n${text.slice(frontMatter.end.index)}`
    : `${pragma}\n\n${text}`;
};

function hasMdxReference(text, pragmas) {
  const { content } = parseFrontMatter(text);
  const label = /^(?:[ \t]*\n)* {0,3}(\[\/{2,}\]):/u.exec(content);
  if (!label) {
    return false;
  }

  const value = content.slice(label[0].length);
  const pragma = /^[ \t]*(?:\n[ \t]*)?@(\w+)/u.exec(value);
  if (!pragma || !pragmas.includes(pragma[1])) {
    return false;
  }

  const rest = value.slice(pragma[0].length);
  if (rest.includes(label[1])) {
    return false;
  }

  return startsWithTitle(rest)
    ? /^\s+(?:"Prettier"|'Prettier')[ \t]*(?:\n|$)/u.test(rest)
    : /^[ \t]*(?:\n|$)/u.test(rest);
}

// MDX 1 can consume the next paragraph as a link title even after a blank line.
function startsWithTitle(text) {
  return /^\s*["'(]/u.test(text);
}

const mdxPragma = {
  hasPragma: (text) => hasPragma(text) || hasMdxReference(text, FORMAT_PRAGMAS),
  hasIgnorePragma: (text) =>
    hasIgnorePragma(text) || hasMdxReference(text, FORMAT_IGNORE_PRAGMAS),
};

function normalizeMdxPragma(ast, text, options) {
  const index = isFrontMatter(ast.children[0]) ? 1 : 0;
  const node = ast.children[index];
  if (node?.type === "definition" && hasMdxReference(text, FORMAT_PRAGMAS)) {
    node.data = { ...node.data, isMdxPragma: true };
    return;
  }

  if (
    node?.type !== "html" ||
    !options?.insertPragma ||
    options.requirePragma ||
    options.printer?.insertPragma !== insertPragma
  ) {
    return;
  }

  // The shared mdast printer inserts an HTML comment. MDX 2+ rejects it,
  // while MDX 1 renders JSX comments. Use an unused reference instead.
  const match = /^<!--[ \t]*@(\w+)[ \t]*-->[ \t]*$/u.exec(node.value);
  if (!match || !FORMAT_PRAGMAS.includes(match[1])) {
    return;
  }

  let label = "//";
  while (text.includes(`[${label}]`)) {
    label += "/";
  }
  ast.children[index] = {
    type: "definition",
    identifier: label,
    label,
    url: `@${match[1]}`,
    title: startsWithTitle(text.slice(node.position.end.offset))
      ? "Prettier"
      : null,
    position: node.position,
    data: { isMdxPragma: true },
  };
}

export {
  hasIgnorePragma,
  hasPragma,
  insertPragma,
  mdxPragma,
  normalizeMdxPragma,
};
