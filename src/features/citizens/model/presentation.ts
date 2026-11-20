import type { Basic } from "./schema";

export function fullName(
  person: Pick<Basic, "lastName" | "firstName" | "middleName">,
) {
  return [person.lastName, person.firstName, person.middleName]
    .filter(Boolean)
    .join(" ");
}

export function initials(person: Pick<Basic, "lastName" | "firstName">) {
  return `${person.lastName[0] ?? ""}${person.firstName[0] ?? ""}`;
}
