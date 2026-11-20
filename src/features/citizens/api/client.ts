import { z } from "zod";
import { ApiError, apiErrorSchema } from "./errors";

/** fetch с проверкой ответа схемой: любой сбой, кроме отмены запроса, — ApiError. */
export async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, init);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;

    throw new ApiError(
      "NETWORK_ERROR",
      "Не получен ответ. Результат операции не подтверждён; автоматический повтор не выполняется.",
    );
  }

  let json: unknown;

  try {
    json = await response.json();
  } catch {
    throw new ApiError(
      "PROTOCOL_ERROR",
      "Получен некорректный ответ. Результат операции не подтверждён.",
    );
  }

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(json);
    if (!parsed.success)
      throw new ApiError(
        "PROTOCOL_ERROR",
        "Не удалось распознать ответ об ошибке.",
      );

    const { code, message, fields } = parsed.data.error;

    throw new ApiError(code, message, fields, response.status);
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success)
    throw new ApiError(
      "PROTOCOL_ERROR",
      "Структура ответа не соответствует контракту. Результат операции не подтверждён.",
    );

  return parsed.data;
}
