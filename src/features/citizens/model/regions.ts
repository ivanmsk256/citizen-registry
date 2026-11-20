import type { Contacts } from "./schema";
import { isCountryCode } from "./countries";

// Справочник неполный: восемь регионов России, коды ISO 3166-2.
export const russianRegions = [
  { value: "RU-MOW", label: "Москва" },
  { value: "RU-SPE", label: "Санкт-Петербург" },
  { value: "RU-MOS", label: "Московская область" },
  { value: "RU-TA", label: "Республика Татарстан" },
  { value: "RU-KDA", label: "Краснодарский край" },
  { value: "RU-SVE", label: "Свердловская область" },
  { value: "RU-NVS", label: "Новосибирская область" },
  { value: "RU-NIZ", label: "Нижегородская область" },
];

const findRegion = (code: string) =>
  russianRegions.find(({ value }) => value === code);

export const isRegionCode = (code: string) => findRegion(code) !== undefined;

export function regionLabel(region: Contacts["region"]): string {
  if (!region) return "Не указан";
  if (region.kind === "text") return region.value;

  return (
    findRegion(region.code)?.label ??
    `Код ${region.code} отсутствует в справочнике регионов`
  );
}

export function residenceGroup({ residenceCountryCode, region }: Contacts) {
  if (residenceCountryCode === null) {
    return { key: "countryUnknown", label: "Страна не указана" };
  }
  if (residenceCountryCode === "RU") {
    if (region?.kind !== "ru") {
      return { key: "ruUnknown", label: "Регион не указан" };
    }

    return { key: region.code, label: regionLabel(region) };
  }
  if (isCountryCode(residenceCountryCode)) {
    return { key: "abroad", label: "За пределами России" };
  }

  return {
    key: "countryUnknownCode",
    label: "Страна отсутствует в справочнике",
  };
}
