import type { FieldError } from "../api/errors";
import type { CollectionSection } from "./collection";

// Путь ошибки коллекции: [раздел, номер строки, поле?].
// Ошибка без поля или с полем "id" относится ко всей строке.

const isRowLevel = ({ path }: FieldError) =>
  path.length === 2 || path[2] === "id";

export function fieldErrorMessage(
  errors: readonly FieldError[],
  section: CollectionSection,
  index: number,
  field: string,
): string | undefined {
  return errors.find(
    ({ path }) => path[0] === section && path[1] === index && path[2] === field,
  )?.message;
}

export function rowErrorMessages(
  errors: readonly FieldError[],
  section: CollectionSection,
  index: number,
): string[] {
  return errors
    .filter(
      (error) =>
        error.path[0] === section &&
        error.path[1] === index &&
        isRowLevel(error),
    )
    .map(({ message }) => message);
}

/** Ввод в поле снимает его ошибку, ошибки зависимых полей и ошибку всей строки. */
export function clearFieldErrors(
  errors: readonly FieldError[],
  index: number,
  fields: readonly unknown[],
): FieldError[] {
  return errors.filter(
    ({ path }) =>
      path[1] !== index || (path.length > 2 && !fields.includes(path[2])),
  );
}
