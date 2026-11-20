export const scenarios = [
  "normal",
  "read-error",
  "write-error-before-commit",
  "field-error",
  "slow-write",
  "refresh-error-after-save",
] as const;

type Scenario = (typeof scenarios)[number];

let current: Scenario = "normal";
let saved = false;

export function setScenario(scenario: Scenario) {
  current = scenario;
  saved = false;
}

export function getScenario() {
  return current;
}

export function markSaved() {
  saved = true;
}

export function shouldFailRead() {
  return (
    current === "read-error" ||
    (current === "refresh-error-after-save" && saved)
  );
}
