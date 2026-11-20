import { describe, expect, it } from "vitest";
import {
  parseListQuery,
  serializeListQuery,
  type CitizenListQuery,
} from "./listQuery";

const baseQuery: CitizenListQuery = {
  search: "",
  locality: "",
  region: "",
  citizenship: "",
  order: "asc",
  page: 1,
  pageSize: 25,
};

describe("registry URL conditions", () => {
  it("round-trips filters, sorting and paging for return navigation", () => {
    const query: CitizenListQuery = {
      search: "Иванов",
      locality: "посёлок  Берёзовый",
      region: "RU-MOW",
      citizenship: "RU",
      order: "desc",
      page: 3,
      pageSize: 50,
    };
    expect(parseListQuery(serializeListQuery(query))).toEqual(query);
  });
  it("trims text conditions and omits defaults from the URL", () => {
    const query = parseListQuery(
      new URLSearchParams("q=+Иванов+&locality=++&page=1&size=25"),
    );
    expect(query).toEqual({ ...baseQuery, search: "Иванов" });
    expect(serializeListQuery(query).toString()).toBe(
      new URLSearchParams("q=Иванов").toString(),
    );
  });
  it.each(["ru", "RUS", "643", "ZZ"])(
    "drops invalid country %s instead of converting it",
    (citizenship) => {
      expect(parseListQuery(new URLSearchParams({ citizenship }))).toEqual(
        baseQuery,
      );
    },
  );
  it.each(["-1", "NaN", "1.5", "99999999999999999999"])(
    "normalizes invalid page %s and unknown values",
    (page) => {
      expect(
        parseListQuery(
          new URLSearchParams(`page=${page}&region=unknown&size=999&order=x`),
        ),
      ).toEqual(baseQuery);
    },
  );
});
