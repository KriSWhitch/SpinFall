import { describe, expect, it } from "vitest";

import {
  PLAYER_GUIDE_CONTROLS,
  PLAYER_GUIDE_PROFILES,
  PLAYER_GUIDE_SECTIONS,
} from "../../../src/features/menu/player-guide.content";

describe("player guide content", () => {
  it("documents the objective, combat loop, upgrades, and Eclipse", () => {
    expect(PLAYER_GUIDE_SECTIONS.map(({ title }) => title)).toEqual([
      "Mission",
      "Combat",
      "Upgrades",
      "Eclipse",
    ]);
    expect(PLAYER_GUIDE_SECTIONS[0].description).toContain("11 minutes");
    expect(PLAYER_GUIDE_SECTIONS[3].description).toContain("four stationary Obelisks");
  });

  it("documents every game control", () => {
    expect(PLAYER_GUIDE_CONTROLS.map(({ input }) => input)).toEqual([
      "A / Left Arrow",
      "D / Right Arrow",
      "Q / E",
      "Space",
      "Escape",
    ]);
  });

  it("uses no semicolons in Guide copy", () => {
    const copy = [
      ...PLAYER_GUIDE_SECTIONS.flatMap(({ title, description }) => [title, description]),
      ...PLAYER_GUIDE_CONTROLS.flatMap(({ input, action }) => [input, action]),
      ...PLAYER_GUIDE_PROFILES.flatMap(({ name, description }) => [name, description]),
    ];

    expect(copy.join("")).not.toContain(";");
  });

  it("describes the six standard enemies and both Eclipse profiles", () => {
    expect(PLAYER_GUIDE_PROFILES.map(({ name }) => name)).toEqual([
      "Swarmer",
      "Tank",
      "Splitter",
      "Conductor",
      "Phaser",
      "Bastion",
      "Eclipse",
      "Obelisk",
    ]);
    expect(PLAYER_GUIDE_PROFILES.every(({ description }) => description.length > 0)).toBe(
      true,
    );
    expect(PLAYER_GUIDE_PROFILES.find(({ id }) => id === "splitter")?.description)
      .toContain("three");
    expect(PLAYER_GUIDE_PROFILES.find(({ id }) => id === "eclipse")?.description)
      .toContain("invulnerable");
  });
});
