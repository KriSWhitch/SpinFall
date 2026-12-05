import { expect, it } from "vitest";

it("runs without browser globals", () => {
  expect("window" in globalThis).toBe(false);
  expect("document" in globalThis).toBe(false);
});
