import { z } from "zod";
import {
  calendarFormatError,
  isDateOnly,
  localCalendarDay,
  parseCalendarInput,
} from "../../../shared/lib/calendarDate";
import { formatDate } from "../../../shared/lib/format";
import {
  idErrors,
  invalidPayload,
  newRowIdentity,
  rowErrorCollector,
  rowsAreDirty,
  textError,
  transportDate,
  trimToNull,
  validationFailed,
  withRowKeys,
  type CheckResult,
  type DraftRow,
} from "./collection";
import { documentSchema, type CitizenDocument } from "./schema";

type DocumentType = CitizenDocument["type"];

export const documentTypeLabels: Record<DocumentType, string> = {
  passport: "Паспорт",
  residencePermit: "Вид на жительство",
  birthCertificate: "Свидетельство о рождении",
  other: "Другой документ",
};

export type DocumentFormValues = {
  id: string;
  type: DocumentType | undefined;
  number: string;
  series: string;
  /** Для типа, отличного от other, скрыто и хранится только в черновике. */
  otherName: string;
  issuer: string;
  /** Исходный текст ДД.ММ.ГГГГ до проверки. */
  issuedAt: string;
  expiresAt: string;
};

type DocumentDraft = DraftRow<DocumentFormValues>;

export const otherNameVisible = (values: DocumentFormValues) =>
  values.type === "other";

export function documentsToDraft(
  documents: readonly CitizenDocument[],
): DocumentDraft[] {
  return withRowKeys(documents).map(({ key, value }) => ({
    key,
    values: {
      id: value.id,
      type: value.type,
      number: value.number,
      series: value.series ?? "",
      otherName: value.otherName ?? "",
      issuer: value.issuer ?? "",
      issuedAt: value.issuedAt ? formatDate(value.issuedAt) : "",
      expiresAt: value.expiresAt ? formatDate(value.expiresAt) : "",
    },
  }));
}

export function newDocumentDraft(): DocumentDraft {
  const { id, key } = newRowIdentity();

  return {
    key,
    values: {
      id,
      type: undefined,
      number: "",
      series: "",
      otherName: "",
      issuer: "",
      issuedAt: "",
      expiresAt: "",
    },
  };
}

export const documentsAreDirty = (
  draft: readonly DocumentDraft[],
  baseline: readonly DocumentDraft[],
) =>
  rowsAreDirty(draft, baseline, (values) =>
    otherNameVisible(values) ? values : { ...values, otherName: undefined },
  );

type Candidate = {
  id: string;
  type: DocumentType | undefined;
  number: string;
  series: string | null;
  otherName: string | null;
  issuer: string | null;
  /** Текст формы или YYYY-MM-DD из PUT; разбирает переданный парсер. */
  issuedAt: string | null;
  expiresAt: string | null;
};

function documentErrors(
  rows: readonly Candidate[],
  today: string,
  parseDate: (value: string) => string | null,
) {
  const { errors, add } = rowErrorCollector("documents");
  idErrors(rows, add);

  for (const [index, row] of rows.entries()) {
    const check = (
      field: "number" | "series" | "otherName" | "issuer",
      max: number,
      required?: string,
    ) => {
      const message = textError(row[field], max, required);
      if (message) add(index, field, message);
    };

    if (row.type === undefined) add(index, "type", "Выберите тип документа");
    check("number", 50, "Укажите номер документа");
    check("series", 30);
    if (row.type === "other")
      check("otherName", 100, "Укажите название документа");
    else if (row.otherName !== null)
      add(
        index,
        "otherName",
        "Название указывается только для типа «Другой документ»",
      );
    check("issuer", 300);

    const issuedAt = row.issuedAt === null ? null : parseDate(row.issuedAt);
    const expiresAt = row.expiresAt === null ? null : parseDate(row.expiresAt);
    if (row.issuedAt !== null && !issuedAt)
      add(index, "issuedAt", calendarFormatError);
    else if (issuedAt && issuedAt > today)
      add(index, "issuedAt", "Дата выдачи не может быть позже текущей даты");

    if (row.expiresAt !== null && !expiresAt)
      add(index, "expiresAt", calendarFormatError);
    else if (issuedAt && expiresAt && expiresAt < issuedAt)
      add(
        index,
        "expiresAt",
        "Срок действия не может закончиться раньше выдачи",
      );
  }

  return errors;
}

export function checkDocuments(
  draft: readonly DocumentDraft[],
  today = localCalendarDay(),
): CheckResult<CitizenDocument> {
  const candidates = draft.map(({ values }): Candidate => ({
    id: values.id,
    type: values.type,
    number: values.number.trim(),
    series: trimToNull(values.series),
    otherName: otherNameVisible(values) ? trimToNull(values.otherName) : null,
    issuer: trimToNull(values.issuer),
    issuedAt: values.issuedAt.trim() || null,
    expiresAt: values.expiresAt.trim() || null,
  }));
  const errors = documentErrors(candidates, today, parseCalendarInput);
  if (errors.length) return { errors };

  const date = (value: string | null) =>
    value === null ? null : parseCalendarInput(value);

  return {
    data: candidates.flatMap(({ type, issuedAt, expiresAt, ...row }) =>
      type
        ? [
            {
              ...row,
              type,
              issuedAt: date(issuedAt),
              expiresAt: date(expiresAt),
            },
          ]
        : [],
    ),
  };
}

const payloadSchema = z.array(
  documentSchema.extend({
    id: z.string(),
    number: z.string(),
    series: z.string().nullable(),
    otherName: z.string().nullable(),
    issuer: z.string().nullable(),
    issuedAt: transportDate,
    expiresAt: transportDate,
  }),
);

/** Граница PUT: структура → 400, предметные правила → 422, иначе записи после trim. */
export function validateDocumentsPayload(
  input: unknown,
  today = localCalendarDay(),
): CitizenDocument[] {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) throw invalidPayload("documents", parsed.error.issues);

  const data = parsed.data.map((row) => ({
    ...row,
    number: row.number.trim(),
    series: trimToNull(row.series),
    otherName: trimToNull(row.otherName),
    issuer: trimToNull(row.issuer),
  }));
  const errors = documentErrors(data, today, (value) =>
    isDateOnly(value) ? value : null,
  );
  if (errors.length) throw validationFailed(errors);

  return data;
}
