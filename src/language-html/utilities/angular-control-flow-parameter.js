function getAngularParameterExpressionRange(blockName, expression) {
  if (blockName === "defer") {
    return findAngularDeferViewportTrigger(expression);
  }

  if (blockName === "error") {
    // Angular only reads the first line of the condition after `when`.
    const match = /^(when\s+)(?=[^\s=])[^\r\n\u2028\u2029]+$/u.exec(expression);
    if (match) {
      return { start: match[1].length, end: expression.length };
    }
  }
}

function findAngularDeferViewportTrigger(expression) {
  const prefix = /^\s*(?:(?:prefetch|hydrate)\s+)?on\s+/u.exec(expression);
  if (!prefix || !expression.includes("viewport")) {
    return;
  }

  let triggerStart = prefix[0].length;
  let depth = 0;
  // Commas inside trigger arguments or strings do not separate triggers.
  const tokens = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[(),]/gsu;
  tokens.lastIndex = triggerStart;

  for (const { 0: token, index } of expression.matchAll(tokens)) {
    if (token === "(") {
      depth++;
    } else if (token === ")") {
      depth--;
      if (depth === 0) {
        const end = index + 1;
        const trigger = expression.slice(triggerStart, end).trimStart();
        if (/^viewport\s*\(\s*\{/u.test(trigger)) {
          return { start: end - trigger.length, end };
        }
      }
    } else if (token === "," && depth === 0) {
      triggerStart = index + 1;
    }
  }
}

export default getAngularParameterExpressionRange;
