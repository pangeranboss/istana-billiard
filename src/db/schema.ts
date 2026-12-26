import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { MatchRecord } from "@/game/data";

export const players = pgTable("players", {
  id: text("id").primaryKey(),
  name: text("name").notNull().default("Pemain Istana"),
  coins: integer("coins").notNull().default(1200),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  score: integer("score").notNull().default(0),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  ownedCues: jsonb("owned_cues").$type<string[]>().notNull().default(["starter"]),
  ownedTables: jsonb("owned_tables").$type<string[]>().notNull().default(["standard"]),
  selectedCue: text("selected_cue").notNull().default("starter"),
  selectedTable: text("selected_table").notNull().default("standard"),
  highestChallenge: integer("highest_challenge").notNull().default(1),
  challengeStars: jsonb("challenge_stars").$type<Record<string, number>>().notNull().default({}),
  history: jsonb("history").$type<MatchRecord[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PlayerRow = typeof players.$inferSelect;
