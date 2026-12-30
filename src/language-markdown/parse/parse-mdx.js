import footnotes from "remark-footnotes";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import unified from "unified";
import { isFrontMatter } from "../../main/front-matter/index.js";
import { hasMdxPragma, mdxPragma } from "../pragma.js";
import { BLOCKS_REGEX, esSyntax } from "./mdx.js";
import frontMatter from "./unified-plugins/front-matter.js";
import htmlToJsx from "./unified-plugins/html-to-jsx.js";
import liquid from "./unified-plugins/liquid.js";
import wikiLink from "./unified-plugins/wiki-link.js";

/**
 * based on [MDAST](https://github.com/syntax-tree/mdast) with following modifications:
 *
 * 1. restore unescaped character (Text)
 * 2. merge continuous Texts
 * 3. replace whitespaces in InlineCode#value with one whitespace
 *    reference: https://spec.commonmark.org/0.25/#example-605
 * 4. split Text into Sentence
 *
 * interface Word { value: string }
 * interface Whitespace { value: string }
 * interface Sentence { children: Array<Word | Whitespace> }
 * interface InlineCode { children: Array<Sentence> }
 */

async function parseMdx(text) {
  const processor = unified()
    .use(remarkParse, {
      commonmark: true,
      blocks: [BLOCKS_REGEX],
    })
    .use(footnotes)
    .use(frontMatter)
    .use(remarkMath)
    .use(esSyntax)
    .use(liquid)
    .use(htmlToJsx)
    .use(wikiLink);
  const ast = /** @type {Pick<import("mdast").Root, "type" | "children">} */ (
    await processor.run(processor.parse(text))
  );
  const first = ast.children.find((node) => !isFrontMatter(node));
  if (first?.type === "definition" && !first.title && hasMdxPragma(text)) {
    first[mdxPragma] = true;
  }
  return ast;
}

export { parseMdx };
