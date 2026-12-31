import { commentsPropertyInOptions } from "../../../constants.js";
import { addLeadingComment } from "../../../main/comments/utilities.js";
import hasNewline from "../../../utilities/has-newline.js";
import { locEnd, locStart } from "../../location/index.js";
import { createTypeCheckFunction } from "../../utilities/create-type-check-function.js";
import { isPrettierIgnoreComment } from "../../utilities/is-prettier-ignore-comment.js";
import {
  isArrayType,
  isBinaryCastExpression,
  isConditionalType,
  isIntersectionType,
  isOptionalTupleMember,
  isTupleType,
  isTypeAlias,
  isTypeParameterInstantiation,
  isUnionType,
} from "../../utilities/node-types.js";
import { stripComments } from "../../utilities/strip-comments.js";
import { isSingleLineBlockComment } from "../attach/utilities.js";

const isNonTypePipeOrAmpersandNode = createTypeCheckFunction([
  "BinaryExpression",
  "LogicalExpression",
  "AssignmentExpression",
  "MatchOrPattern",
  "NGPipeExpression",
]);

function unionTypeNeedsParentheses(node, enclosingNode, ancestors) {
  if (!enclosingNode) {
    return false;
  }

  return (
    isUnionType(enclosingNode) ||
    isIntersectionType(enclosingNode) ||
    isArrayType(enclosingNode) ||
    isOptionalTupleMember(enclosingNode) ||
    (isTupleType(enclosingNode) && enclosingNode.elementTypes.length > 1) ||
    enclosingNode.type === "TSRestType" ||
    enclosingNode.type === "TSTypeOperator" ||
    enclosingNode.type === "TypeOperator" ||
    enclosingNode.type === "KeyofTypeAnnotation" ||
    enclosingNode.type === "NullableTypeAnnotation" ||
    ((enclosingNode.type === "TSIndexedAccessType" ||
      enclosingNode.type === "IndexedAccessType" ||
      enclosingNode.type === "OptionalIndexedAccessType") &&
      enclosingNode.objectType === node) ||
    (enclosingNode.type === "TSTypeAnnotation" &&
      Boolean(ancestors[1]?.type.startsWith("TSJSDoc")))
  );
}

function shouldAttachToUnionTypeFirstElement(
  node,
  { comment, enclosingNode, ancestors, text, options },
) {
  if (
    !isUnionType(node) ||
    !isSingleLineBlockComment(comment, text) ||
    isPrettierIgnoreComment(comment)
  ) {
    return false;
  }

  const strippedText = stripComments(options);
  const textBetween = strippedText.slice(locEnd(comment), locStart(node));
  if (/^[ \t]*$/.test(textBetween)) {
    return true;
  }

  if (
    !/^[\s(|&]*$/.test(textBetween) ||
    unionTypeNeedsParentheses(node, enclosingNode, ancestors) ||
    hasNewline(text, locEnd(comment))
  ) {
    return false;
  }

  for (const betweenComment of options[commentsPropertyInOptions]) {
    const start = locStart(betweenComment);
    if (start >= locStart(node)) {
      break;
    }

    if (
      start >= locEnd(comment) &&
      (!isSingleLineBlockComment(betweenComment, text) ||
        isPrettierIgnoreComment(betweenComment) ||
        hasNewline(text, locEnd(betweenComment)))
    ) {
      return false;
    }
  }

  return true;
}

function addLeadingCommentToPossibleUnionType(node, context) {
  return addLeadingComment(
    shouldAttachToUnionTypeFirstElement(node, context) ? node.types[0] : node,
    context.comment,
  );
}

function isPropertySignatureValue(enclosingNode, followingNode) {
  switch (enclosingNode?.type) {
    case "TSPropertySignature":
      return followingNode === enclosingNode.typeAnnotation?.typeAnnotation;
    case "TSMappedType":
      return followingNode === enclosingNode.typeAnnotation;
    case "ObjectTypeProperty":
    case "ObjectTypeIndexer":
    case "ObjectTypeInternalSlot":
      return followingNode === enclosingNode.value;
    case "ObjectTypeMappedTypeProperty":
      return followingNode === enclosingNode.propType;
    default:
      return false;
  }
}

function canHandleEndOfLineSingleElementUnionOrIntersection(
  enclosingNode,
  followingNode,
) {
  return (
    isTypeAlias(enclosingNode) ||
    (enclosingNode.type === "OpaqueType" &&
      (followingNode === enclosingNode.impltype ||
        followingNode === enclosingNode.supertype)) ||
    (enclosingNode.type === "DeclareOpaqueType" &&
      followingNode === enclosingNode.supertype) ||
    isPropertySignatureValue(enclosingNode, followingNode) ||
    isTupleType(enclosingNode) ||
    isTypeParameterInstantiation(enclosingNode) ||
    (isConditionalType(enclosingNode) &&
      followingNode !== enclosingNode.extendsType) ||
    isIntersectionType(enclosingNode) ||
    isBinaryCastExpression(enclosingNode)
  );
}

function isBeforeSingleElementUnionOrIntersection({
  comment,
  followingNode,
  options,
}) {
  const textAfter = stripComments(options).slice(
    locEnd(comment),
    locStart(followingNode),
  );
  return /^[\s(|&]*[|&][\s(|&]*$/.test(textAfter);
}

function handleSingleElementUnionOrIntersectionComments(context) {
  const {
    comment,
    precedingNode,
    enclosingNode,
    followingNode,
    options,
    placement,
  } = context;

  if (
    !precedingNode ||
    !followingNode ||
    !enclosingNode ||
    isNonTypePipeOrAmpersandNode(enclosingNode)
  ) {
    return false;
  }

  const strippedText = stripComments(options);
  const textAfter = strippedText.slice(
    locEnd(comment),
    locStart(followingNode),
  );
  if (!/^[\s(|&]*$/.test(textAfter)) {
    return false;
  }

  let searchStart = locEnd(precedingNode);
  if (isUnionType(enclosingNode) || isIntersectionType(enclosingNode)) {
    const separator = isUnionType(enclosingNode) ? "|" : "&";
    const separatorIndex = strippedText.indexOf(separator, searchStart);
    if (separatorIndex === -1 || locStart(comment) < separatorIndex) {
      return false;
    }
    searchStart = separatorIndex + 1;
  }

  if (placement === "remaining") {
    if (
      /[|&]/.test(textAfter) ||
      /[|&][\s(|&]*$/.test(strippedText.slice(searchStart, locStart(comment)))
    ) {
      return addLeadingCommentToPossibleUnionType(followingNode, context);
    }
  } else if (
    placement === "endOfLine" &&
    canHandleEndOfLineSingleElementUnionOrIntersection(
      enclosingNode,
      followingNode,
    ) &&
    /[|&][\s(|&]*$/.test(strippedText.slice(searchStart, locStart(comment)))
  ) {
    return addLeadingCommentToPossibleUnionType(followingNode, context);
  }

  return false;
}

export {
  addLeadingCommentToPossibleUnionType,
  handleSingleElementUnionOrIntersectionComments,
  isBeforeSingleElementUnionOrIntersection,
  shouldAttachToUnionTypeFirstElement,
};
