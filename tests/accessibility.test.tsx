// @vitest-environment jsdom
import React from "react";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import axe from "axe-core";
import { App } from "../src/main";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
describe("automated accessibility checks", () => {
  it("checks semantic accessibility of the landing and account pages", async () => {
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    for (const path of ["/", "/account", "/legal/privacy"]) {
      const view = render(
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>,
      );
      const results = await axe.run(document.body, {
        rules: { "color-contrast": { enabled: false } },
      });
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((n) => n.target),
        })),
      ).toEqual([]);
      view.unmount();
    }
  });
});
