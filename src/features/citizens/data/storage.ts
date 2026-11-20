import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
  type IDBPTransaction,
} from "idb";
import { z } from "zod";
import { citizenSchema, type Citizen } from "../model/schema";
import { validateBasicPayload } from "../model/basic";
import { validateContactsPayload } from "../model/contacts";
import { validateDocumentsPayload } from "../model/documents";
import { validateEducationPayload } from "../model/education";
import { validateFamilyPayload } from "../model/family";
import { validateEmploymentPayload } from "../model/employment";
import { ApiError } from "../api/errors";
import { CITIZEN_COUNT, createSeed } from "./seed";

// Версия демонстрационного набора. База с более старым набором при открытии
// заменяется текущим (локальные правки в ней теряются): её коды регионов
// приложение больше не распознаёт.
const SEED_VERSION = 2;

const metaSchema = z.strictObject({
  key: z.literal("dataset"),
  schemaVersion: z.literal(1),
  seedVersion: z.number().int().positive(),
  count: z.literal(CITIZEN_COUNT),
  initialized: z.literal(true),
});

interface RegistryDB extends DBSchema {
  citizens: { key: string; value: Citizen };
  meta: { key: string; value: z.infer<typeof metaSchema> };
}

const corrupt = () =>
  new ApiError(
    "STORAGE_CORRUPT",
    "Демонстрационные данные повреждены. Можно восстановить исходный набор с потерей локальных правок.",
  );

const unsupportedStructure = () =>
  new ApiError(
    "STORAGE_STRUCTURE_UNSUPPORTED",
    "Структура локальной базы не поддерживается. Нужна совместимая версия приложения или миграция. Восстановление не выполняется; данные не изменены.",
  );

async function assertSupportedStructure(db: IDBPDatabase<RegistryDB>) {
  if (
    db.objectStoreNames.length !== 2 ||
    !db.objectStoreNames.contains("citizens") ||
    !db.objectStoreNames.contains("meta")
  )
    throw unsupportedStructure();

  const tx = db.transaction(["citizens", "meta"], "readonly");
  const citizens = tx.objectStore("citizens");
  const meta = tx.objectStore("meta");
  const supported =
    citizens.keyPath === "id" &&
    !citizens.autoIncrement &&
    meta.keyPath === "key" &&
    !meta.autoIncrement;
  await tx.done;

  if (!supported) throw unsupportedStructure();
}

function storageError(error: unknown, write = false): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof Error && error.name === "VersionError")
    return new ApiError(
      "STORAGE_VERSION_UNSUPPORTED",
      "Данные созданы более новой версией приложения. Откройте совместимую версию; сброс не выполняется.",
    );
  if (
    error instanceof Error &&
    ["SecurityError", "InvalidStateError", "UnknownError"].includes(error.name)
  )
    return new ApiError(
      "STORAGE_UNAVAILABLE",
      "Локальное хранилище недоступно. Проверьте настройки браузера и повторите попытку.",
      [],
      503,
    );
  if (error instanceof Error && error.name === "QuotaExceededError")
    return new ApiError(
      "STORAGE_WRITE_FAILED",
      "Недостаточно места для сохранения. Освободите место и повторите попытку.",
    );

  // Неизвестная причина в сообщение пользователю не попадает; сохраняется для диагностики.
  console.error(error);

  return new ApiError(
    write ? "STORAGE_WRITE_FAILED" : "STORAGE_READ_FAILED",
    write
      ? "Не удалось сохранить изменения. Черновик оставлен; повторите попытку."
      : "Не удалось прочитать сохранённые данные. Повторите загрузку.",
  );
}

/** Корректная meta с набором старше текущего. */
function isOutdated(meta: unknown): boolean {
  const result = metaSchema.safeParse(meta);

  return result.success && result.data.seedVersion < SEED_VERSION;
}

function parseCitizen(value: unknown): Citizen {
  const result = citizenSchema.safeParse(value);
  if (!result.success) {
    // Отличает порчу базы от расхождения со схемой: какие поля не прошли проверку.
    console.error("Запись не соответствует схеме", result.error.issues);

    throw corrupt();
  }

  return result.data;
}

class RegistryStorage {
  private connection: IDBPDatabase<RegistryDB> | undefined;
  private ready: Promise<IDBPDatabase<RegistryDB>> | undefined;

  constructor(private name = "citizen-registry") {}

  private database() {
    if (!this.ready) {
      this.ready = this.open().catch((error: unknown) => {
        this.ready = undefined;

        throw storageError(error);
      });
    }

    return this.ready;
  }

  private async open(): Promise<IDBPDatabase<RegistryDB>> {
    if (typeof indexedDB === "undefined")
      throw new ApiError(
        "STORAGE_UNAVAILABLE",
        "Этот браузер не предоставляет локальное хранилище IndexedDB. Откройте приложение в поддерживаемом браузере.",
        [],
        503,
      );

    const db = await new Promise<IDBPDatabase<RegistryDB>>(
      (resolve, reject) => {
        let blocked = false;
        void openDB<RegistryDB>(this.name, 1, {
          upgrade(database, oldVersion) {
            if (oldVersion === 0) {
              database.createObjectStore("citizens", { keyPath: "id" });
              database.createObjectStore("meta", { keyPath: "key" });
            }
          },
          blocked() {
            blocked = true;
            reject(
              new ApiError(
                "STORAGE_UNAVAILABLE",
                "Закройте другие вкладки приложения и повторите загрузку.",
                [],
                503,
              ),
            );
          },
          blocking: () => this.close(),
          terminated: () => {
            this.connection = undefined;
            this.ready = undefined;
          },
        }).then((database) => {
          if (blocked) database.close();
          else resolve(database);
        }, reject);
      },
    );

    this.connection = db;

    try {
      await assertSupportedStructure(db);

      const info = await db.get("meta", "dataset");
      if (!info || isOutdated(info)) {
        // Данные создаются вне транзакции: внутри неё ожидаются только запросы IDB.
        const seed = createSeed();
        const tx = db.transaction(["citizens", "meta"], "readwrite");

        try {
          const current = await tx.objectStore("meta").get("dataset");
          if (!current) {
            if (await tx.objectStore("citizens").count()) throw corrupt();

            await writeSeed(tx, seed);
          } else if (isOutdated(current)) {
            await tx.objectStore("citizens").clear();
            await tx.objectStore("meta").clear();
            await writeSeed(tx, seed);
          }

          await tx.done;
        } catch (error) {
          await abortTransaction(tx);

          throw error;
        }
      }

      const tx = db.transaction(["citizens", "meta"], "readonly");
      const [meta, records] = await Promise.all([
        tx.objectStore("meta").get("dataset"),
        tx.objectStore("citizens").getAll(),
      ]);

      await tx.done;

      if (
        typeof meta === "object" &&
        meta !== null &&
        "schemaVersion" in meta &&
        meta.schemaVersion !== 1
      )
        throw new ApiError(
          "STORAGE_VERSION_UNSUPPORTED",
          "Формат данных несовместим с приложением. Нужна совместимая версия или миграция.",
        );

      const result = metaSchema.safeParse(meta);
      if (!result.success || records.length !== result.data.count)
        throw corrupt();

      records.forEach(parseCitizen);

      return db;
    } catch (error) {
      db.close();
      this.connection = undefined;

      throw error;
    }
  }

  close() {
    this.connection?.close();
    this.connection = undefined;
    this.ready = undefined;
  }

  async get(id: string): Promise<Citizen> {
    try {
      const value = await (await this.database()).get("citizens", id);
      if (!value)
        throw new ApiError("CITIZEN_NOT_FOUND", "Гражданин не найден", [], 404);

      return parseCitizen(value);
    } catch (error) {
      throw storageError(error);
    }
  }

  async all(): Promise<Citizen[]> {
    try {
      const db = await this.database();
      const records = await db.getAll("citizens");
      if (records.length !== CITIZEN_COUNT) throw corrupt();

      return records.map(parseCitizen);
    } catch (error) {
      throw storageError(error);
    }
  }

  async saveBasic(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      basic: validateBasicPayload(input, current.basic),
    }));
  }

  async saveContacts(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      contacts: validateContactsPayload(input, current.contacts),
    }));
  }

  async saveDocuments(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      documents: validateDocumentsPayload(input),
    }));
  }

  async saveEducation(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      education: validateEducationPayload(input),
    }));
  }

  async saveFamily(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      family: validateFamilyPayload(input),
    }));
  }

  async saveEmployment(id: string, input: unknown): Promise<Citizen> {
    return this.updateCitizen(id, (current) => ({
      ...current,
      employment: validateEmploymentPayload(input),
    }));
  }

  private async updateCitizen(
    id: string,
    update: (current: Citizen) => Citizen,
  ): Promise<Citizen> {
    try {
      const db = await this.database();
      const tx = db.transaction("citizens", "readwrite");

      try {
        const value = await tx.store.get(id);
        if (!value)
          throw new ApiError(
            "CITIZEN_NOT_FOUND",
            "Гражданин не найден",
            [],
            404,
          );

        const saved = update(parseCitizen(value));
        await tx.store.put(saved);
        // Успешный запрос сам по себе не подтверждает commit.
        await tx.done;

        return saved;
      } catch (error) {
        await abortTransaction(tx);

        throw error;
      }
    } catch (error) {
      throw storageError(error, true);
    }
  }

  async restoreDemo(): Promise<void> {
    // Восстановимы только данные в поддерживаемой структуре v1. Версию базы не понижать.
    try {
      await this.database();
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== "STORAGE_CORRUPT")
        throw error;
    }

    const db = await openDB<RegistryDB>(this.name, 1);

    try {
      await assertSupportedStructure(db);

      const seed = createSeed();
      const tx = db.transaction(["citizens", "meta"], "readwrite");

      try {
        await tx.objectStore("citizens").clear();
        await tx.objectStore("meta").clear();
        await writeSeed(tx, seed);
        await tx.done;
      } catch (error) {
        await abortTransaction(tx);

        throw storageError(error, true);
      }
    } finally {
      db.close();
      this.close();
    }
  }
}

/** Записывает набор и meta в пустые хранилища внутри переданной транзакции. */
async function writeSeed(
  tx: IDBPTransaction<RegistryDB, ["citizens", "meta"], "readwrite">,
  seed: readonly Citizen[],
) {
  for (const citizen of seed) await tx.objectStore("citizens").add(citizen);

  await tx.objectStore("meta").put({
    key: "dataset",
    schemaVersion: 1,
    seedVersion: SEED_VERSION,
    count: CITIZEN_COUNT,
    initialized: true,
  });
}

async function abortTransaction(tx: {
  abort: () => void;
  done: Promise<unknown>;
}) {
  try {
    tx.abort();
  } catch {
    /* Транзакция могла уже прерваться или завершиться; исходная ошибка сохраняется. */
  }

  await tx.done.catch(() => undefined);
}

export const registryStorage = new RegistryStorage();
