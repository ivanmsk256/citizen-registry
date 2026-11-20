// @vitest-environment jsdom
import { ConfigProvider } from "antd";
import { createElement } from "react";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BasicSection } from "./BasicSection";
import { createQueryClient } from "../../../../../../app/queryClient";
import { createSeed } from "../../../../data/seed";
import { citizenOptions, detailKey } from "../../../../api/citizenQueries";
import type { Citizen } from "../../../../model/schema";

const citizen = createSeed()[0];
let saved: Citizen;
let requests: number;
let client: ReturnType<typeof createQueryClient>;

vi.setConfig({ testTimeout: 15000 });

const nativeGetComputedStyle = window.getComputedStyle.bind(window);

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  saved = structuredClone(citizen);
  requests = 0;
  // Ant Design ожидает браузерные API, которых нет в jsdom.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  Element.prototype.scrollIntoView = vi.fn();
  // antd передаёт псевдоэлемент, который jsdom не поддерживает: вызываем без него.
  vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
    nativeGetComputedStyle(element),
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_path: string, init?: RequestInit) => {
      requests++;
      const body: { data: Citizen["basic"] } = JSON.parse(String(init?.body));
      saved = { ...saved, basic: body.data };

      return new Response(JSON.stringify(saved), { status: 200 });
    }),
  );
  client = createQueryClient();
  client.setQueryData(detailKey(citizen.id), citizen);
});
afterEach(() => {
  cleanup();
  client.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mount() {
  function Card() {
    const { data } = useQuery(citizenOptions(citizen.id));

    return data ? createElement(BasicSection, { citizen: data }) : null;
  }

  // Защита черновика использует useBlocker, ему нужен Data Router.
  const router = createMemoryRouter([
    { path: "/", element: createElement(Card) },
    { path: "/other", element: null },
  ]);

  render(
    createElement(
      QueryClientProvider,
      { client },
      createElement(
        ConfigProvider,
        { theme: { token: { motion: false } } },
        createElement(RouterProvider, { router }),
      ),
    ),
  );

  return router;
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const lastName = () => screen.getByLabelText("Фамилия") as HTMLInputElement;
const saveButton = () =>
  screen.getByRole("button", { name: "Сохранить" }) as HTMLButtonElement;

async function edit() {
  await act(async () => click("Редактировать"));
}

async function change(input: HTMLInputElement, value: string) {
  await act(async () => {
    fireEvent.change(input, { target: { value } });
  });
  await waitFor(() => expect(saveButton().disabled).toBe(false));
}

describe("basic section", () => {
  it("opens the editor, saves the trimmed draft and shows the confirmed value", async () => {
    mount();
    await edit();
    expect(saveButton().disabled).toBe(true);
    await change(lastName(), "  Подтверждённая  ");
    expect(client.getQueryData(detailKey(citizen.id))).toEqual(citizen);

    click("Сохранить");
    await screen.findByRole("button", { name: "Редактировать" });
    expect(requests).toBe(1);
    expect(saved.basic.lastName).toBe("Подтверждённая");
    expect(client.getQueryData(detailKey(citizen.id))).toEqual(saved);
    expect(screen.getByText("Подтверждённая")).toBeTruthy();
  });
  it("asks before discarding a changed draft and restores the saved value", async () => {
    mount();
    await edit();
    await change(lastName(), "Отменяем");

    click("Отменить");
    await screen.findByText("Сохранить изменения?");
    click("Не сохранять");
    await screen.findByRole("button", { name: "Редактировать" });

    await edit();
    expect(lastName().value).toBe(citizen.basic.lastName);
    expect(requests).toBe(0);
  });
  it("saves from the leave dialog and then completes the blocked navigation", async () => {
    const router = mount();
    await edit();
    await change(lastName(), "Из окна");

    await act(async () => void router.navigate("/other"));
    const dialog = await screen.findByRole("dialog");
    expect(router.state.location.pathname).toBe("/");

    fireEvent.click(within(dialog).getByRole("button", { name: "Сохранить" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/other"));
    expect(requests).toBe(1);
    expect(saved.basic.lastName).toBe("Из окна");
  });
  it("keeps an invalid date, shows the field error, focuses it and sends nothing", async () => {
    mount();
    await edit();
    const date = screen.getByLabelText("Дата рождения") as HTMLInputElement;
    await change(date, "31.02.2020");
    fireEvent.blur(date);

    click("Сохранить");
    await screen.findByText("Введите существующую дату в формате ДД.ММ.ГГГГ");
    expect(date.value).toBe("31.02.2020");
    await waitFor(() => expect(document.activeElement).toBe(date));
    expect(requests).toBe(0);
  });
});
