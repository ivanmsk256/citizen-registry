import { z } from "zod";
import {
  DATE_ONLY_PATTERN,
  isDateOnly,
} from "../../../shared/lib/calendarDate";

// Структурные проверки не зависят от текущей даты и текущих справочников.
export const dateOnlySchema = z
  .string()
  .regex(DATE_ONLY_PATTERN)
  .refine(isDateOnly, "Несуществующая календарная дата");

const text = z
  .string()
  .refine((value) => value.trim().length > 0, "Пустой текст");

const optionalText = text.nullable();
const countryCodeSchema = z.string().regex(/^[A-Z]{2}$/);
const regionSchema = z
  .union([
    z.strictObject({ kind: z.literal("ru"), code: text }),
    z.strictObject({ kind: z.literal("text"), value: text }),
  ])
  .nullable();

export const basicSchema = z.strictObject({
  lastName: text,
  firstName: text,
  middleName: optionalText,
  birthDate: dateOnlySchema,
  gender: z.enum(["male", "female"]).nullable(),
  citizenshipCountryCode: countryCodeSchema.nullable(),
  birthPlace: optionalText,
});

const contactsSchema = z.strictObject({
  phone: optionalText,
  email: optionalText,
  residenceCountryCode: countryCodeSchema.nullable(),
  region: regionSchema,
  locality: optionalText,
  address: optionalText,
});

export const documentSchema = z.strictObject({
  id: text,
  type: z.enum(["passport", "residencePermit", "birthCertificate", "other"]),
  otherName: optionalText,
  number: text,
  series: optionalText,
  issuedAt: dateOnlySchema.nullable(),
  issuer: optionalText,
  expiresAt: dateOnlySchema.nullable(),
});

export const familySchema = z.strictObject({
  id: text,
  fullName: text,
  relationship: z.enum([
    "mother",
    "father",
    "spouse",
    "son",
    "daughter",
    "brother",
    "sister",
    "grandmother",
    "grandfather",
    "grandson",
    "granddaughter",
    "other",
  ]),
  relationshipDetails: optionalText,
  birthDate: dateOnlySchema.nullable(),
});

export const educationSchema = z.strictObject({
  id: text,
  institution: text,
  level: z
    .enum([
      "primaryGeneral",
      "basicGeneral",
      "secondaryGeneral",
      "secondaryVocational",
      "higher",
      "additional",
      "other",
    ])
    .nullable(),
  status: z.enum(["completed", "studying", "interrupted"]).nullable(),
  specialty: optionalText,
  graduationYear: z.number().int().nullable(),
});

export const employmentSchema = z.strictObject({
  id: text,
  organization: text,
  position: optionalText,
  status: z.enum(["working", "completed"]).nullable(),
  startedAt: dateOnlySchema.nullable(),
  endedAt: dateOnlySchema.nullable(),
});

export const citizenSchema = z.strictObject({
  id: text,
  registeredAt: dateOnlySchema,
  basic: basicSchema,
  contacts: contactsSchema,
  documents: z.array(documentSchema),
  family: z.array(familySchema),
  education: z.array(educationSchema),
  employment: z.array(employmentSchema),
});

export type Citizen = z.infer<typeof citizenSchema>;

/** Разделы карточки, которые сохраняются отдельным PUT. */
export const citizenSections = [
  "basic",
  "contacts",
  "documents",
  "family",
  "education",
  "employment",
] as const;
export type CitizenSection = (typeof citizenSections)[number];
export type Basic = z.infer<typeof basicSchema>;
export type Contacts = z.infer<typeof contactsSchema>;
export type CitizenDocument = z.infer<typeof documentSchema>;
export type FamilyRecord = z.infer<typeof familySchema>;
export type EducationRecord = z.infer<typeof educationSchema>;
export type EmploymentRecord = z.infer<typeof employmentSchema>;

const listItemSchema = basicSchema.omit({ birthPlace: true }).extend({
  id: text,
  registeredAt: dateOnlySchema,
  residenceCountryCode: countryCodeSchema.nullable(),
  region: regionSchema,
  locality: optionalText,
});

export type ListItem = z.infer<typeof listItemSchema>;

export const citizenPageSchema = z.strictObject({
  items: z.array(listItemSchema),
  total: z.number().int().nonnegative(),
  filteredTotal: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.union([z.literal(25), z.literal(50)]),
});

export const statisticsSchema = z.strictObject({
  total: z.number().int().nonnegative(),
  addedLast30Days: z.number().int().nonnegative(),
  regionsCount: z.number().int().nonnegative(),
  byRegion: z.array(
    z.strictObject({
      key: text,
      label: text,
      count: z.number().int().nonnegative(),
    }),
  ),
  byMonth: z.array(
    z.strictObject({
      month: z.string().regex(/^\d{4}-\d{2}$/),
      count: z.number().int().nonnegative(),
    }),
  ),
});

export type Statistics = z.infer<typeof statisticsSchema>;
