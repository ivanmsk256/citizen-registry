/** MSW 2 останавливает worker на beforeunload, даже если пользователь отменил уход.
 * Перехват восстанавливается в следующем кадре оставшегося документа: документ,
 * который действительно уходит, этот кадр уже не отрисует.
 */
export function resumeAfterCancelledUnload(
  resume: () => Promise<unknown>,
): () => void {
  let frame: number | undefined;

  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (frame !== undefined) cancelAnimationFrame(frame);

    frame = requestAnimationFrame(() => {
      frame = undefined;

      // Между обработчиками нативного события могут выполняться микрозадачи. Отмену
      // проверяем только после всех обработчиков и диалога браузера.
      if (!event.defaultPrevented) return;

      void resume().catch((error: unknown) =>
        console.error(
          "Не удалось повторно запустить демонстрационный API",
          error,
        ),
      );
    });
  };

  window.addEventListener("beforeunload", onBeforeUnload);

  return () => {
    window.removeEventListener("beforeunload", onBeforeUnload);

    if (frame !== undefined) cancelAnimationFrame(frame);
  };
}
