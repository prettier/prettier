const obj = value
obj.longNameSoThatTheNextLineCannotBeWrappedIntoThisOne &&
obj.someOtherProperty
  ? doSomething()
  : doSomethingElse()

const short = value
obj.short ? doSomething() : doSomethingElse()

function foo() {
  bar()
  obj.longNameSoThatTheNextLineCannotBeWrappedIntoThisOne && obj.someOtherProperty
    ? doSomething()
    : doSomethingElse()
}

// Already protected by the array literal
foo()
;[1].includes(x) && obj.longNameSoThatTheNextLineCannotBeWrappedIntoThisOne && obj.someOtherProperty
  ? doSomething()
  : doSomethingElse()

// Not at the start of the statement
const result = obj.longNameSoThatTheNextLineCannotBeWrappedIntoThisOne && obj.someOtherProperty
  ? doSomething()
  : doSomethingElse()
