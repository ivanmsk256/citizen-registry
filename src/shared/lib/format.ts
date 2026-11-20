/** YYYY-MM-DD → ДД.ММ.ГГГГ; отсутствующее значение показывает ValueOr. */
export function formatDate(value: string) {
  const [year, month, day] = value.split("-");

  return `${day}.${month}.${year}`;
}

export const formatNumber = (value: number) =>
  new Intl.NumberFormat("ru-RU").format(value);

export function yearsOld(birthDate: string, referenceDate: string) {
  const yearDifference =
    Number(referenceDate.slice(0, 4)) - Number(birthDate.slice(0, 4));

  return yearDifference - Number(referenceDate.slice(5) < birthDate.slice(5));
}

/** Форма слова для числа: [одна, несколько, много] — «1 запись», «2 записи», «5 записей». */
export function pluralize(
  value: number,
  [one, few, many]: readonly [string, string, string],
) {
  const remainder = value % 100;
  if (remainder >= 11 && remainder <= 14) return many;
  if (value % 10 === 1) return one;
  if (value % 10 >= 2 && value % 10 <= 4) return few;

  return many;
}

export const yearLabel = (value: number) =>
  pluralize(value, ["год", "года", "лет"]);
