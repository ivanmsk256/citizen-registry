import { useEffect, useId, useRef, useState } from "react";
import { Alert, Button } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { refreshDependentQueries } from "../../../../api/citizenQueries";

// Переключение просмотр/редактор и сообщение после сохранения для любого раздела
// карточки. Редактор получает независимый снимок; сбой обновления списка после
// commit не является ошибкой записи.
export function useSectionEditing<T>() {
  const [snapshot, setSnapshot] = useState<T | null>(null);
  const [feedback, setFeedback] = useState<"saved" | "refresh-error" | null>(
    null,
  );
  const client = useQueryClient();
  /** id кнопки «Редактировать»/«Добавить …»: на неё возвращается фокус после редактора. */
  const openButtonId = useId();
  const restoreFocus = useRef(false);
  const editorOpen = useRef(false);

  useEffect(() => {
    if (snapshot !== null || !restoreFocus.current) return;
    restoreFocus.current = false;
    document.getElementById(openButtonId)?.focus();
  }, [snapshot, openButtonId]);

  const refresh = async () => {
    const refreshed = await refreshDependentQueries(client);
    // Если редактор успели открыть снова, сообщение о прошлом сохранении не показывается.
    if (editorOpen.current) return;
    setFeedback(refreshed ? "saved" : "refresh-error");
  };

  const finish = () => {
    editorOpen.current = false;
    restoreFocus.current = true;
    setSnapshot(null);
  };

  // Живая область существует до появления сообщения: иначе экранный диктор
  // может не прочитать «Изменения сохранены».
  const alert = (
    <div role="status">
      {feedback && (
        <Alert
          type={feedback === "saved" ? "success" : "warning"}
          showIcon
          // Роль задаёт контейнер; без этого Ant ставит role="alert".
          role={undefined}
          title={
            feedback === "saved"
              ? "Изменения сохранены"
              : "Изменения сохранены, не удалось обновить список/статистику"
          }
          description={
            feedback === "refresh-error" &&
            "Сохранённая карточка актуальна. Данные списка или статистики могут быть устаревшими."
          }
          action={
            feedback === "refresh-error" && (
              <Button onClick={() => void refresh()}>
                Повторить обновление
              </Button>
            )
          }
        />
      )}
    </div>
  );

  return {
    snapshot,
    alert,
    openButtonId,
    open: (value: T) => {
      editorOpen.current = true;
      setSnapshot(structuredClone(value));
      setFeedback(null);
    },
    close: finish,
    saved: () => {
      finish();
      setFeedback("saved");
      void refresh();
    },
  };
}
