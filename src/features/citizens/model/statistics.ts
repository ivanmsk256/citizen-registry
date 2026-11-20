import { isRegionCode, residenceGroup } from "./regions";
import type { Citizen, Statistics } from "./schema";

/**
 * Агрегаты Dashboard по сохранённым карточкам.
 * total, byRegion и regionsCount — текущий срез всех записей;
 * addedLast30Days и byMonth считают включения по registeredAt не позже asOf.
 */
export function calculateStatistics(
  source: readonly Pick<Citizen, "registeredAt" | "contacts">[],
  asOf: string,
): Statistics {
  const end = new Date(`${asOf}T00:00:00.000Z`);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 29);
  const startDate = start.toISOString().slice(0, 10);

  const byMonth = Array.from({ length: 6 }, (_, index) => ({
    month: new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5 + index, 1),
    )
      .toISOString()
      .slice(0, 7),
    count: 0,
  }));

  const groups = new Map<string, Statistics["byRegion"][number]>();
  const regions = new Set<string>();
  let addedLast30Days = 0;

  for (const { registeredAt, contacts } of source) {
    const { key, label } = residenceGroup(contacts);
    const group = groups.get(key) ?? { key, label, count: 0 };
    group.count++;
    groups.set(key, group);

    // Регионом считается только код из справочника; остальные группы — специальные.
    if (isRegionCode(key)) regions.add(key);

    if (registeredAt > asOf) continue;
    if (registeredAt >= startDate) addedLast30Days++;

    const month = byMonth.find(
      (item) => item.month === registeredAt.slice(0, 7),
    );
    if (month) month.count++;
  }

  return {
    total: source.length,
    addedLast30Days,
    regionsCount: regions.size,
    byRegion: [...groups.values()].sort((a, b) => b.count - a.count),
    byMonth,
  };
}
