type KeyofOption = keyof.Option;
type UniqueOption = unique.Option<number>;
type ReadonlyOption = readonly.Option;
type OptionKeys = keyof keyof.Option;
type OptionElement = infer.Option extends [infer T] ? T : never;
type ReadonlyOptions = readonly readonly.Option[];
