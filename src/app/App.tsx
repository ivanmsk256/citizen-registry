import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./queryClient";
import { App as AntApp, ConfigProvider } from "antd";
import ruRU from "antd/locale/ru_RU";
import { RouterProvider } from "react-router-dom";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import { ErrorBoundary } from "./ErrorBoundary";
import { router } from "./router";
import { theme } from "./theme";

dayjs.locale("ru");

export function App() {
  return (
    <ConfigProvider locale={ruRU} theme={theme}>
      <AntApp>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <RouterProvider router={router} />
          </QueryClientProvider>
        </ErrorBoundary>
      </AntApp>
    </ConfigProvider>
  );
}
