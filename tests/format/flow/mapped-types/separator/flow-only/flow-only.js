type MultiLineComma<T> = {
  [K in keyof T]: T[K],
};
