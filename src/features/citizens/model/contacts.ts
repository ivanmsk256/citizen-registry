import parsePhoneNumber from "libphonenumber-js";
import { z } from "zod";
import { ApiError, type FieldError } from "../api/errors";
import { isCountryCode } from "./countries";
import { graphemeLength } from "./graphemeLength";
import { isRegionCode } from "./regions";
import type { Contacts } from "./schema";

const nullableString = z.string().nullable();
const contactsPayloadSchema = z.strictObject({
  phone: nullableString,
  email: nullableString,
  residenceCountryCode: nullableString,
  region: z
    .discriminatedUnion("kind", [
      z.strictObject({ kind: z.literal("ru"), code: z.string() }),
      z.strictObject({ kind: z.literal("text"), value: z.string() }),
    ])
    .nullable(),
  locality: nullableString,
  address: nullableString,
});

export const emailFormatError = "Проверьте email: например, name@example.com";

// Синхронный аналог правила email формы Ant: IndexedDB проверяет адрес внутри
// транзакции записи. Ограничение 254 символа проверяется отдельно.
const emailPattern =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]+\.)+[a-zA-Z\u00A0-\uD7FF\uF900-\uFDCF\uFDF0-\uFFEF]{2,}))$/u;

const trimChanged = (value: string | null, previous: string | null) =>
  value === previous ? value : value?.trim() || null;

function regionValue(region: Contacts["region"]) {
  return region?.kind === "ru" ? region.code : (region?.value ?? null);
}

function isSameRegion(
  candidate: Contacts["region"],
  previous: Contacts["region"],
) {
  return (
    candidate?.kind === previous?.kind &&
    regionValue(candidate) === regionValue(previous)
  );
}

export function isContactsDirty(
  candidate: Contacts,
  initial: Contacts,
): boolean {
  return (
    (candidate.phone || null) !== initial.phone ||
    (candidate.email || null) !== initial.email ||
    candidate.residenceCountryCode !== initial.residenceCountryCode ||
    !isSameRegion(candidate.region, initial.region) ||
    (candidate.locality || null) !== initial.locality ||
    (candidate.address || null) !== initial.address
  );
}

export function checkContacts(candidate: Contacts, previous: Contacts) {
  const errors: FieldError[] = [];
  const addError = (key: keyof Contacts, message: string) => {
    errors.push({ path: ["contacts", key], message });
  };

  let phone = trimChanged(candidate.phone, previous.phone);
  if (phone && phone !== previous.phone) {
    const parsed =
      phone.startsWith("+") && parsePhoneNumber(phone, { extract: false });
    if (parsed && !parsed.ext && parsed.isPossible()) phone = parsed.number;
    else
      addError(
        "phone",
        "Укажите телефон в международном формате с + и кодом страны",
      );
  }

  const email = trimChanged(candidate.email, previous.email);
  if (email && email !== previous.email) {
    if (email.length > 254) addError("email", "Не более 254 символов");
    else if (!emailPattern.test(email)) addError("email", emailFormatError);
  }

  const { residenceCountryCode: country } = candidate;
  const countryChanged = country !== previous.residenceCountryCode;
  if (countryChanged && country !== null && !isCountryCode(country)) {
    addError("residenceCountryCode", "Выберите страну из текущего справочника");
  }

  let region = candidate.region;
  if (region?.kind === "text" && !isSameRegion(region, previous.region)) {
    const value = region.value.trim();
    region = value ? { kind: "text", value } : null;
  }
  const regionChanged = !isSameRegion(region, previous.region);
  if (region && (countryChanged || regionChanged) && country !== null) {
    if (region.kind === "ru") {
      if (country !== "RU" || !isRegionCode(region.code)) {
        addError("region", "Выберите регион России из текущего справочника");
      }
    } else if (country === "RU" || !isCountryCode(country)) {
      addError("region", "Укажите регион в формате выбранной страны");
    } else if (graphemeLength(region.value) > 100) {
      addError("region", "Не более 100 символов");
    }
  }

  const locality = trimChanged(candidate.locality, previous.locality);
  const address = trimChanged(candidate.address, previous.address);
  if (
    locality &&
    locality !== previous.locality &&
    graphemeLength(locality) > 100
  ) {
    addError("locality", "Не более 100 символов");
  }
  if (
    address &&
    address !== previous.address &&
    graphemeLength(address) > 300
  ) {
    addError("address", "Не более 300 символов");
  }
  if (country === null && (region || locality || address)) {
    addError("residenceCountryCode", "Укажите страну проживания для адреса");
  }

  const data: Contacts = {
    phone,
    email,
    residenceCountryCode: country,
    region,
    locality,
    address,
  };

  return { data, errors };
}

export function validateContactsPayload(
  input: unknown,
  previous: Contacts,
): Contacts {
  const parsed = contactsPayloadSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError(
      "INVALID_REQUEST",
      "Некорректная структура контактов. Данные не записаны.",
      [],
      400,
    );
  }

  const { data, errors } = checkContacts(parsed.data, previous);
  if (errors.length) {
    throw new ApiError(
      "VALIDATION_ERROR",
      "Исправьте отмеченные поля.",
      errors,
      422,
    );
  }

  return data;
}
