import "fake-indexeddb/auto";
import { setupServer } from "msw/node";
import { deleteDB, openDB } from "idb";
import { afterAll, beforeAll, expect, it } from "vitest";
import { handlers } from "../../../mocks/handlers";
import { registryStorage } from "../data/storage";
import { createSeed } from "../data/seed";
import { citizenPageSchema, citizenSchema, type Basic } from "../model/schema";

const server = setupServer(...handlers);
const base = "http://localhost";
const citizen = createSeed()[0];

const list = async (query: Record<string, string>) =>
  citizenPageSchema.parse(
    await (
      await fetch(`${base}/api/citizens?${new URLSearchParams(query)}`)
    ).json(),
  );

const put = (data: Basic) =>
  fetch(`${base}/api/citizens/${citizen.id}/sections/basic`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
  });

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(async () => {
  server.close();
  registryStorage.close();
  await deleteDB("citizen-registry");
});

it("filters the list, rejects an invalid section with 422 and stores a valid one in IndexedDB", async () => {
  const before = await list({ q: citizen.basic.lastName, size: "25" });
  expect(before.total).toBe(1000);
  expect(before.items).toContainEqual(
    expect.objectContaining({ id: citizen.id }),
  );
  expect(before.items[0]).not.toHaveProperty("documents");

  const rejected = await put({ ...citizen.basic, lastName: "   " });
  expect(rejected.status).toBe(422);
  expect((await rejected.json()).error).toMatchObject({
    code: "VALIDATION_ERROR",
    fields: [expect.objectContaining({ path: ["basic", "lastName"] })],
  });
  expect(await registryStorage.get(citizen.id)).toEqual(citizen);

  const data = { ...citizen.basic, lastName: "Сквозной пример" };
  const response = await put(data);
  expect(response.status).toBe(200);
  const saved = citizenSchema.parse(await response.json());
  expect(saved).toEqual({ ...citizen, basic: data });

  // Повторное открытие базы: значение читается из IndexedDB, а не из памяти.
  registryStorage.close();
  expect(await registryStorage.get(citizen.id)).toEqual(saved);
  const after = await list({ q: "Сквозной пример" });
  expect(after.filteredTotal).toBe(1);
  expect(after.items[0]).toMatchObject({ id: citizen.id });
});

it("replaces a database with an outdated demo set when it is opened", async () => {
  // Предыдущий тест оставил правку; помечаем базу как набор версии 1.
  registryStorage.close();
  const db = await openDB("citizen-registry", 1);
  const meta = await db.get("meta", "dataset");
  await db.put("meta", { ...meta, seedVersion: 1 });
  db.close();

  expect(await registryStorage.get(citizen.id)).toEqual(citizen);
  registryStorage.close();
  const reopened = await openDB("citizen-registry", 1);
  expect(await reopened.get("meta", "dataset")).toMatchObject({
    seedVersion: 2,
  });
  reopened.close();
});
