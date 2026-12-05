import getAngularParameterExpressionRange from "../utilities/angular-control-flow-parameter.js";

const ignoredProperties = new Set([
  "sourceSpan",
  "startSourceSpan",
  "endSourceSpan",
  "nameSpan",
  "valueSpan",
  "keySpan",
  "tagDefinition",
  "tokens",
  "valueTokens",
  "switchValueSourceSpan",
  "expSourceSpan",
  "valueSourceSpan",
]);

const embeddedAngularControlFlowBlocks = new Set([
  "if",
  "else if",
  "for",
  "switch",
  "case",
]);

function massageAstNode(original, cloned, parent) {
  if (original.kind === "text" || original.kind === "comment") {
    return null;
  }

  // may be formatted by multiparser
  if (original.kind === "yaml") {
    delete cloned.value;
  }

  if (original.kind === "attribute") {
    const { fullName: name, value } = original;

    if (
      // HTML attributes
      name === "style" ||
      name === "class" ||
      (name === "srcset" &&
        (parent.fullName === "img" || parent.fullName === "source")) ||
      (name === "allow" && parent.fullName === "iframe") ||
      name.startsWith("on") ||
      // Vue.js attributes
      name.startsWith("@") ||
      name.startsWith(":") ||
      name.startsWith(".") ||
      name.startsWith("#") ||
      name.startsWith("v-") ||
      (name === "vars" && parent.fullName === "style") ||
      ((name === "setup" || name === "generic") &&
        parent.fullName === "script") ||
      name === "slot-scope" ||
      // Angular attributes
      name.startsWith("(") ||
      name.startsWith("[") ||
      name.startsWith("*") ||
      name.startsWith("bind") ||
      name.startsWith("i18n") ||
      name.startsWith("on-") ||
      name.startsWith("ng-") ||
      value?.includes("{{")
    ) {
      delete cloned.value;
    } else if (value) {
      cloned.value = value.replaceAll(/'|&quot;|&apos;/g, '"');
    }
  }

  if (original.kind === "docType") {
    cloned.value = original.value.toLowerCase().replaceAll(/\s+/g, " ");
  }

  if (
    original.kind === "angularControlFlowBlock" &&
    original.parameters?.children
  ) {
    for (const parameter of cloned.parameters.children) {
      if (embeddedAngularControlFlowBlocks.has(original.name)) {
        delete parameter.expression;
      } else {
        const expression = parameter.expression.trim();
        const range = getAngularParameterExpressionRange(
          original.name,
          expression,
        );
        parameter.expression = range
          ? (
              expression.slice(0, range.start) + expression.slice(range.end)
            ).trim()
          : expression;
      }
    }
  }

  if (original.kind === "angularIcuExpression") {
    cloned.switchValue = original.switchValue.trim();
  }

  if (original.kind === "angularLetDeclarationInitializer") {
    delete cloned.value;
  }

  // We always print void tags as self closing
  if (
    original.kind === "element" &&
    original.isVoid &&
    !original.isSelfClosing
  ) {
    cloned.isSelfClosing = true;
  }
}

massageAstNode.ignoredProperties = ignoredProperties;

export { massageAstNode };
