// @vitest-environment jsdom
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { App } from "../src/main";

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("local demo journey", () => {
  it("finds a salon, saves a draft and creates only one demo booking", () => {
    const view = render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Atelier No. 8" }));
    expect(screen.getByRole("heading", { name: "Atelier No. 8" })).toBeTruthy();
    fireEvent.click(screen.getAllByRole("link", { name: "Избери" })[0]);
    expect(
      screen.getByRole("heading", { name: "Избери своя час." }),
    ).toBeTruthy();
    const days =
      view.container.querySelectorAll<HTMLButtonElement>(".date-choice");
    fireEvent.click(days[1]);
    const slot =
      view.container.querySelector<HTMLButtonElement>(".time-choice");
    expect(slot).toBeTruthy();
    fireEvent.click(slot!);
    expect(
      localStorage.getItem("beautyspot:booking_draft_v1:guest:atelier-no8"),
    ).toContain('"time"');
    const form = view.container.querySelector("form.booking-layout")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(
      screen.getByRole("heading", { name: "Изборът ти е запазен." }),
    ).toBeTruthy();
    expect(
      localStorage.getItem("beautyspot:booking_draft_v1:guest:atelier-no8"),
    ).toBeNull();
    fireEvent.click(
      screen.getByRole("link", { name: "Виж моите демо записи" }),
    );
    const list = view.container.querySelector(".bookings-list")!;
    expect(within(list as HTMLElement).getAllByRole("article")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Изтрий демо записа" }));
    expect(
      screen.getByRole("heading", { name: "Още нямаш записи." }),
    ).toBeTruthy();
  });
  it("supports filtering, favorites and the theme toggle", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: "Търси салон или услуга" }),
      { target: { value: "Atelier No. 8" } },
    );
    expect(screen.getByRole("link", { name: "Atelier No. 8" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Добави в любими" }));
    fireEvent.click(screen.getByRole("link", { name: "Любими" }));
    expect(
      screen.getByRole("heading", { name: "Любими салони." }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Включи тъмен режим" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
