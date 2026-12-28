/**
@import AstPath from "../../common/ast-path.js";
*/

/**
 * @param {AstPath} path
 * @returns {boolean}
 */
const isUnionMember = ({ key, parent }) =>
  key === "types" &&
  (parent.kind === "UnionTypeDefinition" ||
    parent.kind === "UnionTypeExtension");

export { isUnionMember };
