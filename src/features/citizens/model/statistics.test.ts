import { describe, expect, it } from "vitest";
import { calculateStatistics } from "./statistics";
import type { Citizen } from "./schema";
import { createSeed, SNAPSHOT_DATE } from "../data/seed";

const sample = (
  registeredAt: string = SNAPSHOT_DATE,
  contacts: Partial<Citizen["contacts"]> = {},
): Pick<Citizen, "registeredAt" | "contacts"> => ({
  registeredAt,
  contacts: {
    phone: null,
    email: null,
    residenceCountryCode: "RU",
    region: { kind: "ru", code: "RU-MOW" },
    locality: null,
    address: null,
    ...contacts,
  },
});

describe("Dashboard statistics", () => {
  it("counts an inclusive 30-day window and the current month", () => {
    const result = calculateStatistics(
      [sample("2026-10-15"), sample("2026-10-16"), sample()],
      SNAPSHOT_DATE,
    );
    expect(result.total).toBe(3);
    expect(result.addedLast30Days).toBe(2);
    expect(result.byMonth.at(-1)).toEqual({ month: "2026-11", count: 1 });
  });
  it("includes zero months across a year boundary", () => {
    const result = calculateStatistics([sample("2025-11-12")], "2026-02-03");
    expect(result.byMonth).toEqual([
      { month: "2025-09", count: 0 },
      { month: "2025-10", count: 0 },
      { month: "2025-11", count: 1 },
      { month: "2025-12", count: 0 },
      { month: "2026-01", count: 0 },
      { month: "2026-02", count: 0 },
    ]);
  });
  it("counts only specified Russian regions and keeps special groups last", () => {
    const result = calculateStatistics(
      [
        sample(),
        sample(undefined, { region: null }),
        sample(undefined, {
          residenceCountryCode: "DE",
          region: { kind: "text", value: "Бавария" },
        }),
        sample(undefined, { residenceCountryCode: null, region: null }),
      ],
      SNAPSHOT_DATE,
    );
    expect(result.regionsCount).toBe(1);
    expect(result.byRegion).toEqual([
      { key: "RU-MOW", label: "Москва", count: 1 },
      { key: "ruUnknown", label: "Регион не указан", count: 1 },
      { key: "abroad", label: "За пределами России", count: 1 },
      { key: "countryUnknown", label: "Страна не указана", count: 1 },
    ]);
  });
  it("keeps region groups consistent with the total on the demo set", () => {
    const seed = createSeed();
    const stats = calculateStatistics(seed, SNAPSHOT_DATE);
    expect(stats.total).toBe(seed.length);
    expect(stats.byRegion.reduce((sum, item) => sum + item.count, 0)).toBe(
      stats.total,
    );
  });
});
