import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "@fontsource-variable/inter";
import "./shared/styles/global.css";

const root = createRoot(document.getElementById("root")!);

async function start() {
  const { startMockApi } = await import("./mocks/browser");

  await startMockApi();
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

void start().catch((error: unknown) => {
  console.error(error);
  root.render(
    <div role="alert">
      <h1>Не удалось подготовить приложение</h1>
      <p>
        Для демонстрационного API нужен Service Worker. Проверьте доступность
        приложения через localhost или HTTPS.
      </p>
      <button onClick={() => window.location.reload()}>
        Повторить загрузку
      </button>
    </div>,
  );
});
