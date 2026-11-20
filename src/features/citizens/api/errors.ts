import { z } from "zod";

const fieldErrorSchema = z.strictObject({
  path: z.array(z.union([z.string(), z.number()])),
  message: z.string(),
});

export type FieldError = z.infer<typeof fieldErrorSchema>;

export const apiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string(),
    message: z.string(),
    fields: z.array(fieldErrorSchema).optional(),
  }),
});

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public fields: FieldError[] = [],
    public status = 500,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Неизвестная ошибка операции. Повторите попытку.";
}
