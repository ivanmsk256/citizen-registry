import { lazy, Suspense } from "react";
import { createBrowserRouter, Link, Navigate } from "react-router-dom";
import { Result } from "antd";
import { Layout } from "./Layout";
import { LoadingState } from "../shared/ui/ScreenState";

const DashboardPage = lazy(() => import("../pages/DashboardPage"));
const RegistryPage = lazy(() => import("../pages/RegistryPage"));
const CitizenPage = lazy(() => import("../pages/CitizenPage"));

// Создаётся один раз: данными API владеет Query, навигацией и блокировками — Router.
export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: (
      <Result
        status="error"
        title="Не удалось открыть страницу"
        extra={<a href="/citizens">Вернуться к реестру</a>}
      />
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      {
        path: "dashboard",
        element: (
          <Suspense fallback={<LoadingState />}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: "citizens",
        element: (
          <Suspense fallback={<LoadingState />}>
            <RegistryPage />
          </Suspense>
        ),
      },
      {
        path: "citizens/:id",
        element: (
          <Suspense fallback={<LoadingState />}>
            <CitizenPage />
          </Suspense>
        ),
      },
      {
        path: "*",
        element: (
          <Result
            status="404"
            title="Страница не найдена"
            subTitle="Проверьте адрес или вернитесь к реестру."
            extra={<Link to="/citizens">Перейти к гражданам</Link>}
          />
        ),
      },
    ],
  },
]);
