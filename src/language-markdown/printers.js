import { insertPragmaByParser } from "../constants.js";
import embed from "./embed.js";
import { massageAstNode } from "./massage-ast/index.js";
import { mdx } from "./parsers.js";
import { insertMdxPragma, insertPragma } from "./pragma.js";
import { printMdast, printPrettierIgnored } from "./print/index.js";
import preprocess from "./print/preprocess.js";
import getVisitorKeys from "./traverse/get-visitor-keys.js";
import { hasPrettierIgnore } from "./utilities.js";

// Only the built-in MDX parser needs a different pragma for the mdast printer.
Object.defineProperty(insertPragma, insertPragmaByParser, {
  value: new Map([[mdx, insertMdxPragma]]),
});

const printer = {
  features: {
    experimental_frontMatterSupport: {
      massageAstNode: true,
      embed: true,
      print: true,
    },
  },
  preprocess,
  print: printMdast,
  embed,
  massageAstNode,
  hasPrettierIgnore,
  insertPragma,
  getVisitorKeys,
  printPrettierIgnored,
};

export { printer as mdast };
