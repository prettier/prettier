function t(window) {
  delete (/** @type {any} */ window).__pwned;
}

function t2(window) {
  delete /** @type {any} */ (window).__pwned;
}
