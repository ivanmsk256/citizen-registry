import { z } from "zod";
import { request } from "./client";
import {
  citizenSchema,
  citizenPageSchema,
  statisticsSchema,
  type Citizen,
  type CitizenSection,
} from "../model/schema";

import { serializeListQuery } from "../model/listQuery";
import type { CitizenListQuery } from "../model/listQuery";

export const getCitizen = (id: string, signal?: AbortSignal) =>
  request(`/api/citizens/${encodeURIComponent(id)}`, citizenSchema, { signal });

export const getCitizens = (query: CitizenListQuery, signal?: AbortSignal) =>
  request(`/api/citizens?${serializeListQuery(query)}`, citizenPageSchema, {
    signal,
  });

export const getStatistics = (asOf: string, signal?: AbortSignal) =>
  request(`/api/statistics?asOf=${asOf}`, statisticsSchema, { signal });

export const restoreDemo = () =>
  request("/api/demo/restore", z.strictObject({ restored: z.literal(true) }), {
    method: "POST",
  });

/** PUT заменяет весь раздел карточки и возвращает подтверждённую карточку. */
export const putSection = <S extends CitizenSection>(
  id: string,
  section: S,
  data: Citizen[S],
) =>
  request(
    `/api/citizens/${encodeURIComponent(id)}/sections/${section}`,
    citizenSchema,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    },
  );
