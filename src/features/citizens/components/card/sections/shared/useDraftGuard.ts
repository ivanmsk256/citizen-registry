import { useEffect, useRef, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";

/**
 * Защита несохранённого черновика: переходы внутри приложения, Back/Forward
 * и смена раздела — через окно «Сохранить / Не сохранять», reload и закрытие —
 * через предупреждение браузера. Пока идёт запись, уход тоже блокируется; после
 * подтверждённого сохранения — больше нет.
 *
 * hasChanges вызывается в момент проверки: формы Ant читают значения полей
 * напрямую, потому что useWatch обновляет состояние только после перерисовки.
 * onSave запускает обычное сохранение редактора и сообщает, подтверждено ли оно.
 */
export function useDraftGuard({
  hasChanges,
  pending,
  onCancel,
  onSave,
}: {
  hasChanges: () => boolean;
  pending: boolean;
  onCancel: () => void;
  onSave: () => Promise<boolean>;
}) {
  const submitting = useRef(false);
  const committed = useRef(false);
  const [cancelRequested, setCancelRequested] = useState(false);
  const [savingFromDialog, setSavingFromDialog] = useState(false);
  const mustBlock = () =>
    !committed.current && (submitting.current || hasChanges());
  const blocker = useBlocker(mustBlock);

  // Переход во время обычной записи отменяется. Если запись начата из окна,
  // заблокированный переход ждёт её результата.
  useEffect(() => {
    if (pending && !savingFromDialog && blocker.state === "blocked")
      blocker.reset();
  }, [pending, savingFromDialog, blocker]);

  useBeforeUnload((event) => {
    if (mustBlock()) {
      event.preventDefault();
      event.returnValue = "";
    }
  });

  const stay = () => {
    setCancelRequested(false);
    if (blocker.state === "blocked") blocker.reset();
  };

  const discard = () => {
    if (blocker.state === "blocked") blocker.proceed();
    else onCancel();
  };

  const save = async () => {
    setSavingFromDialog(true);
    let saved = false;
    try {
      saved = await onSave();
    } finally {
      // Окно не должно остаться в состоянии загрузки, даже если onSave бросит исключение.
      setSavingFromDialog(false);
      setCancelRequested(false);
    }
    // Ошибки проверки или записи показываются в редакторе, переход отменяется.
    if (!saved && blocker.state === "blocked") blocker.reset();
  };

  return {
    /** Идёт запись: изменения черновика и повторная отправка запрещены. */
    isSubmitting: () => submitting.current,
    isCommitted: () => committed.current,
    startSubmit: () => {
      submitting.current = true;
    },
    finishSubmit: () => {
      submitting.current = false;
    },
    /** Сохранение подтверждено: дальше уход не блокируется, отложенный переход выполняется. */
    markCommitted: () => {
      committed.current = true;
      if (blocker.state === "blocked") blocker.proceed();
    },
    requestCancel: () => (hasChanges() ? setCancelRequested(true) : onCancel()),
    dialog: {
      open:
        (cancelRequested || blocker.state === "blocked") &&
        (!pending || savingFromDialog),
      saving: savingFromDialog,
      onStay: stay,
      onDiscard: discard,
      onSave: () => void save(),
    },
  };
}

export type DraftGuard = ReturnType<typeof useDraftGuard>;
