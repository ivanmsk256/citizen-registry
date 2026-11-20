import { Button, Space } from "antd";
import layout from "./SectionLayout.module.css";

export function EditorFooter({
  pending,
  dirty,
  onCancel,
}: {
  pending: boolean;
  dirty: boolean;
  onCancel: () => void;
}) {
  return (
    <div className={layout.formFooter}>
      <span
        role="status"
        className={`${layout.status} ${
          pending ? layout.pending : dirty ? layout.dirty : ""
        }`}
      >
        {pending
          ? "Сохранение… Дождитесь результата перед переходом."
          : dirty
            ? "Есть несохранённые изменения"
            : "Нет несохранённых изменений"}
      </span>
      <Space>
        <Button disabled={pending} onClick={onCancel}>
          Отменить
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={pending}
          disabled={!dirty || pending}
        >
          Сохранить
        </Button>
      </Space>
    </div>
  );
}
