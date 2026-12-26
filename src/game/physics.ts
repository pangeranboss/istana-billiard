import {
  BALL_RADIUS,
  POCKET_RADIUS,
  TABLE_LENGTH,
  TABLE_WIDTH,
  type BallSetup,
  type CueDefinition,
} from "./data";

export interface PhysicsBall {
  number: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  pocketed: boolean;
  role?: "target" | "blocker";
  railHits: number;
  spinRoll: number;
  spinSide: number;
  spinDirX: number;
  spinDirZ: number;
  rotationX: number;
  rotationZ: number;
}

export interface ShotReport {
  pocketed: number[];
  railHits: Record<number, number>;
  firstHit: number | null;
  cueScratch: boolean;
  anyRailAfterContact: boolean;
  shooter: "player" | "ai" | "practice" | "challenge";
}

export interface AimPrediction {
  start: { x: number; z: number };
  end: { x: number; z: number };
  ghost: { x: number; z: number } | null;
  objectNumber: number | null;
  objectDirection: { x: number; z: number } | null;
}

export type SoundKind = "ball" | "rail" | "pocket" | "cue";

const POCKETS = [
  { x: -TABLE_LENGTH / 2, z: -TABLE_WIDTH / 2 },
  { x: 0, z: -TABLE_WIDTH / 2 - 0.015 },
  { x: TABLE_LENGTH / 2, z: -TABLE_WIDTH / 2 },
  { x: -TABLE_LENGTH / 2, z: TABLE_WIDTH / 2 },
  { x: 0, z: TABLE_WIDTH / 2 + 0.015 },
  { x: TABLE_LENGTH / 2, z: TABLE_WIDTH / 2 },
];

function emptyReport(shooter: ShotReport["shooter"] = "player"): ShotReport {
  return {
    pocketed: [],
    railHits: {},
    firstHit: null,
    cueScratch: false,
    anyRailAfterContact: false,
    shooter,
  };
}

export class PoolPhysics {
  balls: PhysicsBall[] = [];
  tableSpeed = 1;
  shotActive = false;
  lastShot: ShotReport = emptyReport();
  onRest: ((report: ShotReport) => void) | null = null;
  onSound: ((kind: SoundKind, intensity: number) => void) | null = null;
  onPocket: ((number: number) => void) | null = null;
  private accumulator = 0;
  private contactSpinApplied = false;

  setup(balls: BallSetup[], cue: { x: number; z: number }, tableSpeed = 1) {
    this.tableSpeed = tableSpeed;
    this.balls = [
      this.makeBall(0, cue.x, cue.z),
      ...balls.map((ball) => this.makeBall(ball.number, ball.x, ball.z, ball.role)),
    ];
    this.shotActive = false;
    this.accumulator = 0;
    this.lastShot = emptyReport();
    this.contactSpinApplied = false;
  }

  private makeBall(number: number, x: number, z: number, role?: "target" | "blocker"): PhysicsBall {
    return {
      number,
      x,
      z,
      vx: 0,
      vz: 0,
      pocketed: false,
      role,
      railHits: 0,
      spinRoll: 0,
      spinSide: 0,
      spinDirX: 1,
      spinDirZ: 0,
      rotationX: 0,
      rotationZ: 0,
    };
  }

  get cueBall() {
    return this.balls.find((ball) => ball.number === 0);
  }

  getBall(number: number) {
    return this.balls.find((ball) => ball.number === number);
  }

  isMoving() {
    return this.balls.some((ball) => !ball.pocketed && Math.hypot(ball.vx, ball.vz) > 0.018);
  }

  stopAll() {
    for (const ball of this.balls) {
      ball.vx = 0;
      ball.vz = 0;
      ball.spinRoll = 0;
      ball.spinSide = 0;
    }
    this.shotActive = false;
    this.accumulator = 0;
  }

  shoot(angle: number, powerInput: number, spin: { x: number; y: number }, cue: CueDefinition, shooter: ShotReport["shooter"] = "player") {
    const white = this.cueBall;
    if (!white || white.pocketed || this.isMoving()) return false;
    const power = Math.min(1, Math.max(0.06, powerInput));
    const accuracyNoise = ((100 - cue.accuracy) / 100) * 0.011 * (0.35 + power);
    const actualAngle = angle + (Math.random() * 2 - 1) * accuracyNoise;
    const directionX = Math.cos(actualAngle);
    const directionZ = Math.sin(actualAngle);
    const maximumSpeed = 5.05 + cue.power * 0.035;
    const speed = 0.8 + power * (maximumSpeed - 0.8);
    const spinControl = 0.65 + cue.spin / 100 * 0.65;

    white.vx = directionX * speed;
    white.vz = directionZ * speed;
    white.spinRoll = Math.max(-1, Math.min(1, spin.y)) * spinControl;
    white.spinSide = Math.max(-1, Math.min(1, spin.x)) * spinControl;
    white.spinDirX = directionX;
    white.spinDirZ = directionZ;
    white.railHits = 0;
    for (const ball of this.balls) ball.railHits = 0;

    this.lastShot = emptyReport(shooter);
    this.contactSpinApplied = false;
    this.shotActive = true;
    this.accumulator = 0;
    this.onSound?.("cue", power);
    return true;
  }

  update(delta: number) {
    const safeDelta = Math.min(0.05, Math.max(0, delta));
    this.accumulator += safeDelta;
    const fixedStep = 1 / 240;
    let iterations = 0;
    while (this.accumulator >= fixedStep && iterations < 16) {
      this.step(fixedStep);
      this.accumulator -= fixedStep;
      iterations += 1;
    }
    if (iterations === 16) this.accumulator = 0;

    if (this.shotActive && !this.isMoving()) {
      this.shotActive = false;
      for (const ball of this.balls) {
        ball.vx = 0;
        ball.vz = 0;
      }
      this.onRest?.(this.lastShot);
    }
  }

  private step(dt: number) {
    const active = this.balls.filter((ball) => !ball.pocketed);

    for (const ball of active) {
      const speed = Math.hypot(ball.vx, ball.vz);
      if (speed < 0.0001) continue;

      if (Math.abs(ball.spinRoll) > 0.005) {
        const followForce = ball.spinRoll * 0.52 * dt;
        ball.vx += ball.spinDirX * followForce;
        ball.vz += ball.spinDirZ * followForce;
        ball.spinRoll *= Math.exp(-1.25 * dt);
      }
      if (Math.abs(ball.spinSide) > 0.005) {
        const sideForce = ball.spinSide * speed * 0.033 * dt;
        ball.vx += -ball.spinDirZ * sideForce;
        ball.vz += ball.spinDirX * sideForce;
        ball.spinSide *= Math.exp(-0.72 * dt);
      }

      const updatedSpeed = Math.hypot(ball.vx, ball.vz);
      const deceleration = (0.47 + updatedSpeed * 0.038) / this.tableSpeed;
      const nextSpeed = Math.max(0, updatedSpeed - deceleration * dt);
      if (nextSpeed < 0.022) {
        ball.vx = 0;
        ball.vz = 0;
      } else if (updatedSpeed > 0) {
        ball.vx *= nextSpeed / updatedSpeed;
        ball.vz *= nextSpeed / updatedSpeed;
      }

      const moveX = ball.vx * dt;
      const moveZ = ball.vz * dt;
      ball.x += moveX;
      ball.z += moveZ;
      ball.rotationX += moveZ / BALL_RADIUS;
      ball.rotationZ -= moveX / BALL_RADIUS;

      if (this.checkPocket(ball)) continue;
      this.checkCushions(ball);
    }

    for (let i = 0; i < active.length; i += 1) {
      const a = active[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < active.length; j += 1) {
        const b = active[j];
        if (b.pocketed) continue;
        this.collideBalls(a, b);
      }
    }
  }

  private checkPocket(ball: PhysicsBall) {
    for (const pocket of POCKETS) {
      const distance = Math.hypot(ball.x - pocket.x, ball.z - pocket.z);
      const captureRadius = pocket.x === 0 ? POCKET_RADIUS * 0.92 : POCKET_RADIUS;
      if (distance < captureRadius) {
        ball.pocketed = true;
        ball.vx = 0;
        ball.vz = 0;
        if (this.shotActive) {
          this.lastShot.pocketed.push(ball.number);
          if (ball.number === 0) this.lastShot.cueScratch = true;
        }
        this.onPocket?.(ball.number);
        this.onSound?.("pocket", 0.8);
        return true;
      }
    }
    return false;
  }

  private checkCushions(ball: PhysicsBall) {
    const xLimit = TABLE_LENGTH / 2 - BALL_RADIUS;
    const zLimit = TABLE_WIDTH / 2 - BALL_RADIUS;
    const nearCorner = Math.abs(ball.x) > xLimit - 0.17 && Math.abs(ball.z) > zLimit - 0.17;
    const nearSide = Math.abs(ball.x) < 0.16;
    let hit = false;
    let impact = 0;

    if (Math.abs(ball.x) > xLimit && !(nearCorner || (Math.abs(ball.z) > zLimit - 0.12 && nearSide))) {
      impact = Math.abs(ball.vx);
      ball.x = Math.sign(ball.x) * xLimit;
      ball.vx = -ball.vx * 0.84;
      const tangentKick = ball.spinSide * impact * 0.055;
      ball.vz = ball.vz * 0.985 + Math.sign(ball.x) * tangentKick;
      ball.spinSide *= -0.55;
      hit = true;
    }
    if (Math.abs(ball.z) > zLimit && !((nearCorner) || (nearSide && Math.abs(ball.z) > zLimit - 0.13))) {
      impact = Math.abs(ball.vz);
      ball.z = Math.sign(ball.z) * zLimit;
      ball.vz = -ball.vz * 0.84;
      const tangentKick = ball.spinSide * impact * 0.055;
      ball.vx = ball.vx * 0.985 - Math.sign(ball.z) * tangentKick;
      ball.spinSide *= -0.55;
      hit = true;
    }

    if (hit && impact > 0.035) {
      ball.railHits += 1;
      if (this.shotActive) {
        this.lastShot.railHits[ball.number] = (this.lastShot.railHits[ball.number] ?? 0) + 1;
        if (this.lastShot.firstHit !== null) this.lastShot.anyRailAfterContact = true;
      }
      this.onSound?.("rail", Math.min(1, impact / 4));
    }
  }

  private collideBalls(a: PhysicsBall, b: PhysicsBall) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const minimum = BALL_RADIUS * 2;
    const distanceSquared = dx * dx + dz * dz;
    if (distanceSquared >= minimum * minimum) return;

    const distance = Math.sqrt(distanceSquared) || minimum * 0.5;
    const nx = distance > 0.0001 ? dx / distance : 1;
    const nz = distance > 0.0001 ? dz / distance : 0;
    const overlap = minimum - distance;
    a.x -= nx * overlap * 0.505;
    a.z -= nz * overlap * 0.505;
    b.x += nx * overlap * 0.505;
    b.z += nz * overlap * 0.505;

    const relativeNormal = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (relativeNormal >= 0) return;
    const impulse = -(1 + 0.965) * relativeNormal / 2;
    const impact = Math.abs(relativeNormal);
    a.vx -= impulse * nx;
    a.vz -= impulse * nz;
    b.vx += impulse * nx;
    b.vz += impulse * nz;

    const tangentX = -nz;
    const tangentZ = nx;
    const tangentRelative = (b.vx - a.vx) * tangentX + (b.vz - a.vz) * tangentZ;
    const frictionImpulse = Math.max(-impulse * 0.055, Math.min(impulse * 0.055, -tangentRelative * 0.06));
    a.vx -= frictionImpulse * tangentX;
    a.vz -= frictionImpulse * tangentZ;
    b.vx += frictionImpulse * tangentX;
    b.vz += frictionImpulse * tangentZ;

    let cue: PhysicsBall | null = null;
    let object: PhysicsBall | null = null;
    if (a.number === 0 && b.number !== 0) {
      cue = a;
      object = b;
    } else if (b.number === 0 && a.number !== 0) {
      cue = b;
      object = a;
    }

    if (cue && object && this.shotActive) {
      if (this.lastShot.firstHit === null) {
        this.lastShot.firstHit = object.number;
        if (!this.contactSpinApplied) {
          const spinPower = Math.min(4, impact);
          cue.vx += cue.spinDirX * cue.spinRoll * spinPower * 0.24;
          cue.vz += cue.spinDirZ * cue.spinRoll * spinPower * 0.24;
          cue.vx += -cue.spinDirZ * cue.spinSide * spinPower * 0.16;
          cue.vz += cue.spinDirX * cue.spinSide * spinPower * 0.16;
          object.vx += -cue.spinDirZ * cue.spinSide * spinPower * 0.035;
          object.vz += cue.spinDirX * cue.spinSide * spinPower * 0.035;
          cue.spinRoll *= 0.5;
          cue.spinSide *= 0.62;
          this.contactSpinApplied = true;
        }
      }
    }

    if (impact > 0.025) this.onSound?.("ball", Math.min(1, impact / 4.5));
  }

  canPlaceCue(x: number, z: number) {
    const margin = BALL_RADIUS * 1.4;
    if (Math.abs(x) > TABLE_LENGTH / 2 - margin || Math.abs(z) > TABLE_WIDTH / 2 - margin) return false;
    if (POCKETS.some((pocket) => Math.hypot(x - pocket.x, z - pocket.z) < POCKET_RADIUS * 1.25)) return false;
    return !this.balls.some((ball) =>
      ball.number !== 0 && !ball.pocketed && Math.hypot(x - ball.x, z - ball.z) < BALL_RADIUS * 2.12,
    );
  }

  placeCue(x: number, z: number) {
    if (!this.canPlaceCue(x, z)) return false;
    const white = this.cueBall;
    if (!white) return false;
    white.x = x;
    white.z = z;
    white.vx = 0;
    white.vz = 0;
    white.pocketed = false;
    white.spinRoll = 0;
    white.spinSide = 0;
    return true;
  }

  respawnCue() {
    const candidates = [
      { x: -1.68, z: 0 },
      { x: -1.5, z: 0.35 },
      { x: -1.5, z: -0.35 },
      { x: -1.1, z: 0 },
      { x: 0, z: 0 },
    ];
    for (const candidate of candidates) {
      if (this.placeCue(candidate.x, candidate.z)) return candidate;
    }
    for (let x = -2; x <= 2; x += 0.18) {
      for (let z = -0.9; z <= 0.9; z += 0.18) {
        if (this.placeCue(x, z)) return { x, z };
      }
    }
    return null;
  }

  predict(angle: number): AimPrediction | null {
    const white = this.cueBall;
    if (!white || white.pocketed) return null;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    let nearest = Number.POSITIVE_INFINITY;
    let objectNumber: number | null = null;

    for (const ball of this.balls) {
      if (ball.number === 0 || ball.pocketed) continue;
      const rx = ball.x - white.x;
      const rz = ball.z - white.z;
      const projection = rx * dx + rz * dz;
      if (projection <= 0) continue;
      const perpendicularSquared = rx * rx + rz * rz - projection * projection;
      const diameter = BALL_RADIUS * 2;
      if (perpendicularSquared > diameter * diameter) continue;
      const contact = projection - Math.sqrt(Math.max(0, diameter * diameter - perpendicularSquared));
      if (contact < nearest) {
        nearest = contact;
        objectNumber = ball.number;
      }
    }

    const xLimit = TABLE_LENGTH / 2 - BALL_RADIUS;
    const zLimit = TABLE_WIDTH / 2 - BALL_RADIUS;
    const wallTimes: number[] = [];
    if (dx > 0.0001) wallTimes.push((xLimit - white.x) / dx);
    if (dx < -0.0001) wallTimes.push((-xLimit - white.x) / dx);
    if (dz > 0.0001) wallTimes.push((zLimit - white.z) / dz);
    if (dz < -0.0001) wallTimes.push((-zLimit - white.z) / dz);
    const wall = Math.min(...wallTimes.filter((time) => time > 0));
    const distance = Math.max(0, Math.min(nearest, wall));
    const end = { x: white.x + dx * distance, z: white.z + dz * distance };

    if (objectNumber === null || nearest > wall) {
      return { start: { x: white.x, z: white.z }, end, ghost: null, objectNumber: null, objectDirection: null };
    }

    const object = this.getBall(objectNumber);
    if (!object) return null;
    const nx = object.x - end.x;
    const nz = object.z - end.z;
    const normalLength = Math.hypot(nx, nz) || 1;
    return {
      start: { x: white.x, z: white.z },
      end,
      ghost: end,
      objectNumber,
      objectDirection: { x: nx / normalLength, z: nz / normalLength },
    };
  }

  remainingNumbers(group?: "solid" | "stripe") {
    return this.balls
      .filter((ball) => {
        if (ball.number === 0 || ball.number === 8 || ball.pocketed) return false;
        if (group === "solid") return ball.number < 8;
        if (group === "stripe") return ball.number > 8;
        return true;
      })
      .map((ball) => ball.number);
  }
}
