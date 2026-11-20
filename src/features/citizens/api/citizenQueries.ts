import {
  queryOptions,
  useMutation,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { getCitizen, getCitizens, getStatistics, putSection } from "./citizens";
import type { CitizenListQuery } from "../model/listQuery";
import type { Citizen, CitizenSection } from "../model/schema";

export const detailKey = (id: string) => ["citizens", "detail", id] as const;

export const citizenOptions = (id: string) =>
  queryOptions({
    queryKey: detailKey(id),
    queryFn: ({ signal }) => getCitizen(id, signal),
  });

export const citizenListOptions = (query: CitizenListQuery) =>
  queryOptions({
    queryKey: ["citizens", "list", query],
    queryFn: ({ signal }) => getCitizens(query, signal),
  });

export const statisticsOptions = (asOf: string) =>
  queryOptions({
    queryKey: ["statistics", asOf],
    queryFn: ({ signal }) => getStatistics(asOf, signal),
  });

async function acceptSavedCitizen(
  client: QueryClient,
  citizen: Citizen,
): Promise<void> {
  await client.cancelQueries({ queryKey: detailKey(citizen.id), exact: true });
  client.setQueryData(detailKey(citizen.id), citizen);
}

export async function refreshDependentQueries(
  client: QueryClient,
): Promise<boolean> {
  const results = await Promise.allSettled([
    client.invalidateQueries(
      { queryKey: ["citizens", "list"] },
      { throwOnError: true },
    ),
    client.invalidateQueries(
      { queryKey: ["statistics"] },
      { throwOnError: true },
    ),
  ]);

  return results.every((result) => result.status === "fulfilled");
}

/** Сохранение одного раздела; кэш карточки обновляется подтверждённым ответом. */
export function useSaveSection<S extends CitizenSection>(
  id: string,
  section: S,
) {
  const client = useQueryClient();

  return useMutation({
    mutationFn: (data: Citizen[S]) => putSection(id, section, data),
    onSuccess: (citizen) => acceptSavedCitizen(client, citizen),
  });
}
