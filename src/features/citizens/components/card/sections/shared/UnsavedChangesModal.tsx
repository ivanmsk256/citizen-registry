import { useState } from "react";
import { Button, Modal, Space } from "antd";
import type { DraftGuard } from "./useDraftGuard";

/** Окно при уходе с несохранёнными изменениями; крестик и Esc возвращают в редактор. */
export function UnsavedChangesModal({
  open,
  saving,
  onStay,
  onDiscard,
  onSave,
}: DraftGuard["dialog"]) {
  // Пока окно открыто, оно удерживает фокус. Если сохранение из окна не прошло,
  // после закрытия фокус переходит на первое поле с ошибкой, а не на кнопку,
  // открывшую окно.
  const [saveAttempted, setSaveAttempted] = useState(false);

  return (
    <Modal
      open={open}
      title="Сохранить изменения?"
      styles={{
        header: { textAlign: "center" },
        body: { textAlign: "center" },
        footer: { textAlign: "center" },
      }}
      closable={!saving}
      keyboard={!saving}
      maskClosable={false}
      focusTriggerAfterClose={!saveAttempted}
      afterOpenChange={(visible) => visible && setSaveAttempted(false)}
      afterClose={() => {
        if (saveAttempted)
          document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }}
      onCancel={onStay}
      footer={
        <Space>
          <Button disabled={saving} onClick={onDiscard}>
            Не сохранять
          </Button>
          <Button
            type="primary"
            autoFocus
            loading={saving}
            onClick={() => {
              setSaveAttempted(true);
              onSave();
            }}
          >
            Сохранить
          </Button>
        </Space>
      }
    >
      <p>Если не сохранить, введённые изменения будут потеряны.</p>
    </Modal>
  );
}
