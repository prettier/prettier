import { locEnd, locStart } from "./loc.js";
import { parse } from "./parse/index.js";
import { hasIgnorePragma, hasPragma } from "./pragma.js";

/**
@import {ParseOptions} from "graphql"
*/

const graphql = {
  parse,
  astFormat: "graphql",
  hasPragma,
  hasIgnorePragma,
  locStart,
  locEnd,
};

export { graphql };
