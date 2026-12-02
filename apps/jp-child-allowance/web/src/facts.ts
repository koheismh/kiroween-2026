// Every fact in pack.scope.facts has a visible input in the household editor.
// RC-6 compares this list with the pack scope (array item facts are written `list[].field`).
export const FACT_INPUTS: readonly string[] = [
  "recipientIncomeYen",
  "dependents",
  "children[].birthDate",
  "children[].supported",
];
