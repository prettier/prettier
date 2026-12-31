type Result = ( // Variants
  | Success
  | Failure
) & Metadata;

type Optional = (
  // Possibly missing
  Value | null
) /* outside */
  & Metadata;
