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
import { familySchema, type FamilyRecord } from "./schema";

type Relationship = FamilyRecord["relationship"];

// Отношение задаётся относительно открытой карточки («Мать» — мать гражданина).
export const relationshipLabels: Record<Relationship, string> = {
  mother: "Мать",
  father: "Отец",
  spouse: "Супруг / супруга",
  son: "Сын",
  daughter: "Дочь",
  brother: "Брат",
  sister: "Сестра",
  grandmother: "Бабушка",
  grandfather: "Дедушка",
  grandson: "Внук",
  granddaughter: "Внучка",
  other: "Другое",
};

export const relationshipText = ({
  relationship,
  relationshipDetails,
}: FamilyRecord): string =>
  relationship === "other" && relationshipDetails
    ? `${relationshipLabels.other}: ${relationshipDetails}`
    : relationshipLabels[relationship];

export type FamilyFormValues = {
  id: string;
  fullName: string;
  relationship: Relationship | undefined;
  /** Для обычного отношения скрыто, но хранится в черновике. */
  relationshipDetails: string;
  /** Исходный текст ДД.ММ.ГГГГ до проверки. */
  birthDate: string;
};

type FamilyDraft = DraftRow<FamilyFormValues>;

export const detailsVisible = (values: FamilyFormValues) =>
  values.relationship === "other";

export function familyToDraft(records: readonly FamilyRecord[]): FamilyDraft[] {
  return withRowKeys(records).map(({ key, value }) => ({
    key,
    values: {
      id: value.id,
      fullName: value.fullName,
      relationship: value.relationship,
      relationshipDetails: value.relationshipDetails ?? "",
      birthDate: value.birthDate ? formatDate(value.birthDate) : "",
    },
  }));
}

export function newFamilyDraft(): FamilyDraft {
  const { id, key } = newRowIdentity();

  return {
    key,
    values: {
      id,
      fullName: "",
      relationship: undefined,
      relationshipDetails: "",
      birthDate: "",
    },
  };
}

export const familyIsDirty = (
  draft: readonly FamilyDraft[],
  baseline: readonly FamilyDraft[],
) =>
  rowsAreDirty(draft, baseline, (values) =>
    detailsVisible(values)
      ? values
      : { ...values, relationshipDetails: undefined },
  );

type Candidate = {
  id: string;
  fullName: string;
  relationship: Relationship | undefined;
  relationshipDetails: string | null;
  /** Текст формы или YYYY-MM-DD из PUT; разбирает переданный парсер. */
  birthDate: string | null;
};

function familyErrors(
  rows: readonly Candidate[],
  today: string,
  parseDate: (value: string) => string | null,
) {
  const { errors, add } = rowErrorCollector("family");
  idErrors(rows, add);

  for (const [index, row] of rows.entries()) {
    const fullName = textError(row.fullName, 300, "Укажите ФИО");
    if (fullName) add(index, "fullName", fullName);
    if (row.relationship === undefined)
      add(index, "relationship", "Выберите отношение к гражданину");

    if (row.relationship === "other") {
      const details = textError(
        row.relationshipDetails,
        100,
        "Уточните отношение",
      );
      if (details) add(index, "relationshipDetails", details);
    } else if (row.relationshipDetails !== null)
      add(
        index,
        "relationshipDetails",
        "Уточнение указывается только для варианта «Другое»",
      );

    if (row.birthDate === null) continue;
    const birthDate = parseDate(row.birthDate);
    if (!birthDate) add(index, "birthDate", calendarFormatError);
    else if (birthDate > today)
      add(index, "birthDate", "Дата рождения не может быть позже текущей даты");
  }

  return errors;
}

export function checkFamily(
  draft: readonly FamilyDraft[],
  today = localCalendarDay(),
): CheckResult<FamilyRecord> {
  const candidates = draft.map(({ values }) => ({
    id: values.id,
    fullName: values.fullName.trim(),
    relationship: values.relationship,
    // Скрытое уточнение остаётся только в черновике и сохраняется как null.
    relationshipDetails: detailsVisible(values)
      ? trimToNull(values.relationshipDetails)
      : null,
    birthDate: values.birthDate.trim() || null,
  }));
  const errors = familyErrors(candidates, today, parseCalendarInput);
  if (errors.length) return { errors };

  return {
    data: candidates.flatMap(({ relationship, birthDate, ...row }) =>
      relationship
        ? [
            {
              ...row,
              relationship,
              birthDate:
                birthDate === null ? null : parseCalendarInput(birthDate),
            },
          ]
        : [],
    ),
  };
}

const payloadSchema = z.array(
  familySchema.extend({
    id: z.string(),
    fullName: z.string(),
    relationshipDetails: z.string().nullable(),
    birthDate: transportDate,
  }),
);

/** Граница PUT: структура → 400, предметные правила → 422, иначе записи после trim. */
export function validateFamilyPayload(
  input: unknown,
  today = localCalendarDay(),
): FamilyRecord[] {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) throw invalidPayload("family", parsed.error.issues);

  const data = parsed.data.map((row) => ({
    ...row,
    fullName: row.fullName.trim(),
    relationshipDetails: trimToNull(row.relationshipDetails),
  }));
  const errors = familyErrors(data, today, (value) =>
    isDateOnly(value) ? value : null,
  );
  if (errors.length) throw validationFailed(errors);

  return data;
}
