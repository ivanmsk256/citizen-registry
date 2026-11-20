import { z } from "zod";
import { DATE_ONLY_PATTERN } from "../../../shared/lib/calendarDate";
import { ApiError, type FieldError } from "../api/errors";
import { graphemeLength } from "./graphemeLength";

// Общая техника разделов-коллекций. Предметные правила — в documents.ts,
// education.ts, family.ts и employment.ts.

export type CollectionSection =
  "documents" | "family" | "education" | "employment";

/** Явный вариант «Не указан» в Select формы; в записи хранится как null. */
export const UNKNOWN = "unknown";
export const unknownLabel = "Не указан";

/** Значение Select формы → хранимое: «Не указан» → null, не выбрано → undefined (ошибка проверки). */
export const fromForm = <T extends string>(
  value: T | typeof UNKNOWN | undefined,
): T | null | undefined => (value === UNKNOWN ? null : value);

/** Дата в теле PUT: YYYY-MM-DD или null; существование даты проверяет модель раздела. */
export const transportDate = z.string().regex(DATE_ONLY_PATTERN).nullable();

/** Варианты Select из словаря подписей, где ключи — хранимые коды. */
export function labelOptions<T extends string>(
  labels: Record<T, string>,
): { value: T; label: string }[] {
  // Object.keys теряет тип ключей; словарь объявлен как Record<T, string>.
  return (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

export type DraftRow<Values> = { key: string; values: Values };

export type CheckResult<Data> =
  | { errors: FieldError[]; data?: undefined }
  | { data: Data[]; errors?: undefined };

/** Стабильные ключи React; различать приходится только повторяющиеся старые ID. */
export function withRowKeys<T extends { id: string }>(
  rows: readonly T[],
): { key: string; value: T }[] {
  const occurrences = new Map<string, number>();

  return rows.map((value) => {
    const occurrence = occurrences.get(value.id) ?? 0;
    occurrences.set(value.id, occurrence + 1);

    return { key: JSON.stringify([value.id, occurrence]), value };
  });
}

export function newRowIdentity(): { id: string; key: string } {
  const id = crypto.randomUUID();

  return { id, key: JSON.stringify([id, 0]) };
}

/** Сравнивает только видимые поля: скрытый ввод хранится в черновике, но не делает его изменённым. */
export function rowsAreDirty<Values extends object>(
  draft: readonly DraftRow<Values>[],
  baseline: readonly DraftRow<Values>[],
  effective: (values: Values) => Partial<Values>,
): boolean {
  return (
    draft.length !== baseline.length ||
    draft.some(({ values }, index) => {
      const next = effective(values);
      const previous = effective(baseline[index].values);

      // Object.keys возвращает string[]; ключи берутся из тех же объектов Values.
      return (Object.keys({ ...next, ...previous }) as (keyof Values)[]).some(
        (field) => next[field] !== previous[field],
      );
    })
  );
}

export function rowErrorCollector(section: CollectionSection) {
  const errors: FieldError[] = [];

  return {
    errors,
    add: (index: number, field: string, message: string) => {
      errors.push({ path: [section, index, field], message });
    },
  };
}

export function idErrors(
  rows: readonly { id: string }[],
  add: (index: number, field: string, message: string) => void,
): void {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { id } of rows) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }

  for (const [index, { id }] of rows.entries()) {
    if (!id.trim()) add(index, "id", "У записи отсутствует идентификатор");
    else if (duplicates.has(id))
      add(index, "id", "Идентификатор записи повторяется");
  }
}

/** Значение проверяется после trim; длина считается в графемах. */
export function textError(
  value: string | null,
  max: number,
  requiredMessage?: string,
): string | undefined {
  const text = value ?? "";
  if (requiredMessage && !text.trim()) return requiredMessage;
  if (graphemeLength(text) > max) return `Не более ${max} символов`;
}

export const trimToNull = (value: string | null): string | null =>
  value?.trim() || null;

/** Ошибки структуры тела PUT → 400 INVALID_REQUEST с путями строк и полей. */
export function invalidPayload(
  section: CollectionSection,
  issues: readonly z.core.$ZodIssue[],
): ApiError {
  const fields: FieldError[] = issues.flatMap((issue) => {
    const [index, field] = issue.path;
    if (typeof index !== "number") return [];
    if (issue.code === "unrecognized_keys")
      return issue.keys.map((key) => ({
        path: [section, index, key],
        message: "Неизвестное поле записи",
      }));

    return [
      {
        path:
          typeof field === "string"
            ? [section, index, field]
            : [section, index],
        message: "Некорректная структура поля или записи",
      },
    ];
  });

  return new ApiError(
    "INVALID_REQUEST",
    "Некорректная структура раздела. Данные не записаны.",
    fields,
    400,
  );
}

export function validationFailed(errors: FieldError[]): ApiError {
  return new ApiError(
    "VALIDATION_ERROR",
    "Исправьте отмеченные поля.",
    errors,
    422,
  );
}
