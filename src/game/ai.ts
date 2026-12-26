import { BALL_RADIUS, CUES, TABLE_LENGTH, TABLE_WIDTH, type Difficulty } from "./data";
import { PoolPhysics, type PhysicsBall, type ShotReport } from "./physics";

export interface AiShot {
  angle: number;
  power: number;
  spin: { x: number; y: number };
  target: number;
  pocket: number;
  bank: boolean;
}

interface Candidate extends AiShot {
  quality: number;
}

const POCKETS = [
  { x: -2.5, z: -1.25 },
  { x: 0, z: -1.27 },
  { x: 2.5, z: -1.25 },
  { x: -2.5, z: 1.25 },
  { x: 0, z: 1.27 },
  { x: 2.5, z: 1.25 },
];

function clearPath(engine: PoolPhysics, ax: number, az: number, bx: number, bz: number, ignored: number[]) {
  const dx = bx - ax;
  const dz = bz - az;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared < 0.0001) return true;
  for (const ball of engine.balls) {
    if (ball.pocketed || ignored.includes(ball.number)) continue;
    const projection = ((ball.x - ax) * dx + (ball.z - az) * dz) / lengthSquared;
    if (projection <= 0.025 || projection >= 0.985) continue;
    const closestX = ax + dx * projection;
    const closestZ = az + dz * projection;
    if (Math.hypot(ball.x - closestX, ball.z - closestZ) < BALL_RADIUS * 2.12) return false;
  }
  return true;
}

function makeCandidate(
  engine: PoolPhysics,
  white: PhysicsBall,
  target: PhysicsBall,
  pocketIndex: number,
  directionX: number,
  directionZ: number,
  bank: boolean,
): Candidate | null {
  const ghostX = target.x - directionX * BALL_RADIUS * 2;
  const ghostZ = target.z - directionZ * BALL_RADIUS * 2;
  const cueX = ghostX - white.x;
  const cueZ = ghostZ - white.z;
  const cueDistance = Math.hypot(cueX, cueZ);
  if (cueDistance < BALL_RADIUS * 2.05) return null;
  const cut = (cueX / cueDistance) * directionX + (cueZ / cueDistance) * directionZ;
  if (cut < (bank ? 0.34 : 0.16)) return null;
  if (!clearPath(engine, white.x, white.z, ghostX, ghostZ, [0, target.number])) return null;

  const pocket = POCKETS[pocketIndex];
  if (!bank && !clearPath(engine, target.x, target.z, pocket.x, pocket.z, [target.number])) return null;
  const targetDistance = Math.hypot(pocket.x - target.x, pocket.z - target.z);
  const quality = cut * 2.7 - cueDistance * 0.12 - targetDistance * 0.19 - (bank ? 0.85 : 0);
  const power = Math.min(0.94, Math.max(0.3, 0.29 + cueDistance * 0.105 + targetDistance * 0.12 + (bank ? 0.15 : 0)));
  return {
    angle: Math.atan2(cueZ, cueX),
    power,
    spin: { x: 0, y: cut > 0.86 ? -0.18 : 0.12 },
    target: target.number,
    pocket: pocketIndex,
    bank,
    quality,
  };
}

function bankCandidates(engine: PoolPhysics, white: PhysicsBall, target: PhysicsBall): Candidate[] {
  const candidates: Candidate[] = [];
  const xRail = TABLE_LENGTH / 2 - BALL_RADIUS;
  const zRail = TABLE_WIDTH / 2 - BALL_RADIUS;
  for (let pocketIndex = 0; pocketIndex < POCKETS.length; pocketIndex += 1) {
    const pocket = POCKETS[pocketIndex];
    const rails = [
      { axis: "x" as const, value: xRail },
      { axis: "x" as const, value: -xRail },
      { axis: "z" as const, value: zRail },
      { axis: "z" as const, value: -zRail },
    ];
    for (const rail of rails) {
      const virtual = rail.axis === "x"
        ? { x: rail.value * 2 - pocket.x, z: pocket.z }
        : { x: pocket.x, z: rail.value * 2 - pocket.z };
      const dx = virtual.x - target.x;
      const dz = virtual.z - target.z;
      const length = Math.hypot(dx, dz) || 1;
      const directionX = dx / length;
      const directionZ = dz / length;
      const time = rail.axis === "x"
        ? (rail.value - target.x) / (directionX || 0.00001)
        : (rail.value - target.z) / (directionZ || 0.00001);
      if (time <= 0.2 || time >= length - 0.1) continue;
      const hitX = target.x + directionX * time;
      const hitZ = target.z + directionZ * time;
      if (Math.abs(hitX) > xRail + 0.02 || Math.abs(hitZ) > zRail + 0.02) continue;
      if (!clearPath(engine, target.x, target.z, hitX, hitZ, [target.number])) continue;
      if (!clearPath(engine, hitX, hitZ, pocket.x, pocket.z, [target.number])) continue;
      const candidate = makeCandidate(engine, white, target, pocketIndex, directionX, directionZ, true);
      if (candidate) candidates.push(candidate);
    }
  }
  return candidates;
}

function simulate(engine: PoolPhysics, candidate: Candidate, difficulty: Difficulty) {
  const active = engine.balls.filter((ball) => !ball.pocketed || ball.number === 0);
  const white = engine.cueBall;
  if (!white) return { report: null as ShotReport | null, score: -100 };
  const simulation = new PoolPhysics();
  simulation.setup(
    active.filter((ball) => ball.number !== 0).map((ball) => ({
      number: ball.number,
      x: ball.x,
      z: ball.z,
      role: ball.role,
    })),
    { x: white.x, z: white.z },
    engine.tableSpeed,
  );
  let report: ShotReport | null = null;
  simulation.onRest = (result) => { report = result; };
  const cue = difficulty === "master" ? CUES[3] : CUES[2];
  simulation.shoot(candidate.angle, candidate.power, candidate.spin, cue, "ai");
  let frames = 0;
  while (simulation.shotActive && frames < 1500) {
    simulation.update(1 / 60);
    frames += 1;
  }
  const result = report as ShotReport | null;
  if (!result) return { report: null, score: -100 };
  let score = candidate.quality;
  if (result.pocketed.includes(candidate.target)) score += 12;
  if (result.cueScratch) score -= 15;
  if (result.firstHit !== candidate.target) score -= 4;
  score += result.pocketed.filter((number) => number !== 0 && number !== 8).length * 1.5;
  if (candidate.bank && (result.railHits[candidate.target] ?? 0) > 0) score += 1;
  return { report: result, score };
}

export function findAiShot(engine: PoolPhysics, legalNumbers: number[], difficulty: Difficulty): AiShot | null {
  const white = engine.cueBall;
  if (!white || white.pocketed) return null;
  const legal = new Set(legalNumbers);
  const targets = engine.balls.filter((ball) => !ball.pocketed && legal.has(ball.number));
  const candidates: Candidate[] = [];

  for (const target of targets) {
    for (let pocketIndex = 0; pocketIndex < POCKETS.length; pocketIndex += 1) {
      const pocket = POCKETS[pocketIndex];
      const dx = pocket.x - target.x;
      const dz = pocket.z - target.z;
      const length = Math.hypot(dx, dz) || 1;
      const candidate = makeCandidate(engine, white, target, pocketIndex, dx / length, dz / length, false);
      if (candidate) candidates.push(candidate);
    }
    if (difficulty !== "santai") candidates.push(...bankCandidates(engine, white, target));
  }

  candidates.sort((a, b) => b.quality - a.quality);
  let shortlist = candidates.slice(0, difficulty === "santai" ? 3 : 14);
  if (difficulty !== "santai" && shortlist.length > 0) {
    const tested = shortlist.slice(0, difficulty === "master" ? 5 : 3).map((candidate) => ({
      candidate,
      simulation: simulate(engine, candidate, difficulty),
    }));
    tested.sort((a, b) => b.simulation.score - a.simulation.score);
    const bestTested = tested[0]?.candidate;
    const untouched = shortlist.slice(difficulty === "master" ? 5 : 3);
    shortlist = bestTested ? [bestTested, ...untouched] : shortlist;
  }

  let chosen = shortlist[0];
  if (difficulty === "santai" && shortlist.length > 1 && Math.random() < 0.32) {
    chosen = shortlist[Math.floor(Math.random() * Math.min(3, shortlist.length))];
  }

  if (!chosen) {
    const target = targets.sort((a, b) =>
      Math.hypot(a.x - white.x, a.z - white.z) - Math.hypot(b.x - white.x, b.z - white.z),
    )[0];
    if (!target) return null;
    return {
      angle: Math.atan2(target.z - white.z, target.x - white.x),
      power: 0.55,
      spin: { x: 0, y: 0 },
      target: target.number,
      pocket: 0,
      bank: false,
    };
  }

  const error = difficulty === "master" ? 0.0025 : difficulty === "pro" ? 0.009 : 0.027;
  const positionSpin = difficulty === "master"
    ? { x: (Math.random() - 0.5) * 0.34, y: chosen.bank ? 0.1 : chosen.spin.y - 0.1 }
    : chosen.spin;
  return {
    ...chosen,
    angle: chosen.angle + (Math.random() * 2 - 1) * error,
    power: Math.min(1, Math.max(0.22, chosen.power + (Math.random() - 0.5) * (difficulty === "santai" ? 0.2 : 0.06))),
    spin: positionSpin,
  };
}
