function isEmbeddedAngularBlockParameter(name, expression) {
  return (
    (name === "defer" && expression.includes("viewport")) ||
    (name === "error" && /^when\s/u.test(expression.trimStart()))
  );
}

export default isEmbeddedAngularBlockParameter;
