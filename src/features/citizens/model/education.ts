import { z } from "zod";
import { localCalendarDay } from "../../../shared/lib/calendarDate";
import {
  fromForm,
  idErrors,
  invalidPayload,
  newRowIdentity,
  rowErrorCollector,
  rowsAreDirty,
  textError,
  trimToNull,
  UNKNOWN,
  validationFailed,
  withRowKeys,
  type CheckResult,
  type DraftRow,
} from "./collection";
import { educationSchema, type EducationRecord } from "./schema";

type Level = NonNullable<EducationRecord["level"]>;
type Status = NonNullable<EducationRecord["status"]>;

export const educationLevelLabels: Record<Level, string> = {
  primaryGeneral: "Начальное общее",
  basicGeneral: "Основное общее",
  secondaryGeneral: "Среднее общее",
  secondaryVocational: "Среднее профессиональное",
  higher: "Высшее",
  additional: "Дополнительное образование",
  other: "Другое",
};

export const educationStatusLabels: Record<Status, string> = {
  completed: "Завершено",
  studying: "Обучается",
  interrupted: "Прервано",
};

export type EducationFormValues = {
  id: string;
  institution: string;
  level: Level | typeof UNKNOWN | undefined;
  status: Status | typeof UNKNOWN | undefined;
  specialty: string;
  /** Исходный текст до проверки; скрытый год хранится в черновике. */
  graduationYear: string;
};

type EducationDraft = DraftRow<EducationFormValues>;

/** Год окончания виден и проверяется только для статуса «Завершено». */
export const graduationYearVisible = (values: EducationFormValues) =>
  values.status === "completed";

export function educationToDraft(
  records: readonly EducationRecord[],
): EducationDraft[] {
  return withRowKeys(records).map(({ key, value }) => ({
    key,
    values: {
      id: value.id,
      institution: value.institution,
      level: value.level ?? UNKNOWN,
      status: value.status ?? UNKNOWN,
      specialty: value.specialty ?? "",
      graduationYear:
        value.graduationYear === null ? "" : String(value.graduationYear),
    },
  }));
}

export function newEducationDraft(): EducationDraft {
  const { id, key } = newRowIdentity();

  return {
    key,
    values: {
      id,
      institution: "",
      level: undefined,
      status: undefined,
      specialty: "",
      graduationYear: "",
    },
  };
}

export const educationIsDirty = (
  draft: readonly EducationDraft[],
  baseline: readonly EducationDraft[],
) =>
  rowsAreDirty(draft, baseline, (values) =>
    graduationYearVisible(values)
      ? values
      : { ...values, graduationYear: undefined },
  );

const INVALID_YEAR = "invalid";

type Candidate = {
  id: string;
  institution: string;
  level: Level | null | undefined;
  status: Status | null | undefined;
  specialty: string | null;
  graduationYear: number | null | typeof INVALID_YEAR;
};

function educationErrors(rows: readonly Candidate[], currentYear: number) {
  const { errors, add } = rowErrorCollector("education");
  idErrors(rows, add);

  for (const [index, row] of rows.entries()) {
    const institution = textError(
      row.institution,
      200,
      "Укажите учебное заведение",
    );
    if (institution) add(index, "institution", institution);
    if (row.level === undefined)
      add(index, "level", "Выберите уровень образования");
    if (row.status === undefined)
      add(index, "status", "Выберите статус обучения");
    const specialty = textError(row.specialty, 200);
    if (specialty) add(index, "specialty", specialty);

    const year = row.graduationYear;
    if (year === null) continue;
    if (year === INVALID_YEAR || year < 1000 || year > 9999)
      add(index, "graduationYear", "Введите год из четырёх цифр");
    else if (row.status !== "completed")
      add(
        index,
        "graduationYear",
        "Год окончания указывается только для статуса «Завершено»",
      );
    else if (year > currentYear)
      add(
        index,
        "graduationYear",
        "Год окончания не может быть позже текущего года",
      );
  }

  return errors;
}

const yearOf = (today: string) => Number(today.slice(0, 4));

export function checkEducation(
  draft: readonly EducationDraft[],
  today = localCalendarDay(),
): CheckResult<EducationRecord> {
  const candidates = draft.map(({ values }): Candidate => {
    const year = values.graduationYear.trim();

    return {
      id: values.id,
      institution: values.institution.trim(),
      level: fromForm(values.level),
      status: fromForm(values.status),
      specialty: trimToNull(values.specialty),
      // Скрытый год остаётся только в черновике и сохраняется как null.
      graduationYear:
        !graduationYearVisible(values) || !year
          ? null
          : /^\d{4}$/.test(year)
            ? Number(year)
            : INVALID_YEAR,
    };
  });
  const errors = educationErrors(candidates, yearOf(today));
  if (errors.length) return { errors };

  return {
    data: candidates.map((row) => ({
      ...row,
      level: row.level ?? null,
      status: row.status ?? null,
      // После проверок INVALID_YEAR сюда не попадает; условие только сужает тип без приведения.
      graduationYear:
        row.graduationYear === INVALID_YEAR ? null : row.graduationYear,
    })),
  };
}

const payloadSchema = z.array(
  educationSchema.extend({
    id: z.string(),
    institution: z.string(),
    specialty: z.string().nullable(),
  }),
);

/** Граница PUT: структура → 400, предметные правила → 422, иначе записи после trim. */
export function validateEducationPayload(
  input: unknown,
  today = localCalendarDay(),
): EducationRecord[] {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) throw invalidPayload("education", parsed.error.issues);

  const data = parsed.data.map((row) => ({
    ...row,
    institution: row.institution.trim(),
    specialty: trimToNull(row.specialty),
  }));
  const errors = educationErrors(data, yearOf(today));
  if (errors.length) throw validationFailed(errors);

  return data;
}
