import { afterEach, expect, it, vi } from "vitest";
import { localCalendarDay, parseCalendarInput } from "./calendarDate";
import { formatDate } from "./format";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it.each([
  ["29.02.2000", "2000-02-29"],
  ["01.01.0001", "0001-01-01"],
  ["31.12.9999", "9999-12-31"],
])("parses %s as %s and formats it back", (text, iso) => {
  expect(parseCalendarInput(text)).toBe(iso);
  expect(formatDate(iso)).toBe(text);
});

it.each([
  "29.02.1900",
  "31.04.2020",
  "00.01.2020",
  "01.13.2020",
  "01.01.0000",
  "1.1.2020",
  "2020-01-01",
  " 01.01.2020",
  "",
])("rejects %j", (text) => {
  expect(parseCalendarInput(text)).toBeNull();
});

// Ловит реальную ошибку: toISOString() вернул бы день UTC, а не локальный.
it("uses the local calendar day, not the UTC day", () => {
  vi.stubEnv("TZ", "America/Los_Angeles");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-19T01:00:00Z"));
  expect(localCalendarDay()).toBe("2026-11-18");
});
