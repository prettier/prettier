import { parseFrontMatter } from "../main/front-matter/index.js";
import {
  FORMAT_PRAGMA_TO_INSERT,
  MARKDOWN_HAS_IGNORE_PRAGMA_REGEXP,
  MARKDOWN_HAS_PRAGMA_REGEXP,
  MDX_HAS_IGNORE_PRAGMA_REGEXP,
  MDX_HAS_PRAGMA_REGEXP,
} from "../utilities/pragma/pragma.evaluate.js";

const mdxPragma = Symbol("mdxPragma");

function createPragmaCheck(pattern, mdxPattern) {
  return (text) => {
    const content = parseFrontMatter(text).content.trimStart();
    if (content.match(pattern)?.index === 0) {
      return true;
    }
    // A label used elsewhere may be a real link reference.
    const match = mdxPattern?.exec(content);
    return Boolean(match && !content.includes(match[1], match[0].length));
  };
}

const hasPragma = createPragmaCheck(MARKDOWN_HAS_PRAGMA_REGEXP);
const hasIgnorePragma = createPragmaCheck(MARKDOWN_HAS_IGNORE_PRAGMA_REGEXP);
const hasMdxPragma = createPragmaCheck(
  MARKDOWN_HAS_PRAGMA_REGEXP,
  MDX_HAS_PRAGMA_REGEXP,
);
const hasMdxIgnorePragma = createPragmaCheck(
  MARKDOWN_HAS_IGNORE_PRAGMA_REGEXP,
  MDX_HAS_IGNORE_PRAGMA_REGEXP,
);

function prependPragma(text, pragma) {
  const { frontMatter } = parseFrontMatter(text);
  return frontMatter
    ? `${frontMatter.raw}\n\n${pragma}\n\n${text.slice(frontMatter.end.index)}`
    : `${pragma}\n\n${text}`;
}

function insertPragma(text) {
  return prependPragma(text, `<!-- @${FORMAT_PRAGMA_TO_INSERT} -->`);
}

// HTML comments fail to parse in MDX 2+, while JSX comments render as
// text in MDX 1. An unused reference definition is invisible in both.
function insertMdxPragma(text) {
  let label = "//";
  while (text.includes(`[${label}]`)) {
    label += "/";
  }
  return prependPragma(text, `[${label}]: @${FORMAT_PRAGMA_TO_INSERT}`);
}

export {
  hasIgnorePragma,
  hasMdxIgnorePragma,
  hasMdxPragma,
  hasPragma,
  insertMdxPragma,
  insertPragma,
  mdxPragma,
};
