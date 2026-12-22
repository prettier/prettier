// top-level elements (excluding <template>, <style> and <script>) in Vue.js SFC are considered custom block
// See https://vue-loader.vuejs.org/spec.html for detail
const vueRootElementsSet = new Set(["template", "style", "script"]);
function isVueCustomBlock(node, options) {
  return isVueSfcBlock(node, options) && !vueRootElementsSet.has(node.fullName);
}

function isVueNonHtmlBlock(node, options) {
  return (
    isVueSfcBlock(node, options) &&
    (isVueCustomBlock(node, options) ||
      (node.attrMap.lang && node.attrMap.lang !== "html"))
  );
}

function isVueSfcBlock(node, options) {
  return (
    options.parser === "vue" &&
    node.kind === "element" &&
    node.parent.kind === "root" &&
    node.fullName.toLowerCase() !== "html"
  );
}

function isVueScriptTag(node, options) {
  return isVueSfcBlock(node, options) && node.name === "script";
}

export { isVueCustomBlock, isVueNonHtmlBlock, isVueScriptTag, isVueSfcBlock };
