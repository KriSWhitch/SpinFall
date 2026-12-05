import type { Bastion } from "../entities/bastion";
import {
  isEclipseObeliskTarget,
  type CombatTarget,
} from "../entities/combat-target";
import { applyWeaponDamage } from "./damage-resolution";
import {
  advanceMovingAttack,
  createMovingAttackState,
  findSweptAttackCollisions,
  type AttackPoint,
  type MovingAttackState,
  type MovingEnemyBounds,
} from "./attack-motion";
import type { WeaponAttackRenderState } from "./canvas-renderer";
import {
  getUnitAttackDirection,
  type WeaponAttackLaunch,
} from "./weapon-attack-launch";

interface ActiveAttackBase {
  readonly id: string;
  readonly slotIndex: number;
  readonly source: AttackPoint;
  readonly endpoint: AttackPoint;
  readonly initialRange: number;
  readonly motion: MovingAttackState;
}

type ActiveProjectile = ActiveAttackBase & {
  readonly kind: "projectile";
  readonly weaponType: "gatling" | "scatter";
  readonly damage: number;
};

type ActiveRailgunBeam = ActiveAttackBase & {
  readonly kind: "railgun";
  readonly weaponType: "railgun";
  readonly damage: number;
  readonly maxHits: number;
  readonly damageRetention: number;
  readonly hitTargetIds: readonly string[];
  readonly hitsApplied: number;
};

type ActiveTeslaLink = ActiveAttackBase & {
  readonly kind: "tesla";
  readonly weaponType: "tesla";
  readonly targetId: string;
  readonly damage: number;
  readonly damageRetention: number;
  readonly jumpDistance: number;
  readonly jumpsRemaining: number;
  readonly hitTargetIds: readonly string[];
};

export type ActiveWeaponAttack =
  | ActiveProjectile
  | ActiveRailgunBeam
  | ActiveTeslaLink;

export function createActiveWeaponAttacks(
  launch: WeaponAttackLaunch,
  slotIndex: number,
  attackId: string,
): readonly ActiveWeaponAttack[] {
  switch (launch.weaponType) {
    case "gatling": {
      const targets = [
        { targetId: launch.targetId, direction: launch.direction },
        ...(launch.additionalTargets ?? []),
      ];
      return targets.map((target, targetIndex) =>
        createProjectile(
          targetIndex === 0
            ? attackId
            : `${attackId}-target-${targetIndex}`,
          slotIndex,
          "gatling",
          launch.origin,
          target.direction,
          launch.damage,
          launch.speedPxPerSecond,
          launch.range,
        ),
      );
    }
    case "scatter":
      return launch.pellets.map((direction, pelletIndex) =>
        createProjectile(
          `${attackId}-pellet-${pelletIndex}`,
          slotIndex,
          "scatter",
          launch.origin,
          direction,
          launch.damage,
          launch.speedPxPerSecond,
          launch.range,
        ),
      );
    case "railgun": {
      const motion = createMovingAttackState(
        attackId,
        launch.origin,
        launch.direction,
        launch.speedPxPerSecond,
        launch.range,
        1,
      );
      return [
        {
          kind: "railgun",
          weaponType: launch.weaponType,
          id: attackId,
          slotIndex,
          source: launch.origin,
          endpoint: getEndpoint(launch.origin, launch.direction, launch.range),
          initialRange: launch.range,
          motion,
          damage: launch.damage,
          maxHits: launch.maxHits,
          damageRetention: launch.damageRetention,
          hitTargetIds: [],
          hitsApplied: 0,
        },
      ];
    }
    case "tesla": {
      const motion = createMovingAttackState(
        attackId,
        launch.origin,
        launch.direction,
        launch.speedPxPerSecond,
        launch.range,
        2,
      );
      return [
        {
          kind: "tesla",
          weaponType: launch.weaponType,
          id: attackId,
          slotIndex,
          source: launch.origin,
          endpoint: launch.targetPosition,
          initialRange: launch.range,
          motion,
          targetId: launch.targetId,
          damage: launch.damage,
          damageRetention: launch.damageRetention,
          jumpDistance: launch.jumpDistance,
          jumpsRemaining: launch.maxJumps,
          hitTargetIds: [],
        },
      ];
    }
  }
}

export function updateActiveWeaponAttacks(
  attacks: readonly ActiveWeaponAttack[],
  deltaMs: number,
  enemyBounds: readonly MovingEnemyBounds[],
  targets: CombatTarget[],
  bastions: readonly Bastion[],
  onTargetDefeated: (target: CombatTarget) => void,
  teslaTargets: readonly CombatTarget[] = targets,
): ActiveWeaponAttack[] {
  const updated: ActiveWeaponAttack[] = [];
  for (const attack of attacks) {
    switch (attack.kind) {
      case "projectile": {
        const result = advanceMovingAttack(
          attack.motion,
          deltaMs,
          getLivingTargetBounds(enemyBounds, targets),
        );
        if (result.collision) {
          const target = findLivingTarget(targets, result.collision.targetId);
          if (target) {
            applyAttackDamage(
              target,
              attack.damage,
              bastions,
              targets,
              onTargetDefeated,
            );
          }
          continue;
        }
        if (result.state) {
          updated.push({ ...attack, motion: result.state });
        }
        break;
      }
      case "railgun": {
        const validBounds = getLivingTargetBounds(enemyBounds, targets).filter(
          (bound) => !attack.hitTargetIds.includes(bound.id),
        );
        const travelDistance = Math.min(
          (attack.motion.speedPxPerSecond * deltaMs) / 1_000,
          attack.motion.remainingRange,
        );
        const end = getAttackEnd(attack.motion, travelDistance);
        const collisions = findSweptAttackCollisions(
          attack.motion.position,
          end,
          attack.motion.radius,
          validBounds,
        );
        let hitsApplied = attack.hitsApplied;
        const hitTargetIds = [...attack.hitTargetIds];
        for (const collision of collisions) {
          if (hitsApplied >= attack.maxHits) {
            break;
          }
          const target = findLivingTarget(targets, collision.targetId);
          if (!target) {
            continue;
          }
          applyAttackDamage(
            target,
            attack.damage * attack.damageRetention ** hitsApplied,
            bastions,
            targets,
            onTargetDefeated,
          );
          hitTargetIds.push(target.id);
          hitsApplied += 1;
        }

        if (hitsApplied >= attack.maxHits) {
          break;
        }
        const movement = advanceMovingAttack(attack.motion, deltaMs, []);
        if (movement.state) {
          updated.push({
            ...attack,
            motion: movement.state,
            hitTargetIds,
            hitsApplied,
          });
        }
        break;
      }
      case "tesla": {
        const target = findLivingTarget(targets, attack.targetId);
        const targetBounds = target
          ? enemyBounds.filter((bound) => bound.id === target.id)
          : [];
        const result = advanceMovingAttack(
          attack.motion,
          deltaMs,
          targetBounds,
        );
        if (!result.collision || !target) {
          if (result.state) {
            updated.push({ ...attack, motion: result.state });
          }
          break;
        }

        applyAttackDamage(
          target,
          attack.damage,
          bastions,
          targets,
          onTargetDefeated,
        );
        const hitTargetIds = [...attack.hitTargetIds, target.id];
        if (attack.jumpsRemaining <= 0) {
          break;
        }
        const nextTarget = findNextTeslaTarget(
          target,
          teslaTargets,
          hitTargetIds,
          attack.jumpDistance,
        );
        if (!nextTarget) {
          break;
        }
        const nextLink = createTeslaLink(
          attack,
          target,
          nextTarget,
          hitTargetIds,
        );
        updated.push(nextLink);
        break;
      }
    }
  }
  return updated;
}

export function toWeaponAttackRenderStates(
  attacks: readonly ActiveWeaponAttack[],
): WeaponAttackRenderState[] {
  return attacks.map((attack) => ({
    weaponType: attack.weaponType,
    slotIndex: attack.slotIndex,
    source: attack.source,
    pathPoints: [attack.endpoint],
    elapsedMs:
      ((attack.initialRange - attack.motion.remainingRange) /
        attack.motion.speedPxPerSecond) *
      1_000,
    durationMs:
      (attack.initialRange / attack.motion.speedPxPerSecond) * 1_000,
  }));
}

function createProjectile(
  id: string,
  slotIndex: number,
  weaponType: "gatling" | "scatter",
  origin: AttackPoint,
  direction: AttackPoint,
  damage: number,
  speedPxPerSecond: number,
  range: number,
): ActiveProjectile {
  const motion = createMovingAttackState(
    id,
    origin,
    direction,
    speedPxPerSecond,
    range,
    2,
  );
  return {
    kind: "projectile",
    weaponType,
    id,
    slotIndex,
    source: origin,
    endpoint: getEndpoint(origin, motion.direction, range),
    initialRange: range,
    motion,
    damage,
  };
}

function createTeslaLink(
  previous: ActiveTeslaLink,
  sourceEnemy: CombatTarget,
  target: CombatTarget,
  hitTargetIds: readonly string[],
): ActiveTeslaLink {
  const source = { x: sourceEnemy.x, y: sourceEnemy.y };
  const endpoint = { x: target.x, y: target.y };
  const direction = getUnitAttackDirection(source, endpoint, 0);
  const range = Math.max(
    Math.hypot(endpoint.x - source.x, endpoint.y - source.y) +
      target.config.radius,
    target.config.radius,
  );
  const linkIndex = hitTargetIds.length - 1;
  const motion = createMovingAttackState(
    `${previous.id}-link-${linkIndex}`,
    source,
    direction,
    previous.motion.speedPxPerSecond,
    range,
    2,
  );
  return {
    ...previous,
    id: motion.id,
    source,
    endpoint,
    initialRange: range,
    motion,
    targetId: target.id,
    damage: previous.damage * previous.damageRetention,
    jumpsRemaining: previous.jumpsRemaining - 1,
    hitTargetIds,
  };
}

function findNextTeslaTarget(
  source: CombatTarget,
  targets: readonly CombatTarget[],
  hitTargetIds: readonly string[],
  jumpDistance: number,
): CombatTarget | null {
  const candidates = targets
    .filter((target) => target.health > 0 && !hitTargetIds.includes(target.id))
    .map((target) => ({
      target,
      distance: Math.hypot(target.x - source.x, target.y - source.y),
    }))
    .filter(({ distance }) => distance <= jumpDistance);
  const hasEnemyCandidate = candidates.some(
    ({ target }) => !isEclipseObeliskTarget(target),
  );
  const preferredCandidates = hasEnemyCandidate
    ? candidates.filter(({ target }) => !isEclipseObeliskTarget(target))
    : candidates;
  preferredCandidates.sort((left, right) => {
    if (left.distance !== right.distance) {
      return left.distance - right.distance;
    }
    return left.target.id < right.target.id
      ? -1
      : left.target.id > right.target.id
        ? 1
        : 0;
  });
  return preferredCandidates[0]?.target ?? null;
}

function applyAttackDamage(
  target: CombatTarget,
  damage: number,
  bastions: readonly Bastion[],
  targets: CombatTarget[],
  onTargetDefeated: (target: CombatTarget) => void,
): void {
  const { defeated } = applyWeaponDamage(
    target,
    damage,
    isEclipseObeliskTarget(target) ? [] : bastions,
  );
  if (!defeated) {
    return;
  }

  const targetIndex = targets.indexOf(target);
  if (targetIndex === -1) {
    return;
  }
  targets.splice(targetIndex, 1);
  onTargetDefeated(target);
}

function findLivingTarget(
  targets: readonly CombatTarget[],
  id: string,
): CombatTarget | null {
  return targets.find((target) => target.id === id && target.health > 0) ?? null;
}

function getLivingTargetBounds(
  bounds: readonly MovingEnemyBounds[],
  targets: readonly CombatTarget[],
): MovingEnemyBounds[] {
  const livingIds = new Set(
    targets.filter((target) => target.health > 0).map((target) => target.id),
  );
  return bounds.filter((bound) => livingIds.has(bound.id));
}

function getAttackEnd(
  attack: MovingAttackState,
  distance: number,
): AttackPoint {
  return {
    x: attack.position.x + attack.direction.x * distance,
    y: attack.position.y + attack.direction.y * distance,
  };
}

function getEndpoint(
  origin: AttackPoint,
  direction: AttackPoint,
  range: number,
): AttackPoint {
  return {
    x: origin.x + direction.x * range,
    y: origin.y + direction.y * range,
  };
}
