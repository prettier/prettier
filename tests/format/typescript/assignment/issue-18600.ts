const fooRef =
  useRef<Record<string, LazyFoo<T, TError> | null | undefined>>(cache);

const fooRefLong =
  useRef<Record<string, LazyFoo<T, TError> | null | undefined | ExtraType>>(
    cache,
  );

const mappedRef =
  useRef<{ [K in keyof T]: LazyFoo<T, TError> | null | undefined }>(cache);

const promiseRef =
  useRef<Promise<LazyFoo<T, TError> | null | undefined | ExtraType>>(cache);

const intersectionRef =
  useRef<Promise<LazyFoo<T, TError> & ExtraFooBar & AnotherType>>(cache);

const readonlyRef =
  useRef<Readonly<{ first: string; second: number; third: boolean }>>(cache);

const partialRef =
  useRef<Partial<Record<string, LazyFoo<T, TError> | null | undefined>>>(cache);

const readonlyMappedRef =
  useRef<Readonly<{ [K in keyof T]: LazyFoo<T, TError> }>>(cache);

const someVeryLongVariableNameHereThatExceedsLineWidth =
  useRef<Array<string>>(cache);

const anotherVeryLongVariableNameHereThatExceedsWidth =
  useRef<FooBarBaz>(cache);
