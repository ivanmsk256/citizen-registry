import countries from "i18n-iso-countries";
import ru from "i18n-iso-countries/langs/ru.json";

countries.registerLocale(ru);

export const countryOptions = Object.entries(
  countries.getNames("ru", { select: "official" }),
)
  .map(([value, label]) => ({ value, label }))
  .sort((a, b) => a.label.localeCompare(b.label, "ru"));

// Только текущий выбор и запросы; сохранённые исторические коды проверяет структурная схема.
export const isCountryCode = (code: string) =>
  /^[A-Z]{2}$/.test(code) && countries.isValid(code);

export const countryLabel = (code: string | null) =>
  code === null
    ? "Не указано"
    : (countries.getName(code, "ru") ??
      `Код ${code} отсутствует в справочнике`);
