import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  createHashRouter,
  Link,
  Navigate,
} from "react-router-dom";
import { Result } from "antd";
import { Layout } from "./Layout";
import { LoadingState } from "../shared/ui/ScreenState";

const DashboardPage = lazy(() => import("../pages/DashboardPage"));
const RegistryPage = lazy(() => import("../pages/RegistryPage"));
const CitizenPage = lazy(() => import("../pages/CitizenPage"));

// Создаётся один раз: данными API владеет Query, навигацией и блокировками — Router.
// На GitHub Pages у вложенных страниц нет серверной переадресации на index.html.
const createRouter =
  import.meta.env.MODE === "pages" ? createHashRouter : createBrowserRouter;
export const router = createRouter([
  {
    element: <Layout />,
    errorElement: (
      <Result
        status="error"
        title="Не удалось открыть страницу"
        extra={<Link to="/citizens">Вернуться к реестру</Link>}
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
