// Line terminators are not allowed between `return`/`throw`/`yield` and the
// argument, so the parentheses must be kept.
function returnStatement() {
  return (/*
  */ a).b;

  return (/*
  */ a)();

  return (/*
  */ a)?.b.c();

  return (/*
  */ a)`b`;

  return (/*
  */ a, b).c;

  return (/*
  */ a) = b;

  return (/**
   * JSDoc
   */ a).b;
}

function throwStatement() {
  if (1) throw (/*
  */ a).b;

  throw (/*
  */ a)();
}

function* yieldExpression() {
  yield (/*
  */ a).b;

  yield (/*
  */ a)();
}

// Safe, the comment is not between the keyword and the argument.
function safe() {
  return (/* comment */ a).b;

  return new (/*
  */ a)().b;

  return `${/*
  */ a}`.length;
}
