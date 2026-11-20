import { delay, http, HttpResponse, type JsonBodyType } from "msw";
import { z } from "zod";
import { registryStorage } from "../features/citizens/data/storage";
import { ApiError } from "../features/citizens/api/errors";
import {
  citizenSections,
  dateOnlySchema,
  type Citizen,
  type CitizenSection,
} from "../features/citizens/model/schema";
import { isCountryCode } from "../features/citizens/model/countries";
import { isRegionCode } from "../features/citizens/model/regions";
import { calculateStatistics } from "../features/citizens/model/statistics";
import { toListItem } from "../features/citizens/model/listItem";
import { fullName } from "../features/citizens/model/presentation";
import { getScenario, markSaved, shouldFailRead } from "./scenarios";

const normalize = (value: string) =>
  value.trim().toLocaleLowerCase("ru").replaceAll("ё", "е");

const collator = new Intl.Collator("ru", {
  sensitivity: "base",
  numeric: true,
});

const name = (citizen: Citizen) => fullName(citizen.basic);

async function respond(operation: () => Promise<JsonBodyType>) {
  try {
    return HttpResponse.json(await operation());
  } catch (error) {
    const known =
      error instanceof ApiError
        ? error
        : new ApiError(
            "STORAGE_UNAVAILABLE",
            "Не удалось выполнить операцию. Повторите попытку.",
            [],
            503,
          );

    if (!(error instanceof ApiError)) console.error(error);

    return HttpResponse.json(
      {
        error: {
          code: known.code,
          message: known.message,
          ...(known.fields.length ? { fields: known.fields } : {}),
        },
      },
      { status: known.status },
    );
  }
}

function checkRead() {
  if (shouldFailRead())
    throw new ApiError(
      "STORAGE_READ_FAILED",
      "Управляемый сбой чтения. Отключите сценарий ошибки и повторите загрузку.",
    );
}

function listParams(url: URL) {
  const params = url.searchParams;
  const page = Number(params.get("page") ?? 1);
  const size = Number(params.get("size") ?? 25);
  const order = params.get("order") ?? "asc";
  const region = params.get("region") ?? "";
  const citizenship = params.get("citizenship") ?? "";
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    (size !== 25 && size !== 50) ||
    !["asc", "desc"].includes(order) ||
    (region && !isRegionCode(region)) ||
    (citizenship && !isCountryCode(citizenship))
  )
    throw new ApiError(
      "INVALID_REQUEST",
      "Некорректные параметры списка.",
      [],
      400,
    );

  return {
    page,
    size,
    order,
    region,
    citizenship,
    q: normalize(params.get("q") ?? ""),
    locality: normalize(params.get("locality") ?? ""),
  };
}

const saveSection: Record<
  CitizenSection,
  (id: string, data: unknown) => Promise<Citizen>
> = {
  basic: (id, data) => registryStorage.saveBasic(id, data),
  contacts: (id, data) => registryStorage.saveContacts(id, data),
  documents: (id, data) => registryStorage.saveDocuments(id, data),
  education: (id, data) => registryStorage.saveEducation(id, data),
  family: (id, data) => registryStorage.saveFamily(id, data),
  employment: (id, data) => registryStorage.saveEmployment(id, data),
};

const isSection = (value: unknown): value is CitizenSection =>
  citizenSections.some((section) => section === value);

const controlledFieldErrors = {
  basic: { path: ["basic", "lastName"], field: "фамилии" },
  contacts: { path: ["contacts", "phone"], field: "телефона" },
  documents: { path: ["documents", 0, "number"], field: "номера документа" },
  education: {
    path: ["education", 0, "institution"],
    field: "учебного заведения",
  },
  family: { path: ["family", 0, "fullName"], field: "ФИО родственника" },
  employment: {
    path: ["employment", 0, "organization"],
    field: "организации",
  },
};

export const handlers = [
  http.get("*/api/citizens", ({ request }) =>
    respond(async () => {
      checkRead();

      const query = listParams(new URL(request.url));
      const all = await registryStorage.all();
      const selected = all.filter(
        (citizen) =>
          (!query.q || normalize(name(citizen)).includes(query.q)) &&
          (!query.region ||
            (citizen.contacts.residenceCountryCode === "RU" &&
              citizen.contacts.region?.kind === "ru" &&
              citizen.contacts.region.code === query.region)) &&
          (!query.citizenship ||
            citizen.basic.citizenshipCountryCode === query.citizenship) &&
          (!query.locality ||
            normalize(citizen.contacts.locality ?? "").includes(
              query.locality,
            )),
      );

      selected.sort(
        (a, b) =>
          (query.order === "asc" ? 1 : -1) *
            collator.compare(name(a), name(b)) || collator.compare(a.id, b.id),
      );

      const page = Math.min(
        query.page,
        Math.max(1, Math.ceil(selected.length / query.size)),
      );

      return {
        items: selected
          .slice((page - 1) * query.size, page * query.size)
          .map(toListItem),
        total: all.length,
        filteredTotal: selected.length,
        page,
        pageSize: query.size,
      };
    }),
  ),
  http.get("*/api/citizens/:id", ({ params }) =>
    respond(async () => {
      checkRead();

      return registryStorage.get(String(params.id));
    }),
  ),
  http.put("*/api/citizens/:id/sections/:section", ({ request, params }) =>
    respond(async () => {
      const { section } = params;
      if (!isSection(section))
        throw new ApiError(
          "INVALID_REQUEST",
          "Неизвестный раздел карточки.",
          [],
          400,
        );

      let input: unknown;

      try {
        input = await request.json();
      } catch {
        throw new ApiError("INVALID_REQUEST", "Некорректный JSON.", [], 400);
      }

      const parsed = z.strictObject({ data: z.unknown() }).safeParse(input);
      if (!parsed.success || parsed.data.data === undefined)
        throw new ApiError(
          "INVALID_REQUEST",
          "Ожидается полное значение раздела data.",
          [],
          400,
        );

      const scenario = getScenario();
      if (scenario === "slow-write") await delay(2000);
      if (scenario === "write-error-before-commit")
        throw new ApiError(
          "STORAGE_WRITE_FAILED",
          "Управляемый сбой до записи. Черновик сохранён в форме; отключите сценарий и повторите попытку.",
        );
      if (scenario === "field-error") {
        const { path, field } = controlledFieldErrors[section];
        throw new ApiError(
          "VALIDATION_ERROR",
          "Исправьте отмеченное поле.",
          [
            {
              path,
              message: `Управляемая ошибка ${field}. Отключите сценарий и повторите попытку.`,
            },
          ],
          422,
        );
      }

      const id = String(params.id);
      const { data } = parsed.data;
      const citizen = await saveSection[section](id, data);

      markSaved();

      return citizen;
    }),
  ),
  http.get("*/api/statistics", ({ request }) =>
    respond(async () => {
      checkRead();

      const asOf = new URL(request.url).searchParams.get("asOf");
      if (asOf === null || !dateOnlySchema.safeParse(asOf).success)
        throw new ApiError(
          "INVALID_REQUEST",
          "Укажите календарную дату asOf.",
          [],
          400,
        );

      return calculateStatistics(await registryStorage.all(), asOf);
    }),
  ),
  // Техническое восстановление, отдельное от операций с гражданами. UI требует явного подтверждения.
  http.post("*/api/demo/restore", () =>
    respond(async () => {
      await registryStorage.restoreDemo();

      return { restored: true };
    }),
  ),
];
