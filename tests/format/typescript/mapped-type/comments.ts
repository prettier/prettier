type Type<T> = { [K in keyof T]: /** Comment */ B };

type Type<T> = {
  [K in keyof T]: /** Comment */
    B;
};

type Type<T> = { [K in keyof T]: /** Comment */ | B };

type Type<T> = { [K in keyof T] /** Comment */: B | C };

type Type<T> = { [K in keyof T as `get${K}`]: /** Comment */ B };

type Type<T> = { [K in keyof T as `get${K}`]: /** Comment */ | B };

type Type<T> = { [K in keyof T as K extends string ? K : never]: /** Comment */ B };

type Type<T> = {
  [K in keyof T as K extends string ? K : never] /** Comment */: B | C;
};

type Keys<T> = {
  [K in
    // First
    // Second
    keyof T]: T[K]
};

type Renamed<T> = {
  [K in
    /* Keys */
    keyof T as K]: T[K]
};

type BothSides = {
  [K // Key
    in // Constraint
    "a" | "b"]: string
};

type Union<T> = {
  [K in
    /* Keys */
    T | null]: string
};

type InvalidKey = {
  [K in
    // @ts-expect-error boolean is not a property key
    boolean]: K;
};
