import { useEffect, useId, useRef, useState } from "react";
import { ApiError, type FieldError } from "../../../../api/errors";
import type {
  CheckResult,
  CollectionSection,
  DraftRow,
} from "../../../../model/collection";
import {
  clearFieldErrors,
  fieldErrorMessage,
  rowErrorMessages,
} from "../../../../model/collectionErrors";
import { useDraftGuard, type DraftGuard } from "./useDraftGuard";

// Черновик раздела-коллекции: строки, ошибки, фокус и отправка всей коллекции одним PUT.
// Поля и предметные правила остаются в редакторе и модели раздела.
//
// Контракт: имя поля формы совпадает с последним элементом пути ошибки API
// [раздел, номер строки, поле]. Поэтому ошибки модели и ответа сервера
// показываются у того же поля без отдельного сопоставления.

type RowValues = { id: string };

interface Options<V extends RowValues, Data> {
  section: CollectionSection;
  /** Строки сохранённого снимка; пустой раздел открывается с одной новой строкой. */
  baseline: DraftRow<V>[];
  createRow: () => DraftRow<V>;
  check: (rows: DraftRow<V>[]) => CheckResult<Data>;
  isDirty: (draft: DraftRow<V>[], baseline: DraftRow<V>[]) => boolean;
  /** Изменение поля снимает и ошибки зависимых полей. */
  dependents?: Partial<Record<keyof V, readonly (keyof V)[]>>;
  /** Первое поле строки: получает фокус в новой или соседней строке. */
  firstField: keyof V & string;
  save: (data: Data[]) => Promise<unknown>;
  pending: boolean;
  onSaved: () => void;
  onCancel: () => void;
}

export interface FieldState {
  id: string;
  error: string | undefined;
  disabled: boolean;
}

export interface RowState {
  titleId: string;
  errorId: string;
  messages: string[];
  disabled: boolean;
  onRemove: () => void;
  /** Перемещение показывает только Documents. */
  canMoveUp: boolean;
  canMoveDown: boolean;
  moveUpId: string;
  moveDownId: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export interface CollectionFormState {
  section: CollectionSection;
  rowCount: number;
  dirty: boolean;
  pending: boolean;
  /** Ошибка записи; показывается общим сообщением. */
  operationError: unknown;
  addButtonId: string;
  guard: DraftGuard;
  add: () => void;
  /** true — запись подтверждена. */
  submit: () => Promise<boolean>;
}

export function useCollectionEditor<V extends RowValues, Data>({
  section,
  baseline,
  createRow,
  check,
  isDirty,
  dependents = {},
  firstField,
  save,
  pending,
  onSaved,
  onCancel,
}: Options<V, Data>) {
  const prefix = useId();
  const [draft, setDraft] = useState(() =>
    baseline.length ? baseline : [createRow()],
  );
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [operationError, setOperationError] = useState<unknown>(null);
  const focusTarget = useRef<string | undefined>(undefined);
  const dirty = isDirty(draft, baseline);
  const guard = useDraftGuard({
    hasChanges: () => dirty,
    pending,
    onCancel,
    onSave: () => submit(),
  });
  const locked = guard.isSubmitting;

  const fieldId = (index: number, field: string) =>
    `${prefix}-${index}-${field}`;
  const rowErrorId = (index: number) => `${prefix}-${index}-row-error`;
  const moveUpId = (index: number) => `${prefix}-${index}-move-up`;
  const moveDownId = (index: number) => `${prefix}-${index}-move-down`;
  const addButtonId = `${prefix}-add`;

  // Фокус переносится после отрисовки нового состояния строк и ошибок.
  useEffect(() => {
    if (pending || !focusTarget.current) return;
    const target = document.getElementById(focusTarget.current);
    focusTarget.current = undefined;
    target?.focus();
    target?.scrollIntoView({ block: "nearest" });
  }, [draft, fieldErrors, pending]);

  const change = <Field extends keyof V>(
    index: number,
    field: Field,
    value: V[Field],
  ) => {
    if (locked()) return;
    setDraft((rows) =>
      rows.map((row, position) =>
        position === index
          ? { ...row, values: { ...row.values, [field]: value } }
          : row,
      ),
    );
    setFieldErrors((errors) =>
      clearFieldErrors(errors, index, [field, ...(dependents[field] ?? [])]),
    );
    setOperationError(null);
  };

  const add = () => {
    if (locked()) return;
    focusTarget.current = fieldId(draft.length, firstField);
    setDraft((rows) => [...rows, createRow()]);
    setOperationError(null);
  };

  const remove = (index: number) => {
    if (locked()) return;
    const next = draft.filter((_, position) => position !== index);
    focusTarget.current = next.length
      ? fieldId(Math.min(index, next.length - 1), firstField)
      : addButtonId;
    setDraft(next);
    // Номера строк сдвинулись: прежние ошибки снимаются, проверка повторится при сохранении.
    setFieldErrors([]);
    setOperationError(null);
  };

  const move = (from: number, to: number) => {
    if (locked() || to < 0 || to >= draft.length) return;
    // Фокус остаётся на нажатой кнопке перемещённой строки. Если строка дошла
    // до края и кнопка отключилась, фокус переходит на противоположную.
    const last = draft.length - 1;
    focusTarget.current =
      to < from
        ? to > 0
          ? moveUpId(to)
          : moveDownId(to)
        : to < last
          ? moveDownId(to)
          : moveUpId(to);
    setDraft((rows) => {
      const next = [...rows];
      [next[from], next[to]] = [next[to], next[from]];

      return next;
    });
    setFieldErrors([]);
    setOperationError(null);
  };

  // Фокус переходит к первой ошибке списка.
  const showErrors = (errors: FieldError[]) => {
    const [, index, field] = errors[0]?.path ?? [];
    if (typeof index === "number")
      focusTarget.current =
        typeof field === "string" && field !== "id"
          ? fieldId(index, field)
          : rowErrorId(index);
    setFieldErrors(errors);
  };

  const submit = async (): Promise<boolean> => {
    if (locked() || guard.isCommitted() || !dirty) return false;

    setOperationError(null);
    const result = check(draft);
    if (result.errors) {
      showErrors(result.errors);

      return false;
    }

    setFieldErrors([]);
    guard.startSubmit();
    try {
      await save(result.data);
      guard.markCommitted();
      onSaved();

      return true;
    } catch (error) {
      showErrors(error instanceof ApiError ? error.fields : []);
      setOperationError(error);

      return false;
    } finally {
      guard.finishSubmit();
    }
  };

  const field = (index: number, name: keyof V & string): FieldState => ({
    id: fieldId(index, name),
    error: fieldErrorMessage(fieldErrors, section, index, name),
    disabled: pending,
  });

  const row = (index: number): RowState => ({
    titleId: fieldId(index, "title"),
    errorId: rowErrorId(index),
    messages: rowErrorMessages(fieldErrors, section, index),
    disabled: pending,
    onRemove: () => remove(index),
    canMoveUp: index > 0,
    canMoveDown: index < draft.length - 1,
    moveUpId: moveUpId(index),
    moveDownId: moveDownId(index),
    onMoveUp: () => move(index, index - 1),
    onMoveDown: () => move(index, index + 1),
  });

  const form: CollectionFormState = {
    section,
    rowCount: draft.length,
    dirty,
    pending,
    operationError,
    addButtonId,
    guard,
    add,
    submit,
  };

  return { draft, change, field, row, form };
}
