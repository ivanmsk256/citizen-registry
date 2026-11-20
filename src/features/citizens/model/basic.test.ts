import { describe, expect, it } from "vitest";
import {
  basicFieldErrors,
  basicFromForm,
  basicToForm,
  isBasicDirty,
  validateBasicPayload,
} from "./basic";
import { citizenSchema, type Basic, type Contacts } from "./schema";
import { validateContactsPayload } from "./contacts";
import { validateDocumentsPayload } from "./documents";
import { validateFamilyPayload } from "./family";
import { validateEducationPayload } from "./education";
import { validateEmploymentPayload } from "./employment";
import { createSeed, SNAPSHOT_DATE } from "../data/seed";

const basic: Basic = {
  lastName: "Демо",
  firstName: "Имя",
  middleName: null,
  birthDate: "2000-02-29",
  gender: null,
  citizenshipCountryCode: null,
  birthPlace: null,
};

describe("basic rules", () => {
  it("round-trips nulls through the form and trims only outer whitespace", () => {
    const values = basicToForm(basic);
    expect(values).toMatchObject({ middleName: "", birthDate: "29.02.2000" });
    expect(basicFromForm(values, basic)).toEqual(basic);
    expect(
      basicFromForm({ ...values, lastName: "  O’Демо  2  " }, basic).lastName,
    ).toBe("O’Демо  2");
  });
  it.each(["12.0", "31.02.2020", "29.02.2001", "18.11.2026"])(
    "rejects invalid or future birth date %s",
    (birthDate) => {
      expect(() =>
        basicFromForm(
          { ...basicToForm(basic), birthDate },
          basic,
          "2026-11-17",
        ),
      ).toThrow();
    },
  );
  it("requires names and limits lengths", () => {
    const errors = basicFieldErrors(
      {
        ...basicToForm(basic),
        lastName: "я".repeat(101),
        firstName: "  ",
        birthPlace: "я".repeat(201),
      },
      basic,
    );
    expect(errors.map((item) => item.path[1])).toEqual([
      "lastName",
      "firstName",
      "birthPlace",
    ]);
  });
  it("keeps a stored unknown country but rejects a newly entered one", () => {
    const previous = { ...basic, citizenshipCountryCode: "ZZ" };
    expect(validateBasicPayload(previous, previous)).toEqual(previous);
    expect(() => validateBasicPayload(previous, basic)).toThrow();
  });
  it("rejects malformed payloads with the matching error code", () => {
    expect(() => validateBasicPayload({ ...basic, id: "x" }, basic)).toThrow();
    expect(() =>
      validateBasicPayload({ ...basic, birthDate: "29.02.2000" }, basic),
    ).toThrow(expect.objectContaining({ status: 400 }));
    expect(() =>
      validateBasicPayload({ ...basic, lastName: "   " }, basic),
    ).toThrow(
      expect.objectContaining({ code: "VALIDATION_ERROR", status: 422 }),
    );
  });
  it("compares raw drafts for dirty state", () => {
    const initial = basicToForm(basic);
    expect(isBasicDirty({ ...initial, birthDate: "12.0" }, initial)).toBe(true);
    expect(isBasicDirty({ ...initial }, initial)).toBe(false);
  });
});

describe("demo seed", () => {
  // Пустой предыдущий раздел: проверки контактов применяются ко всем значениям.
  const noContacts: Contacts = {
    phone: null,
    email: null,
    residenceCountryCode: null,
    region: null,
    locality: null,
    address: null,
  };

  it("creates 1 000 deterministic citizens that pass the schema and every section rule", () => {
    const seed = createSeed();
    expect(seed).toHaveLength(1000);
    expect(new Set(seed.map((item) => item.id)).size).toBe(1000);
    expect(createSeed()).toEqual(seed);

    for (const citizen of seed) {
      expect(citizenSchema.parse(citizen)).toEqual(citizen);
      expect(
        validateBasicPayload(
          citizen.basic,
          { ...citizen.basic, citizenshipCountryCode: null },
          SNAPSHOT_DATE,
        ),
      ).toEqual(citizen.basic);
      expect(validateContactsPayload(citizen.contacts, noContacts)).toEqual(
        citizen.contacts,
      );
      expect(
        validateDocumentsPayload(citizen.documents, SNAPSHOT_DATE),
      ).toEqual(citizen.documents);
      expect(validateFamilyPayload(citizen.family, SNAPSHOT_DATE)).toEqual(
        citizen.family,
      );
      expect(
        validateEducationPayload(citizen.education, SNAPSHOT_DATE),
      ).toEqual(citizen.education);
      expect(
        validateEmploymentPayload(citizen.employment, SNAPSHOT_DATE),
      ).toEqual(citizen.employment);
    }
  });
});
