import { z } from "zod";
import {
  calendarFormatError,
  isDateOnly,
  localCalendarDay,
  parseCalendarInput,
} from "../../../shared/lib/calendarDate";
import { formatDate } from "../../../shared/lib/format";
import {
  fromForm,
  idErrors,
  invalidPayload,
  newRowIdentity,
  rowErrorCollector,
  rowsAreDirty,
  textError,
  transportDate,
  trimToNull,
  UNKNOWN,
  validationFailed,
  withRowKeys,
  type CheckResult,
  type DraftRow,
} from "./collection";
import { employmentSchema, type EmploymentRecord } from "./schema";

type Status = NonNullable<EmploymentRecord["status"]>;

export const employmentStatusLabels: Record<Status, string> = {
  working: "Работает",
  completed: "Завершено",
};

export type EmploymentFormValues = {
  id: string;
  organization: string;
  position: string;
  status: Status | typeof UNKNOWN | undefined;
  /** Исходный текст ДД.ММ.ГГГГ до проверки. */
  startedAt: string;
  /** Исходный текст; для других статусов скрыт, но хранится в черновике. */
  endedAt: string;
};

type EmploymentDraft = DraftRow<EmploymentFormValues>;

/** Дата окончания видна и проверяется только для статуса «Завершено». */
export const endedAtVisible = (values: EmploymentFormValues) =>
  values.status === "completed";

export function employmentToDraft(
  records: readonly EmploymentRecord[],
): EmploymentDraft[] {
  return withRowKeys(records).map(({ key, value }) => ({
    key,
    values: {
      id: value.id,
      organization: value.organization,
      position: value.position ?? "",
      status: value.status ?? UNKNOWN,
      startedAt: value.startedAt ? formatDate(value.startedAt) : "",
      endedAt: value.endedAt ? formatDate(value.endedAt) : "",
    },
  }));
}

export function newEmploymentDraft(): EmploymentDraft {
  const { id, key } = newRowIdentity();

  return {
    key,
    values: {
      id,
      organization: "",
      position: "",
      status: undefined,
      startedAt: "",
      endedAt: "",
    },
  };
}

export const employmentIsDirty = (
  draft: readonly EmploymentDraft[],
  baseline: readonly EmploymentDraft[],
) =>
  rowsAreDirty(draft, baseline, (values) =>
    endedAtVisible(values) ? values : { ...values, endedAt: undefined },
  );

type Candidate = {
  id: string;
  organization: string;
  position: string | null;
  status: Status | null | undefined;
  /** Текст формы или YYYY-MM-DD из PUT; разбирает переданный парсер. */
  startedAt: string | null;
  endedAt: string | null;
};

function employmentErrors(
  rows: readonly Candidate[],
  today: string,
  parseDate: (value: string) => string | null,
) {
  const { errors, add } = rowErrorCollector("employment");
  idErrors(rows, add);

  for (const [index, row] of rows.entries()) {
    const organization = textError(
      row.organization,
      200,
      "Укажите организацию или место работы",
    );
    if (organization) add(index, "organization", organization);
    const position = textError(row.position, 200);
    if (position) add(index, "position", position);
    if (row.status === undefined) add(index, "status", "Выберите статус");

    const startedAt = row.startedAt === null ? null : parseDate(row.startedAt);
    if (row.startedAt !== null && !startedAt)
      add(index, "startedAt", calendarFormatError);
    else if (startedAt && startedAt > today)
      add(index, "startedAt", "Дата начала не может быть позже текущей даты");

    if (row.endedAt === null) continue;
    const endedAt = parseDate(row.endedAt);
    if (row.status !== "completed")
      add(
        index,
        "endedAt",
        "Дата окончания указывается только для статуса «Завершено»",
      );
    else if (!endedAt) add(index, "endedAt", calendarFormatError);
    else if (endedAt > today)
      add(index, "endedAt", "Дата окончания не может быть позже текущей даты");
    else if (startedAt && endedAt < startedAt)
      add(index, "endedAt", "Дата окончания не может быть раньше даты начала");
  }

  return errors;
}

export function checkEmployment(
  draft: readonly EmploymentDraft[],
  today = localCalendarDay(),
): CheckResult<EmploymentRecord> {
  const candidates = draft.map(({ values }): Candidate => ({
    id: values.id,
    organization: values.organization.trim(),
    position: trimToNull(values.position),
    status: fromForm(values.status),
    startedAt: values.startedAt.trim() || null,
    // Скрытая дата окончания остаётся только в черновике и сохраняется как null.
    endedAt: endedAtVisible(values) ? values.endedAt.trim() || null : null,
  }));
  const errors = employmentErrors(candidates, today, parseCalendarInput);
  if (errors.length) return { errors };

  const date = (value: string | null) =>
    value === null ? null : parseCalendarInput(value);

  return {
    data: candidates.map((row) => ({
      ...row,
      status: row.status ?? null,
      startedAt: date(row.startedAt),
      endedAt: date(row.endedAt),
    })),
  };
}

const payloadSchema = z.array(
  employmentSchema.extend({
    id: z.string(),
    organization: z.string(),
    position: z.string().nullable(),
    startedAt: transportDate,
    endedAt: transportDate,
  }),
);

/** Граница PUT: структура → 400, предметные правила → 422, иначе записи после trim. */
export function validateEmploymentPayload(
  input: unknown,
  today = localCalendarDay(),
): EmploymentRecord[] {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) throw invalidPayload("employment", parsed.error.issues);

  const data = parsed.data.map((row) => ({
    ...row,
    organization: row.organization.trim(),
    position: trimToNull(row.position),
  }));
  const errors = employmentErrors(data, today, (value) =>
    isDateOnly(value) ? value : null,
  );
  if (errors.length) throw validationFailed(errors);

  return data;
}
