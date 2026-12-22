import normalizeOptions from "../../src/main/normalize-options.js";

test("creates schemas once per `optionInfos` array", () => {
  let reads = 0;
  const optionInfo = {
    name: "foo",
    // Only read when creating the schema
    get type() {
      reads++;
      return "int";
    },
  };
  const optionInfos = [optionInfo];

  expect(normalizeOptions({ foo: 1 }, optionInfos)).toStrictEqual({ foo: 1 });
  expect(normalizeOptions({ foo: 2 }, optionInfos)).toStrictEqual({ foo: 2 });
  expect(reads).toBe(1);

  normalizeOptions({ foo: 1 }, [optionInfo]);
  expect(reads).toBe(2);
});
