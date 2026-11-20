import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";
import { setScenario } from "./scenarios";
import { resumeAfterCancelledUnload } from "./lifecycle";

const worker = setupWorker(...handlers);
const options = {
  onUnhandledRequest: "bypass",
  quiet: true,
  serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
} as const;

export async function startMockApi() {
  let registration = await worker.start(options);

  const dispose = resumeAfterCancelledUnload(async () => {
    worker.stop();
    // CLIENT_CLOSED также снимает регистрацию MSW. Её нужно завершить до start(),
    // иначе он обновит исчезающую регистрацию и получит необработанный отказ «Not found».
    await registration?.unregister();
    registration = await worker.start(options);
  });

  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      dispose();
      worker.stop();
    });
}

// Только локальная диагностика: без продуктовых настроек и постоянных случайных сбоев.
if (import.meta.env.DEV)
  Object.assign(window, { registryDemo: { setScenario } });
