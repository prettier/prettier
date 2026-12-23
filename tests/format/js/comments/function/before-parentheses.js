function declarationBeforeParens // c
() {
  return 1;
}

function declarationOwnLine
// c
() {
  return 1;
}

const f = function expressionBeforeParens // c
() {
  return 1;
};

(function anonymousBeforeParens // c
() {
  return 1;
})();

async function asyncBeforeParens // c
() {
  return 1;
}

function* generatorBeforeParens // c
() {
  yield 1;
}

function afterParenComment( // c
  arg
) {
  return arg;
}

const object = {
  methodBeforeParens // c
  () {
    return 1;
  },
  afterParenMethod( // c
    arg
  ) {
    return arg;
  },
  ["computedMethod"] // c
  () {
    return 1;
  },
};

class A {
  methodBeforeParens // c
  () {
    return 1;
  }

  afterParenMethod( // c
    arg
  ) {
    return arg;
  }
}
