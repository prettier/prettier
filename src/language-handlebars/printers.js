import embed from "./embed.js";
import getVisitorKeys from "./get-visitor-keys.js";
import { massageAstNode } from "./massage-ast/index.js";
import { print } from "./printer-glimmer.js";
import { hasPrettierIgnore } from "./utilities.js";

const glimmer = {
  features: {
    experimental_frontMatterSupport: {
      massageAstNode: true,
      embed: true,
      print: true,
    },
    experimental_stripTrailingHardlineFromEmbeddedDocs: false,
  },
  print,
  massageAstNode,
  hasPrettierIgnore,
  getVisitorKeys,
  embed,
};

export { glimmer };
