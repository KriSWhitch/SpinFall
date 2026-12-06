import { describe, expect, it } from "vitest";

import {
  advanceMovingAttack,
  createMovingAttackState,
  findSweptAttackCollisions,
} from "../../../src/game/engine/attack-motion";
import type { MovingEnemyBounds } from "../../../src/game/engine/attack-motion.types";

function createEnemyBounds(
  id: string,
  previousX: number,
  previousY: number,
  currentX = previousX,
  currentY = previousY,
  radius = 5,
): MovingEnemyBounds {
  return {
    id,
    previousPosition: { x: previousX, y: previousY },
    currentPosition: { x: currentX, y: currentY },
    radius,
  };
}

describe("attack movement and swept collision", () => {
  it("advances an attack and stops at the first direct hit", () => {
    const attack = createMovingAttackState(
      "shot-1",
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      100,
      100,
      2,
    );

    const result = advanceMovingAttack(
      attack,
      1_000,
      [createEnemyBounds("target", 50, 0)],
    );

    expect(result.state).toBeNull();
    expect(result.collision).toMatchObject({
      targetId: "target",
      distance: 43,
      position: { x: 43, y: 0 },
    });
    expect(result.traveledDistance).toBe(43);
  });

  it("keeps moving when the swept path misses an enemy", () => {
    const attack = createMovingAttackState(
      "shot-1",
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      100,
      150,
      2,
    );

    const result = advanceMovingAttack(
      attack,
      500,
      [createEnemyBounds("target", 50, 10)],
    );

    expect(result.collision).toBeNull();
    expect(result.state).toMatchObject({
      position: { x: 50, y: 0 },
      remainingRange: 100,
    });
  });

  it("treats a tangent path as a collision at the edge of enemy bounds", () => {
    const collisions = findSweptAttackCollisions(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      2,
      [createEnemyBounds("edge", 50, 7)],
    );

    expect(collisions).toHaveLength(1);
    expect(collisions[0]).toMatchObject({
      targetId: "edge",
      position: { x: 50, y: 0 },
    });
  });

  it("detects fast attacks crossing moving enemies between frame endpoints", () => {
    const attack = createMovingAttackState(
      "shot-1",
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      100,
      100,
      1,
    );

    const result = advanceMovingAttack(
      attack,
      1_000,
      [createEnemyBounds("crossing", 50, 100, 50, -100, 4)],
    );

    expect(result.collision?.targetId).toBe("crossing");
    expect(result.collision?.position.x).toBeGreaterThan(0);
    expect(result.collision?.position.x).toBeLessThan(50);
    expect(result.collision?.position.y).toBe(0);
  });

  it("breaks exact collision ties by stable enemy id", () => {
    const collisions = findSweptAttackCollisions(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      2,
      [
        createEnemyBounds("z-target", 50, 0),
        createEnemyBounds("a-target", 50, 0),
      ],
    );

    expect(collisions.map((collision) => collision.targetId)).toEqual([
      "a-target",
      "z-target",
    ]);
  });

  it("ends an attack when it reaches its configured range", () => {
    const attack = createMovingAttackState(
      "shot-1",
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      100,
      30,
    );

    const result = advanceMovingAttack(attack, 1_000, []);

    expect(result.state).toBeNull();
    expect(result.traveledDistance).toBe(30);
  });
});
