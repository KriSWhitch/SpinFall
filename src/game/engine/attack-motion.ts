export interface AttackPoint {
  readonly x: number;
  readonly y: number;
}

export interface MovingAttackState {
  readonly id: string;
  readonly position: AttackPoint;
  readonly direction: AttackPoint;
  readonly speedPxPerSecond: number;
  readonly remainingRange: number;
  readonly radius: number;
}

export interface MovingEnemyBounds {
  readonly id: string;
  readonly previousPosition: AttackPoint;
  readonly currentPosition: AttackPoint;
  readonly radius: number;
}

export interface SweptAttackCollision {
  readonly targetId: string;
  readonly fraction: number;
  readonly distance: number;
  readonly position: AttackPoint;
}

export interface AttackMovementResult {
  readonly state: MovingAttackState | null;
  readonly collision: SweptAttackCollision | null;
  readonly traveledDistance: number;
}

export function createMovingAttackState(
  id: string,
  position: AttackPoint,
  direction: AttackPoint,
  speedPxPerSecond: number,
  range: number,
  radius = 0,
): MovingAttackState {
  if (!id.trim()) {
    throw new RangeError("Attack id must not be empty.");
  }
  validatePoint(position, "Attack position");
  validatePoint(direction, "Attack direction");
  if (
    !Number.isFinite(speedPxPerSecond) ||
    speedPxPerSecond <= 0 ||
    !Number.isFinite(range) ||
    range <= 0 ||
    !Number.isFinite(radius) ||
    radius < 0
  ) {
    throw new RangeError("Attack movement values must be finite and valid.");
  }

  const directionLength = Math.hypot(direction.x, direction.y);
  if (directionLength === 0) {
    throw new RangeError("Attack direction must not be zero.");
  }

  return {
    id,
    position: { ...position },
    direction: {
      x: direction.x / directionLength,
      y: direction.y / directionLength,
    },
    speedPxPerSecond,
    remainingRange: range,
    radius,
  };
}

export function findSweptAttackCollisions(
  start: AttackPoint,
  end: AttackPoint,
  attackRadius: number,
  enemies: readonly MovingEnemyBounds[],
): readonly SweptAttackCollision[] {
  validatePoint(start, "Attack start");
  validatePoint(end, "Attack end");
  if (!Number.isFinite(attackRadius) || attackRadius < 0) {
    throw new RangeError("Attack radius must be finite and non-negative.");
  }

  const attackDeltaX = end.x - start.x;
  const attackDeltaY = end.y - start.y;
  const attackDistance = Math.hypot(attackDeltaX, attackDeltaY);
  const collisions: SweptAttackCollision[] = [];

  for (const enemy of enemies) {
    validateEnemyBounds(enemy);
    const enemyDeltaX =
      enemy.currentPosition.x - enemy.previousPosition.x;
    const enemyDeltaY =
      enemy.currentPosition.y - enemy.previousPosition.y;
    const relativeStartX = start.x - enemy.previousPosition.x;
    const relativeStartY = start.y - enemy.previousPosition.y;
    const relativeDeltaX = attackDeltaX - enemyDeltaX;
    const relativeDeltaY = attackDeltaY - enemyDeltaY;
    const combinedRadius = attackRadius + enemy.radius;
    const collisionFraction = getFirstCircleIntersectionFraction(
      relativeStartX,
      relativeStartY,
      relativeDeltaX,
      relativeDeltaY,
      combinedRadius,
    );
    if (collisionFraction === null) {
      continue;
    }

    collisions.push({
      targetId: enemy.id,
      fraction: collisionFraction,
      distance: attackDistance * collisionFraction,
      position: {
        x: start.x + attackDeltaX * collisionFraction,
        y: start.y + attackDeltaY * collisionFraction,
      },
    });
  }

  return collisions.sort(compareCollisions);
}

export function advanceMovingAttack(
  attack: MovingAttackState,
  deltaMs: number,
  enemies: readonly MovingEnemyBounds[],
): AttackMovementResult {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError("Attack delta must be finite and non-negative.");
  }
  validateMovingAttack(attack);

  const requestedDistance = (attack.speedPxPerSecond * deltaMs) / 1_000;
  if (!Number.isFinite(requestedDistance)) {
    throw new RangeError("Attack travel distance must be finite.");
  }
  const traveledDistance = Math.min(requestedDistance, attack.remainingRange);
  const end = {
    x: attack.position.x + attack.direction.x * traveledDistance,
    y: attack.position.y + attack.direction.y * traveledDistance,
  };
  const collision = findSweptAttackCollisions(
    attack.position,
    end,
    attack.radius,
    enemies,
  )[0] ?? null;

  if (collision) {
    return {
      state: null,
      collision,
      traveledDistance: collision.distance,
    };
  }

  const remainingRange = attack.remainingRange - traveledDistance;
  return {
    state:
      remainingRange > 0
        ? { ...attack, position: end, remainingRange }
        : null,
    collision: null,
    traveledDistance,
  };
}

function getFirstCircleIntersectionFraction(
  relativeStartX: number,
  relativeStartY: number,
  relativeDeltaX: number,
  relativeDeltaY: number,
  combinedRadius: number,
): number | null {
  const radiusSquared = combinedRadius * combinedRadius;
  const startDistanceSquared =
    relativeStartX * relativeStartX + relativeStartY * relativeStartY;
  if (startDistanceSquared <= radiusSquared) {
    return 0;
  }

  const deltaSquared =
    relativeDeltaX * relativeDeltaX + relativeDeltaY * relativeDeltaY;
  if (deltaSquared === 0) {
    return null;
  }

  const linearTerm =
    2 *
    (relativeStartX * relativeDeltaX +
      relativeStartY * relativeDeltaY);
  const discriminant =
    linearTerm * linearTerm -
    4 * deltaSquared * (startDistanceSquared - radiusSquared);
  if (discriminant < 0) {
    return null;
  }

  const firstFraction =
    (-linearTerm - Math.sqrt(discriminant)) / (2 * deltaSquared);
  return firstFraction >= 0 && firstFraction <= 1 ? firstFraction : null;
}

function compareCollisions(
  left: SweptAttackCollision,
  right: SweptAttackCollision,
): number {
  if (left.fraction !== right.fraction) {
    return left.fraction - right.fraction;
  }
  if (left.targetId < right.targetId) {
    return -1;
  }
  if (left.targetId > right.targetId) {
    return 1;
  }
  return 0;
}

function validateMovingAttack(attack: MovingAttackState): void {
  if (
    !attack.id.trim() ||
    !Number.isFinite(attack.speedPxPerSecond) ||
    attack.speedPxPerSecond <= 0 ||
    !Number.isFinite(attack.remainingRange) ||
    attack.remainingRange <= 0 ||
    !Number.isFinite(attack.radius) ||
    attack.radius < 0
  ) {
    throw new RangeError("Attack movement state is invalid.");
  }
  validatePoint(attack.position, "Attack position");
  validatePoint(attack.direction, "Attack direction");
  const directionLength = Math.hypot(
    attack.direction.x,
    attack.direction.y,
  );
  if (!Number.isFinite(directionLength) || directionLength === 0) {
    throw new RangeError("Attack direction must be finite and non-zero.");
  }
}

function validateEnemyBounds(enemy: MovingEnemyBounds): void {
  if (!enemy.id.trim() || !Number.isFinite(enemy.radius) || enemy.radius <= 0) {
    throw new RangeError("Enemy bounds must have an id and positive radius.");
  }
  validatePoint(enemy.previousPosition, "Enemy previous position");
  validatePoint(enemy.currentPosition, "Enemy current position");
}

function validatePoint(point: AttackPoint, name: string): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError(`${name} must contain finite coordinates.`);
  }
}
