import { isRegionCode } from "./regions";
import { isCountryCode } from "./countries";

export interface CitizenListQuery {
  search: string;
  locality: string;
  region: string;
  citizenship: string;
  order: "asc" | "desc";
  page: number;
  pageSize: 25 | 50;
}

export function parseListQuery(params: URLSearchParams): CitizenListQuery {
  const rawPage = Number(params.get("page") || 1);
  const region = params.get("region") ?? "";
  const citizenship = params.get("citizenship") ?? "";

  return {
    search: (params.get("q") ?? "").trim(),
    locality: (params.get("locality") ?? "").trim(),
    region: isRegionCode(region) ? region : "",
    citizenship: isCountryCode(citizenship) ? citizenship : "",
    order: params.get("order") === "desc" ? "desc" : "asc",
    page: Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize: params.get("size") === "50" ? 50 : 25,
  };
}

export function serializeListQuery(query: CitizenListQuery) {
  const params = new URLSearchParams();
  if (query.search) params.set("q", query.search);
  if (query.locality) params.set("locality", query.locality);
  if (query.region) params.set("region", query.region);
  if (query.citizenship) params.set("citizenship", query.citizenship);
  if (query.order === "desc") params.set("order", "desc");
  if (query.page > 1) params.set("page", String(query.page));
  if (query.pageSize !== 25) params.set("size", String(query.pageSize));

  return params;
}
