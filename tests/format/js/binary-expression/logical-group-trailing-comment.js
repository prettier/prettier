const x = true &&
  (
    true || true
    // Keep inside the group.
  );

const y = (
  b || c
  // Keep inside the group.
);

const z = a && (
  b || c
  // Keep inside the group.

  // Keep this one inside too.
);
