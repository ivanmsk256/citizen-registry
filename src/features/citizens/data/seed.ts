import {
  citizenSchema,
  type Basic,
  type Citizen,
  type CitizenDocument,
  type Contacts,
  type EducationRecord,
  type EmploymentRecord,
  type FamilyRecord,
} from "../model/schema";

// Детерминированный генератор демонстрационного набора: все значения вымышлены,
// каждая карточка сразу создаётся в основной модели. Даты не позже SNAPSHOT_DATE.

export const SNAPSHOT_DATE = "2026-11-14";
export const CITIZEN_COUNT = 1_000;

type Gender = "male" | "female";
type Name = Pick<Basic, "lastName" | "firstName" | "middleName">;

const surnames = [
  "Александров",
  "Андреев",
  "Белов",
  "Борисов",
  "Васильев",
  "Волков",
  "Григорьев",
  "Дмитриев",
  "Егоров",
  "Жуков",
  "Захаров",
  "Иванов",
  "Козлов",
  "Кузнецов",
  "Лебедев",
  "Макаров",
  "Морозов",
  "Никитин",
  "Орлов",
  "Павлов",
  "Петров",
  "Романов",
  "Семёнов",
  "Смирнов",
  "Соколов",
  "Тихонов",
  "Фёдоров",
  "Харитонов",
  "Цветков",
  "Шестаков",
];

// Имя и основа отчества детей: «Сергей» → «Сергеевич» / «Сергеевна».
const maleNames: readonly (readonly [string, string])[] = [
  ["Александр", "Александров"],
  ["Алексей", "Алексеев"],
  ["Андрей", "Андреев"],
  ["Артём", "Артёмов"],
  ["Виктор", "Викторов"],
  ["Даниил", "Даниилов"],
  ["Дмитрий", "Дмитриев"],
  ["Евгений", "Евгеньев"],
  ["Иван", "Иванов"],
  ["Кирилл", "Кириллов"],
  ["Максим", "Максимов"],
  ["Михаил", "Михайлов"],
  ["Николай", "Николаев"],
  ["Олег", "Олегов"],
  ["Павел", "Павлов"],
  ["Роман", "Романов"],
  ["Сергей", "Сергеев"],
];

const femaleNames = [
  "Александра",
  "Алина",
  "Анастасия",
  "Анна",
  "Валерия",
  "Виктория",
  "Дарья",
  "Екатерина",
  "Елена",
  "Ирина",
  "Ксения",
  "Мария",
  "Наталья",
  "Ольга",
  "Полина",
  "София",
];

// Веса регионов в процентах; в Москве населённый пункт всегда «Москва».
const russianResidences = [
  { code: "RU-MOW", weight: 24, localities: ["Москва"] },
  { code: "RU-SPE", weight: 18, localities: ["Санкт-Петербург"] },
  { code: "RU-MOS", weight: 16, localities: ["Химки", "Подольск", "Мытищи"] },
  { code: "RU-TA", weight: 12, localities: ["Казань", "Набережные Челны"] },
  { code: "RU-KDA", weight: 10, localities: ["Краснодар", "Сочи"] },
  { code: "RU-SVE", weight: 8, localities: ["Екатеринбург", "Нижний Тагил"] },
  { code: "RU-NVS", weight: 7, localities: ["Новосибирск", "Бердск"] },
  { code: "RU-NIZ", weight: 5, localities: ["Нижний Новгород", "Арзамас"] },
];

const foreignResidences = [
  { country: "BY", region: "Минская область", locality: "Борисов" },
  { country: "KZ", region: "Карагандинская область", locality: "Караганда" },
  { country: "AM", region: "Ширак", locality: "Гюмри" },
  { country: "DE", region: "Бавария", locality: "Мюнхен" },
];

const streets = [
  "ул. Садовая",
  "ул. Лесная",
  "ул. Школьная",
  "ул. Центральная",
  "ул. Молодёжная",
  "пр. Мира",
];

const universities = [
  "Городской технический университет",
  "Региональный гуманитарный университет",
  "Институт экономики и управления",
];
const colleges = [
  "Колледж информационных технологий",
  "Медицинский колледж № 2",
  "Строительный колледж",
];
const specialties = [
  "Прикладная информатика",
  "Экономика",
  "Информационные системы",
  "Менеджмент",
  "Сестринское дело",
  "Строительство зданий",
];

const organizations = [
  "ООО «Северный ветер»",
  "АО «Городские сети»",
  "ООО «Тёплый дом»",
  "Городская поликлиника № 3",
  "Средняя школа № 12",
  "ООО «Логистика-Демо»",
  "Индивидуальное предпринимательство",
];
const positions = [
  "Инженер",
  "Бухгалтер",
  "Менеджер",
  "Учитель",
  "Медицинская сестра",
  "Водитель",
  "Специалист",
];

// У каждой записи своё зерно: значения не зависят от порядка создания карточек.
function randomFor(seed: number) {
  let value = seed;

  return () => {
    value |= 0;
    value = (value + 0x6d2b79f5) | 0;

    let next = Math.imul(value ^ (value >>> 15), 1 | value);
    next ^= next + Math.imul(next ^ (next >>> 7), 61 | next);

    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY = 86_400_000;
const pad = (value: number, length = 2) => String(value).padStart(length, "0");

/** Сдвиг календарной даты; 29 февраля в невисокосный год становится 1 марта. */
function shift(date: string, years: number, days = 0): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCFullYear(shifted.getUTCFullYear() + years);

  return new Date(shifted.getTime() + days * DAY).toISOString().slice(0, 10);
}

/** Сдвинутая дата, если она не позже снимка, иначе null. */
function until(date: string, years: number, days = 0): string | null {
  const shifted = shift(date, years, days);

  return shifted > SNAPSHOT_DATE ? null : shifted;
}

const notLater = (date: string, years: number, days = 0) =>
  until(date, years, days) ?? SNAPSHOT_DATE;

function ageOf(birthDate: string) {
  const years =
    Number(SNAPSHOT_DATE.slice(0, 4)) - Number(birthDate.slice(0, 4));

  return SNAPSHOT_DATE.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

function createCitizen(index: number): Citizen {
  const random = randomFor(20261119 + index * 97);
  const between = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  const pick = <T>(values: readonly T[]) =>
    values[between(0, values.length - 1)];
  const chance = (probability: number) => random() < probability;
  const digits = (length: number) =>
    Array.from({ length }, () => between(0, 9)).join("");

  const id = `C-${pad(index + 1, 5)}`;
  const gender: Gender = chance(0.51) ? "female" : "male";
  const surname = pick(surnames);
  const [fatherName, fatherStem] = pick(maleNames);
  const [ownName, ownStem] = pick(maleNames);

  /** Член семьи с общей фамилией; отчество — от основы patronymic. */
  const person = (
    personGender: Gender,
    patronymic = pick(maleNames)[1],
    firstName = personGender === "female"
      ? pick(femaleNames)
      : pick(maleNames)[0],
  ): Name => ({
    lastName: personGender === "female" ? `${surname}а` : surname,
    firstName,
    middleName: patronymic + (personGender === "female" ? "на" : "ич"),
  });
  const fullName = ({ lastName, firstName, middleName }: Name) =>
    [lastName, firstName, middleName].filter(Boolean).join(" ");

  const birthYear = between(1950, 2019);
  const birthDate = `${birthYear}-${pad(between(1, 12))}-${pad(between(1, 28))}`;
  const age = ageOf(birthDate);
  const adult = age >= 18;
  const registrationDay = Math.floor(Math.pow(random(), 0.7) * 318);
  const registeredAt = new Date(Date.UTC(2026, 0, 1 + registrationDay))
    .toISOString()
    .slice(0, 10);

  // Проживание: 95 % — Россия, 4 % — другая страна, 1 % — страна не указана.
  const residenceValue = random();
  const unknownResidence = residenceValue >= 0.99;
  const foreign =
    residenceValue >= 0.95 && !unknownResidence
      ? pick(foreignResidences)
      : null;
  const citizenshipValue = random();
  const citizenship =
    foreign && foreign.country !== "DE"
      ? foreign.country
      : citizenshipValue < 0.87
        ? "RU"
        : citizenshipValue < 0.93
          ? "BY"
          : citizenshipValue < 0.97
            ? "KZ"
            : citizenshipValue < 0.99
              ? "AM"
              : null;

  let cumulative = 0;
  const weight = random() * 100;
  const russian =
    russianResidences.find((item) => (cumulative += item.weight) > weight) ??
    russianResidences[0];

  const own = person(
    gender,
    fatherStem,
    gender === "male" ? ownName : undefined,
  );
  const basic: Basic = {
    ...own,
    middleName: index % 17 === 16 ? null : own.middleName,
    birthDate,
    gender: index % 37 === 36 ? null : gender,
    citizenshipCountryCode: citizenship,
    birthPlace: index % 11 === 10 ? null : pick(russian.localities),
  };

  // Код +7 000 не выделен операторам: номера заведомо вымышлены.
  const phone = index % 7 === 6 ? null : `+7000${pad(index + 1, 7)}`;
  const email = index % 5 === 4 ? null : `citizen.${index + 1}@example.test`;
  const contacts: Contacts = unknownResidence
    ? {
        phone,
        email,
        residenceCountryCode: null,
        region: null,
        locality: null,
        address: null,
      }
    : {
        phone,
        email,
        residenceCountryCode: foreign ? foreign.country : "RU",
        region: foreign
          ? { kind: "text", value: foreign.region }
          : { kind: "ru", code: russian.code },
        locality: foreign ? foreign.locality : pick(russian.localities),
        address:
          index % 9 === 8
            ? null
            : `${pick(streets)}, д. ${between(1, 120)}, кв. ${between(1, 240)}`,
      };

  // Документы: основной по возрасту и гражданству, дополнительные — у части.
  const documents: CitizenDocument[] = [];
  const addDocument = (
    document: Pick<
      CitizenDocument,
      "type" | "number" | "issuedAt" | "expiresAt"
    > &
      Partial<CitizenDocument>,
  ) =>
    documents.push({
      otherName: null,
      series: null,
      issuer: null,
      ...document,
      id: `${id}-D${documents.length + 1}`,
    });
  const addBirthCertificate = () =>
    addDocument({
      type: "birthCertificate",
      series: `${pick(["I", "II", "III", "IV"])}-${pick(["АК", "МЮ", "ОБ", "РС"])}`,
      number: digits(6),
      issuedAt: notLater(birthDate, 0, between(3, 30)),
      issuer: `Демонстрационный отдел ЗАГС № ${between(1, 40)}`,
      expiresAt: null,
    });

  if (index % 41 !== 40) {
    if (age < 14) addBirthCertificate();
    else if (citizenship === "RU")
      addDocument({
        type: "passport",
        series: `${digits(2)} ${digits(2)}`,
        number: digits(6),
        issuedAt: notLater(
          birthDate,
          age >= 45 ? 45 : age >= 20 ? 20 : 14,
          between(5, 60),
        ),
        issuer: chance(0.8)
          ? `Демонстрационный отдел выдачи документов № ${between(1, 60)}`
          : null,
        expiresAt: null,
      });
    else {
      const issuedAt = notLater(birthDate, between(14, age));
      addDocument({
        type: "residencePermit",
        number: digits(9),
        issuedAt,
        issuer: "Демонстрационный отдел по вопросам миграции",
        expiresAt: shift(issuedAt, 5),
      });
    }

    if (age >= 14 && citizenship === "RU" && index % 3 === 1)
      addBirthCertificate();

    if (adult && index % 5 === 2) {
      const otherName = pick([
        "Водительское удостоверение",
        "Заграничный паспорт",
        ...(gender === "male" ? ["Военный билет"] : []),
      ]);
      const issuedAt = notLater(birthDate, between(18, age));
      addDocument({
        type: "other",
        otherName,
        number: digits(10),
        issuedAt,
        expiresAt: otherName === "Военный билет" ? null : shift(issuedAt, 10),
      });
    }
  }

  // Семья: отношение задаётся относительно гражданина, код — по полу родственника.
  const family: FamilyRecord[] = [];
  const addRelative = (
    relationship: FamilyRecord["relationship"],
    name: Name,
    date: string | null,
    relationshipDetails: string | null = null,
  ) =>
    family.push({
      id: `${id}-F${family.length + 1}`,
      fullName: fullName(name),
      relationship,
      relationshipDetails,
      birthDate: chance(0.1) ? null : date,
    });
  const anyGender = (): Gender => (chance(0.5) ? "female" : "male");

  if (index % 4 !== 3) {
    if (age < 60 && chance(0.7))
      addRelative(
        "mother",
        person("female"),
        until(birthDate, -between(20, 35)),
      );
    if (age < 60 && chance(0.6))
      addRelative(
        "father",
        person("male", undefined, fatherName),
        until(birthDate, -between(23, 38)),
      );
    if (age >= 22 && chance(0.55))
      addRelative(
        "spouse",
        person(gender === "male" ? "female" : "male"),
        until(birthDate, between(-6, 3)),
      );
    if (age >= 25 && chance(0.6))
      for (let count = between(1, 2); count > 0; count--) {
        const childDate = until(birthDate, between(22, 36), between(0, 300));
        const childGender = anyGender();
        if (childDate)
          addRelative(
            childGender === "female" ? "daughter" : "son",
            person(childGender, gender === "male" ? ownStem : undefined),
            childDate,
          );
      }
    if (chance(0.3)) {
      const siblingGender = anyGender();
      addRelative(
        siblingGender === "female" ? "sister" : "brother",
        person(siblingGender, fatherStem),
        until(birthDate, between(-8, 8), between(30, 300)),
      );
    }
    if (!adult && chance(0.5)) {
      const grandparentGender = anyGender();
      addRelative(
        grandparentGender === "female" ? "grandmother" : "grandfather",
        person(grandparentGender),
        until(birthDate, -between(45, 60)),
      );
    }
    if (age >= 60 && chance(0.5)) {
      const grandchildGender = anyGender();
      addRelative(
        grandchildGender === "female" ? "granddaughter" : "grandson",
        person(grandchildGender),
        until(birthDate, between(45, 58)),
      );
    }
    // У части карточек и у всех без других родственников — «Другое» с уточнением.
    if (index % 7 === 3 || family.length === 0) {
      const [details, relativeGender] = pick([
        ["Тётя", "female"],
        ["Дядя", "male"],
        ["Опекун", "male"],
        ["Двоюродная сестра", "female"],
      ] as const);
      addRelative("other", person(relativeGender), null, details);
    }
  }

  // Образование: год окончания указывается только у завершённого обучения.
  const education: EducationRecord[] = [];
  const addEducation = (record: Omit<EducationRecord, "id">) =>
    education.push({ ...record, id: `${id}-E${education.length + 1}` });
  const school = `Средняя общеобразовательная школа № ${between(1, 99)}`;

  if (index % 6 !== 5 && !adult)
    addEducation({
      institution: school,
      level:
        age < 11
          ? "primaryGeneral"
          : age < 15
            ? "basicGeneral"
            : "secondaryGeneral",
      status: "studying",
      specialty: null,
      graduationYear: null,
    });

  if (index % 6 !== 5 && adult) {
    if (chance(0.5))
      addEducation({
        institution: school,
        level: "secondaryGeneral",
        status: "completed",
        specialty: null,
        graduationYear: chance(0.8) ? birthYear + 18 : null,
      });

    const kind = random();
    if (kind < 0.85) {
      const higher = kind < 0.55;
      const endYear = birthYear + (higher ? 22 : 20);
      const statusValue = random();
      const status: EducationRecord["status"] =
        endYear > 2026
          ? "studying"
          : statusValue < 0.8
            ? "completed"
            : statusValue < 0.9
              ? "interrupted"
              : null;
      addEducation({
        institution: pick(higher ? universities : colleges),
        level: higher ? "higher" : "secondaryVocational",
        status,
        specialty: chance(0.9) ? pick(specialties) : null,
        graduationYear: status === "completed" && chance(0.9) ? endYear : null,
      });
    }
    if (age >= 25 && index % 9 === 0)
      addEducation({
        institution: "Центр дополнительного образования",
        level: "additional",
        status: "completed",
        specialty: "Управление проектами",
        graduationYear: between(birthYear + 23, 2026),
      });
    if (index % 10 === 7)
      addEducation({
        institution: "Автошкола «Перекрёсток»",
        level: "other",
        status: "completed",
        specialty: "Водитель категории B",
        graduationYear: between(birthYear + 18, 2026),
      });
    if (index % 13 === 0)
      addEducation({
        institution: "Курсы иностранных языков",
        level: null,
        status: null,
        specialty: null,
        graduationYear: null,
      });
  }

  // Трудовая деятельность: только у взрослых и не у каждого; места работы по порядку.
  const employment: EmploymentRecord[] = [];
  const addJob = (record: Omit<EmploymentRecord, "id">) =>
    employment.push({ ...record, id: `${id}-W${employment.length + 1}` });

  if (adult && index % 3 !== 0) {
    let startedAt = until(birthDate, between(18, 23), between(0, 200));
    for (let jobs = between(1, 3); startedAt; jobs--) {
      const endedAt = until(startedAt, between(1, 8), between(0, 200));
      const last = jobs === 1 || !endedAt;
      const working = last && age < 65 && chance(0.75);
      addJob({
        organization: pick(organizations),
        position: chance(0.85) ? pick(positions) : null,
        status: working ? "working" : "completed",
        startedAt,
        endedAt: working ? null : (endedAt ?? SNAPSHOT_DATE),
      });
      if (last || !endedAt) break;
      startedAt = until(endedAt, 0, between(10, 200));
    }
    if (index % 11 === 5)
      addJob({
        organization: "Подработка",
        position: null,
        status: null,
        startedAt: null,
        endedAt: null,
      });
  }

  return citizenSchema.parse({
    id,
    registeredAt,
    basic,
    contacts,
    documents,
    family,
    education,
    employment,
  });
}

/** Новый набор при каждом вызове: изменения одной копии не влияют на другие. */
export function createSeed(): Citizen[] {
  return Array.from({ length: CITIZEN_COUNT }, (_, index) =>
    createCitizen(index),
  );
}
