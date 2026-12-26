import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players, type PlayerRow } from "@/db/schema";
import {
  CUES,
  TABLES,
  calculateReward,
  createDefaultProfile,
  levelFromXp,
  type Difficulty,
  type GameMode,
  type MatchRecord,
  type PlayerProfile,
} from "@/game/data";

export const dynamic = "force-dynamic";

function validId(id: unknown): id is string {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{8,80}$/.test(id);
}

function toProfile(row: PlayerRow): PlayerProfile {
  return {
    id: row.id,
    name: row.name,
    coins: row.coins,
    xp: row.xp,
    level: row.level,
    score: row.score,
    wins: row.wins,
    losses: row.losses,
    ownedCues: row.ownedCues ?? ["starter"],
    ownedTables: row.ownedTables ?? ["standard"],
    selectedCue: row.selectedCue,
    selectedTable: row.selectedTable,
    highestChallenge: row.highestChallenge,
    challengeStars: row.challengeStars ?? {},
    history: row.history ?? [],
  };
}

async function loadOrCreate(id: string) {
  if (!db) throw new Error("DATABASE_URL belum diatur");
  const existing = await db.select().from(players).where(eq(players.id, id)).limit(1);
  if (existing[0]) return existing[0];
  const profile = createDefaultProfile(id);
  await db.insert(players).values({
    id,
    name: profile.name,
    coins: profile.coins,
    ownedCues: profile.ownedCues,
    ownedTables: profile.ownedTables,
  }).onConflictDoNothing();
  const rows = await db.select().from(players).where(eq(players.id, id)).limit(1);
  return rows[0];
}

export async function GET(request: Request) {
  if (!db) return Response.json({ error: "Mode lokal: database belum diatur." }, { status: 503 });
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!validId(id)) return Response.json({ error: "ID pemain tidak valid." }, { status: 400 });
    const row = await loadOrCreate(id);
    if (!row) return Response.json({ error: "Profil gagal dibuat." }, { status: 500 });
    return Response.json({ profile: toProfile(row) });
  } catch (error) {
    console.error("Profile GET failed", error);
    return Response.json({ error: "Database belum dapat dihubungi." }, { status: 503 });
  }
}

interface ActionBody {
  id?: unknown;
  action?: unknown;
  kind?: unknown;
  itemId?: unknown;
  mode?: unknown;
  won?: unknown;
  challengeLevel?: unknown;
  difficulty?: unknown;
  scoreEarned?: unknown;
  stars?: unknown;
  title?: unknown;
  detail?: unknown;
  name?: unknown;
}

export async function POST(request: Request) {
  if (!db) return Response.json({ error: "Mode lokal: database belum diatur." }, { status: 503 });
  try {
    const body = await request.json() as ActionBody;
    if (!validId(body.id)) return Response.json({ error: "ID pemain tidak valid." }, { status: 400 });
    const row = await loadOrCreate(body.id);
    if (!row) return Response.json({ error: "Profil tidak ditemukan." }, { status: 404 });

    if (body.action === "purchase") {
      const kind = body.kind === "cue" ? "cue" : body.kind === "table" ? "table" : null;
      const item = kind === "cue"
        ? CUES.find((cue) => cue.id === body.itemId)
        : kind === "table"
          ? TABLES.find((table) => table.id === body.itemId)
          : null;
      if (!kind || !item) return Response.json({ error: "Item tidak dikenal." }, { status: 400 });
      const owned = kind === "cue" ? row.ownedCues : row.ownedTables;
      if (owned.includes(item.id)) return Response.json({ error: "Item sudah dimiliki." }, { status: 409 });
      if (row.coins < item.price) return Response.json({ error: "Koin belum cukup." }, { status: 400 });
      const updated = await db.update(players).set({
        coins: row.coins - item.price,
        ownedCues: kind === "cue" ? [...row.ownedCues, item.id] : row.ownedCues,
        ownedTables: kind === "table" ? [...row.ownedTables, item.id] : row.ownedTables,
        selectedCue: kind === "cue" ? item.id : row.selectedCue,
        selectedTable: kind === "table" ? item.id : row.selectedTable,
        updatedAt: new Date(),
      }).where(eq(players.id, row.id)).returning();
      return Response.json({ profile: toProfile(updated[0]), message: `${item.name} berhasil dibeli.` });
    }

    if (body.action === "equip") {
      const kind = body.kind === "cue" ? "cue" : body.kind === "table" ? "table" : null;
      if (!kind || typeof body.itemId !== "string") return Response.json({ error: "Item tidak valid." }, { status: 400 });
      const owned = kind === "cue" ? row.ownedCues : row.ownedTables;
      const exists = kind === "cue" ? CUES.some((item) => item.id === body.itemId) : TABLES.some((item) => item.id === body.itemId);
      if (!exists || !owned.includes(body.itemId)) return Response.json({ error: "Item belum dimiliki." }, { status: 400 });
      const updated = await db.update(players).set({
        selectedCue: kind === "cue" ? body.itemId : row.selectedCue,
        selectedTable: kind === "table" ? body.itemId : row.selectedTable,
        updatedAt: new Date(),
      }).where(eq(players.id, row.id)).returning();
      return Response.json({ profile: toProfile(updated[0]) });
    }

    if (body.action === "rename" && typeof body.name === "string") {
      const name = body.name.trim().slice(0, 24);
      if (name.length < 2) return Response.json({ error: "Nama terlalu pendek." }, { status: 400 });
      const updated = await db.update(players).set({ name, updatedAt: new Date() }).where(eq(players.id, row.id)).returning();
      return Response.json({ profile: toProfile(updated[0]) });
    }

    if (body.action === "result") {
      const mode: GameMode = body.mode === "ai" || body.mode === "challenge" ? body.mode : "practice";
      const won = body.won === true;
      const challengeLevel = Math.max(1, Math.min(50, Math.floor(Number(body.challengeLevel) || 1)));
      const difficulty: Difficulty = body.difficulty === "master" || body.difficulty === "santai" ? body.difficulty : "pro";
      const previousStars = row.challengeStars[String(challengeLevel)] ?? 0;
      const reward = calculateReward(mode, won, challengeLevel, difficulty, previousStars > 0);
      const scoreEarned = Math.max(0, Math.min(100000, Math.floor(Number(body.scoreEarned) || 0)));
      const xpEarned = mode === "practice"
        ? Math.min(50, Math.floor(scoreEarned / 100))
        : won
          ? 90 + (mode === "challenge" ? challengeLevel * 4 : difficulty === "master" ? 100 : 40)
          : 25;
      const stars = mode === "challenge" && won ? Math.max(previousStars, Math.max(1, Math.min(3, Math.floor(Number(body.stars) || 1)))) : previousStars;
      const challengeStars = mode === "challenge" && won
        ? { ...row.challengeStars, [String(challengeLevel)]: stars }
        : row.challengeStars;
      const historyItem: MatchRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        mode,
        result: mode === "practice" ? "practice" : won ? "win" : "loss",
        title: typeof body.title === "string" ? body.title.slice(0, 70) : mode === "ai" ? "Lawan Komputer" : `Tantangan ${challengeLevel}`,
        detail: typeof body.detail === "string" ? body.detail.slice(0, 120) : `${scoreEarned} poin`,
        coins: reward,
        score: scoreEarned,
        at: new Date().toISOString(),
      };
      const newXp = row.xp + xpEarned;
      const updated = await db.update(players).set({
        coins: row.coins + reward,
        xp: newXp,
        level: levelFromXp(newXp),
        score: row.score + scoreEarned,
        wins: row.wins + (mode !== "practice" && won ? 1 : 0),
        losses: row.losses + (mode !== "practice" && !won ? 1 : 0),
        highestChallenge: mode === "challenge" && won
          ? Math.max(row.highestChallenge, Math.min(50, challengeLevel + 1))
          : row.highestChallenge,
        challengeStars,
        history: [historyItem, ...row.history].slice(0, 30),
        updatedAt: new Date(),
      }).where(eq(players.id, row.id)).returning();
      return Response.json({ profile: toProfile(updated[0]), reward, xpEarned });
    }

    return Response.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (error) {
    console.error("Profile POST failed", error);
    return Response.json({ error: "Aksi gagal diproses." }, { status: 500 });
  }
}
