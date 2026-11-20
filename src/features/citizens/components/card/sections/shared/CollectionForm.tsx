import type { ReactNode } from "react";
import { Alert, Button, Form } from "antd";
import { errorMessage } from "../../../../api/errors";
import styles from "./CollectionEditor.module.css";
import { UnsavedChangesModal } from "./UnsavedChangesModal";
import { EditorFooter } from "./EditorFooter";
import type { CollectionFormState } from "./useCollectionEditor";

/** Форма раздела-коллекции: строки, добавление, ошибка записи, footer и диалог ухода. */
export function CollectionForm({
  form,
  addLabel = "Добавить запись",
  children,
}: {
  form: CollectionFormState;
  addLabel?: string;
  children: ReactNode;
}) {
  return (
    <>
      <Form
        name={form.section}
        layout="vertical"
        onFinish={() => void form.submit()}
      >
        {form.rowCount ? (
          <div className={styles.rows}>{children}</div>
        ) : (
          <p className={styles.empty}>
            {/* Пустой раздел есть смысл сохранять, только если записи были удалены. */}
            {form.dirty
              ? "В разделе нет записей. Сохраните пустой раздел или добавьте запись."
              : "В разделе нет записей. Добавьте запись или отмените редактирование."}
          </p>
        )}
        <Button
          id={form.addButtonId}
          className={styles.add}
          disabled={form.pending}
          onClick={form.add}
        >
          {addLabel}
        </Button>
        {form.operationError !== null && (
          <Alert
            type="error"
            showIcon
            role="alert"
            title={errorMessage(form.operationError)}
          />
        )}
        <EditorFooter
          pending={form.pending}
          dirty={form.dirty}
          onCancel={form.guard.requestCancel}
        />
      </Form>
      <UnsavedChangesModal {...form.guard.dialog} />
    </>
  );
}
