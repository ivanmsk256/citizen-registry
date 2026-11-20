import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Modal, Result, Space } from "antd";
import { ApiError, errorMessage } from "../api/errors";
import { restoreDemo } from "../api/citizens";

export function DataErrorState({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [recoveryError, setRecoveryError] = useState<unknown>(null);
  const client = useQueryClient();

  const restore = async () => {
    if (pending) return;

    setPending(true);
    setRecoveryError(null);

    try {
      await restoreDemo();
      client.clear();
      setConfirm(false);
      retry();
    } catch (cause) {
      setRecoveryError(cause);
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Result
        status="warning"
        title="Не удалось загрузить данные"
        subTitle={errorMessage(error)}
        extra={
          <Space>
            <Button onClick={retry}>Повторить загрузку</Button>
            {error instanceof ApiError && error.code === "STORAGE_CORRUPT" && (
              <Button
                danger
                onClick={() => {
                  setRecoveryError(null);
                  setConfirm(true);
                }}
              >
                Восстановить демонстрационный набор
              </Button>
            )}
          </Space>
        }
      />
      <Modal
        open={confirm}
        title="Восстановить демонстрационный набор?"
        confirmLoading={pending}
        closable={!pending}
        maskClosable={!pending}
        keyboard={!pending}
        onCancel={() => {
          if (!pending) setConfirm(false);
        }}
        onOk={() => void restore()}
        okText="Восстановить и потерять правки"
        cancelText="Отменить"
        okButtonProps={{ danger: true }}
        cancelButtonProps={{ disabled: pending }}
      >
        <p>
          Все локальные изменения граждан в этом браузере будут потеряны. Будут
          восстановлены 1 000 исходных демонстрационных карточек.
        </p>
        {recoveryError !== null && (
          <p role="alert">{errorMessage(recoveryError)}</p>
        )}
      </Modal>
    </>
  );
}
