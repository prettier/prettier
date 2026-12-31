// the next line exceeds --print-width
export type LengthyTypeName<LENGTHY_TYPE_PARAMETER extends LengthyTypeConstraint> = {
  // selecting a range inside the body should wrap the declaration like full-file formatting
  value: <<<PRETTIER_RANGE_START>>>LENGTHY_TYPE_PARAMETER<<<PRETTIER_RANGE_END>>>;
};
