import { z } from "zod";
import {
  calendarFormatError,
  DATE_ONLY_PATTERN,
  localCalendarDay,
  parseCalendarInput,
} from "../../../shared/lib/calendarDate";
import { basicSchema, type Basic } from "./schema";
import { isCountryCode } from "./countries";
import { graphemeLength } from "./graphemeLength";
import { ApiError, type FieldError } from "../api/errors";

export const genderLabels: Record<NonNullable<Basic["gender"]>, string> = {
  male: "Мужской",
  female: "Женский",
};

export interface BasicFormValues {
  lastName: string;
  firstName: string;
  middleName: string;
  birthDate: string;
  gender: "male" | "female" | "unknown";
  citizenshipCountryCode: string | undefined;
  birthPlace: string;
}

/** Сохранённые сведения → значения формы: null — пустая строка, дата — ДД.ММ.ГГГГ. */
export function basicToForm(basic: Basic): BasicFormValues {
  return {
    ...basic,
    middleName: basic.middleName ?? "",
    birthPlace: basic.birthPlace ?? "",
    birthDate: basic.birthDate.split("-").reverse().join("."),
    gender: basic.gender ?? "unknown",
    citizenshipCountryCode: basic.citizenshipCountryCode ?? undefined,
  };
}
const optional = (value: string) => value.trim() || null;

function birthDateError(text: string, today: string): string | undefined {
  if (!text.trim()) return "Укажите дату рождения";

  const date = parseCalendarInput(text);
  if (!date) return calendarFormatError;
  if (date > today) return "Дата рождения не может быть позже текущей даты";
}

export function basicFieldErrors(
  values: BasicFormValues,
  previous: Basic,
  today = localCalendarDay(),
): FieldError[] {
  const errors: FieldError[] = [];

  for (const [key, label, required, max] of [
    ["lastName", "фамилию", true, 100],
    ["firstName", "имя", true, 100],
    ["middleName", "отчество", false, 100],
    ["birthPlace", "место рождения", false, 200],
  ] as const) {
    if (required && !values[key].trim())
      errors.push({ path: ["basic", key], message: `Укажите ${label}` });
    else if (graphemeLength(values[key]) > max)
      errors.push({
        path: ["basic", key],
        message: `Не более ${max} символов`,
      });
  }

  const dateError = birthDateError(values.birthDate, today);
  if (dateError)
    errors.push({ path: ["basic", "birthDate"], message: dateError });

  const country = values.citizenshipCountryCode;
  if (
    country &&
    country !== previous.citizenshipCountryCode &&
    !isCountryCode(country)
  )
    errors.push({
      path: ["basic", "citizenshipCountryCode"],
      message: "Выберите страну из текущего справочника",
    });

  return errors;
}

export function basicFromForm(
  values: BasicFormValues,
  previous: Basic,
  today?: string,
): Basic {
  const fields = basicFieldErrors(values, previous, today);
  if (fields.length)
    throw new ApiError(
      "VALIDATION_ERROR",
      "Исправьте отмеченные поля.",
      fields,
      422,
    );

  const date = parseCalendarInput(values.birthDate);
  if (!date) throw new Error("Дата рождения не прошла проверку");

  return {
    lastName: values.lastName.trim(),
    firstName: values.firstName.trim(),
    middleName: optional(values.middleName),
    birthPlace: optional(values.birthPlace),
    birthDate: date,
    gender: values.gender === "unknown" ? null : values.gender,
    citizenshipCountryCode: values.citizenshipCountryCode || null,
  };
}

// Структура запроса допускает незавершённый текст: ошибки полей сообщает предметная проверка.
// Схемы хранения и ответа остаются строгими к нормализованным непустым значениям.
const basicPayloadSchema = basicSchema.extend({
  lastName: z.string(),
  firstName: z.string(),
  middleName: z.string().nullable(),
  birthPlace: z.string().nullable(),
  birthDate: z.string().regex(DATE_ONLY_PATTERN),
});

// Операция проверяет данные сама, по тем же предметным правилам, что и форма.
export function validateBasicPayload(
  input: unknown,
  previous: Basic,
  today?: string,
): Basic {
  const parsed = basicPayloadSchema.safeParse(input);
  if (!parsed.success)
    throw new ApiError(
      "INVALID_REQUEST",
      "Некорректная структура основных сведений. Данные не записаны.",
      [],
      400,
    );

  return basicFromForm(basicToForm(parsed.data), previous, today);
}

export function isBasicDirty(
  values: BasicFormValues,
  initial: BasicFormValues,
): boolean {
  // Выравнивается только пустота элементов; неверные даты и пробелы остаются заметными изменениями.
  return (Object.keys(initial) as (keyof BasicFormValues)[]).some(
    (key) => (values[key] ?? "") !== (initial[key] ?? ""),
  );
}
