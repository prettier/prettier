// Without object property access
myTestFunction("text", () =>
  render(<div>this is something long so it wraps</div>),
);

// With object property access
myTestFunction("text", () =>
  render(<div>this is something long so it wraps</div>).element,
);

// Optional chaining property access
myTestFunction("text", () =>
  render(<div>this is something long so it wraps</div>)?.element,
);

// Chained and computed property access
myTestFunction("text", () =>
  foo.render(<div>this is something long so it wraps</div>).nested[key].element,
);

// Simple member access without a call should not expand the last argument
myTestFunction(
  "text",
  () => someVeryLongObject.someVeryLongProperty.anotherProperty,
);
