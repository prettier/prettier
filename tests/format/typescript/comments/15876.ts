(
  // @ts-ignore
  (((bosses[boss][clearedDifficulty].price * rebootMult) /
      currentCharacter.bossingRoutine[`${clearedDifficulty} ${boss}`]!.timeTaken) *
      7200) /
  1200000000
).toFixed(2);

(
  // @ts-ignore
  a + b
).toFixed(2);

(
  // @ts-expect-error
  veryLongIdentifierAlpha + veryLongIdentifierBeta + veryLongIdentifierGamma + veryLongIdentifierDelta
).toFixed(2);

(
  /* @ts-ignore */
  a + b
).toFixed(2);

const x1 = (
  // @ts-ignore
  a + b
) as any;

const x2 = (
  // @ts-expect-error
  veryLongIdentifierAlpha + veryLongIdentifierBeta + veryLongIdentifierGamma + veryLongIdentifierDelta
) satisfies any;

const x3 = (
  // @ts-ignore
  veryLongIdentifierAlpha as SomeVeryLongInterfaceOrTypeNameHereForTestingWrapping
).toFixed(2);

const x4 = <any>(
  // @ts-ignore
  a + b
);

const x5 = (
  // @ts-ignore
  a ? b : c
).toFixed(2);

const x6 = (
  // @ts-ignore
  veryLongIdentifierAlpha ? veryLongIdentifierBeta : veryLongIdentifierGammaVeryLongNameHere
).toFixed(2);

(
  // @ts-ignore
  a + b // trailing
).toFixed(2);

// outer
(
  // @ts-ignore
  a + b
).toFixed(2);
