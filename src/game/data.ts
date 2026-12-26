export const TABLE_LENGTH = 5;
export const TABLE_WIDTH = 2.5;
export const BALL_RADIUS = 0.057;
export const POCKET_RADIUS = 0.145;

export type GameMode = "practice" | "ai" | "challenge";
export type Difficulty = "santai" | "pro" | "master";
export type Group = "solid" | "stripe";

export interface CueDefinition {
  id: string;
  name: string;
  price: number;
  power: number;
  accuracy: number;
  spin: number;
  description: string;
  colors: [string, string, string];
}

export interface TableDefinition {
  id: string;
  name: string;
  price: number;
  cloth: string;
  clothDark: string;
  speed: number;
  room: "lounge" | "wood" | "tournament" | "premium" | "royal";
  wood: string;
  accent: string;
  description: string;
}

export const CUES: CueDefinition[] = [
  {
    id: "starter",
    name: "Stick Istana",
    price: 0,
    power: 56,
    accuracy: 62,
    spin: 52,
    description: "Stick gratis yang seimbang untuk memulai perjalanan.",
    colors: ["#d7c2a1", "#5b321d", "#17120f"],
  },
  {
    id: "wood",
    name: "Jati Nusantara",
    price: 900,
    power: 68,
    accuracy: 70,
    spin: 63,
    description: "Kayu jati solid, ayunan stabil dan pantulan natural.",
    colors: ["#e0bd82", "#7a3e1f", "#2b1710"],
  },
  {
    id: "carbon",
    name: "Karbon Presisi",
    price: 2800,
    power: 80,
    accuracy: 87,
    spin: 80,
    description: "Shaft karbon ringan dengan getaran minimal.",
    colors: ["#d9e2e4", "#252c31", "#0e1113"],
  },
  {
    id: "gold",
    name: "Emas Maharaja",
    price: 6500,
    power: 91,
    accuracy: 90,
    spin: 89,
    description: "Aksen emas 24 karat dan pukulan bertenaga.",
    colors: ["#fff0a6", "#c18a24", "#3b240b"],
  },
  {
    id: "diamond",
    name: "Berlian Istana",
    price: 12000,
    power: 97,
    accuracy: 98,
    spin: 100,
    description: "Presisi tertinggi dengan kendali spin tanpa kompromi.",
    colors: ["#f3fdff", "#8dd6e7", "#243947"],
  },
];

export const TABLES: TableDefinition[] = [
  {
    id: "standard",
    name: "Meja Standar",
    price: 0,
    cloth: "#0b6cb4",
    clothDark: "#0a5d99",
    speed: 1,
    room: "lounge",
    wood: "#7a2e1d",
    accent: "#c5a268",
    description: "Kain biru cerah klasik di lounge biliar yang hangat.",
  },
  {
    id: "wood",
    name: "Meja Kayu Jati",
    price: 1100,
    cloth: "#315f42",
    clothDark: "#193b29",
    speed: 1.04,
    room: "wood",
    wood: "#6b351d",
    accent: "#d5ad70",
    description: "Ukiran jati, kain hijau lumut, dan ruangan kayu.",
  },
  {
    id: "tournament",
    name: "Meja Turnamen",
    price: 2400,
    cloth: "#126b78",
    clothDark: "#08414a",
    speed: 1.15,
    room: "tournament",
    wood: "#20282b",
    accent: "#a9c5c9",
    description: "Kain biru cepat dengan standar arena kompetisi.",
  },
  {
    id: "premium",
    name: "Meja Premium",
    price: 5000,
    cloth: "#702e40",
    clothDark: "#421b28",
    speed: 1.09,
    room: "premium",
    wood: "#321713",
    accent: "#d7ae68",
    description: "Kain burgundy lembut di ruang privat premium.",
  },
  {
    id: "gold",
    name: "Meja Emas Raja",
    price: 9000,
    cloth: "#aa7a20",
    clothDark: "#65450e",
    speed: 1.18,
    room: "royal",
    wood: "#24170e",
    accent: "#f2cf72",
    description: "Kain emas eksklusif dan ballroom kerajaan.",
  },
];

export interface MatchRecord {
  id: string;
  mode: GameMode;
  result: "win" | "loss" | "practice";
  title: string;
  detail: string;
  coins: number;
  score: number;
  at: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  coins: number;
  xp: number;
  level: number;
  score: number;
  wins: number;
  losses: number;
  ownedCues: string[];
  ownedTables: string[];
  selectedCue: string;
  selectedTable: string;
  highestChallenge: number;
  challengeStars: Record<string, number>;
  history: MatchRecord[];
}

export function createDefaultProfile(id: string): PlayerProfile {
  return {
    id,
    name: "Pemain Istana",
    coins: 1200,
    xp: 0,
    level: 1,
    score: 0,
    wins: 0,
    losses: 0,
    ownedCues: ["starter"],
    ownedTables: ["standard"],
    selectedCue: "starter",
    selectedTable: "standard",
    highestChallenge: 1,
    challengeStars: {},
    history: [],
  };
}

export function levelFromXp(xp: number) {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 180)) + 1);
}

export function xpForNextLevel(level: number) {
  return level * level * 180;
}

export function getCue(id: string) {
  return CUES.find((cue) => cue.id === id) ?? CUES[0];
}

export function getTable(id: string) {
  return TABLES.find((table) => table.id === id) ?? TABLES[0];
}

export interface BallSetup {
  number: number;
  x: number;
  z: number;
  role?: "target" | "blocker";
}

export type ChallengeObjective = "clear" | "sequence" | "bank";

export interface ChallengeDefinition {
  level: number;
  name: string;
  chapter: string;
  chapterIndex: number;
  objective: ChallengeObjective;
  description: string;
  shotLimit: number;
  targetCount: number;
  reward: number;
  balls: BallSetup[];
  cue: { x: number; z: number };
  par: number;
}

const CHALLENGE_NAMES = [
  "Pukulan Pertama", "Sudut Kanan", "Kantong Samping", "Garis Sempurna", "Dua Target",
  "Jarak Menengah", "Potongan Halus", "Kendali Tenaga", "Tiga Beruntun", "Ujian Dasar",
  "Lorong Jati", "Bola Penjaga", "Celah Kecil", "Jangan Tergesa", "Empat Sudut",
  "Rintangan Ganda", "Bidikan Turnamen", "Kain Cepat", "Lima Target", "Ujian Presisi",
  "Pantulan Perdana", "Dinding Dekat", "Bank Panjang", "Sudut Terbalik", "Satu Pantulan",
  "Jalur Berlian", "Pantul & Masuk", "Ruang Sempit", "Bank Sang Master", "Ujian Dinding",
  "Ikuti Nomor", "Satu Dua Tiga", "Urutan Ketat", "Langkah Terukur", "Empat Berurutan",
  "Jangan Salah Target", "Rantai Presisi", "Lima Berurutan", "Ritme Meja", "Ujian Urutan",
  "Gerbang Maharaja", "Enam Target", "Taktik Sang Raja", "Tanpa Ruang Salah", "Bank Kerajaan",
  "Urutan Berlian", "Meja Tanpa Ampun", "Presisi Tertinggi", "Sembilan Nyawa", "Penobatan Istana",
];

const CHAPTERS = [
  { name: " Akademi Dasar", description: "Pelajari arah, tenaga, dan sudut potong." },
  { name: "Galeri Presisi", description: "Target bertambah dan bola penjaga mempersempit jalur." },
  { name: "Sayap Pantulan", description: "Bola target wajib mengenai bantal sebelum masuk." },
  { name: "Menara Urutan", description: "Masukkan target sesuai nomor tanpa melompat." },
  { name: "Tahta Master", description: "Gabungan semua keterampilan dengan jatah pukulan ketat." },
];

function seeded(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const POCKET_LAYOUT = [
  { x: -2.48, z: -1.23 },
  { x: 0, z: -1.25 },
  { x: 2.48, z: -1.23 },
  { x: -2.48, z: 1.23 },
  { x: 0, z: 1.25 },
  { x: 2.48, z: 1.23 },
];

function targetNearPocket(pocketIndex: number, distance: number, lateral = 0) {
  const pocket = POCKET_LAYOUT[pocketIndex % POCKET_LAYOUT.length];
  const length = Math.hypot(pocket.x, pocket.z) || 1;
  const ix = pocket.x === 0 ? 0 : -pocket.x / length;
  const iz = -pocket.z / length;
  return {
    x: pocket.x + ix * distance + iz * lateral,
    z: pocket.z + iz * distance - ix * lateral,
  };
}

export function getChallenge(levelInput: number): ChallengeDefinition {
  const level = Math.min(50, Math.max(1, Math.floor(levelInput)));
  const chapterIndex = Math.floor((level - 1) / 10);
  const step = (level - 1) % 10;
  const random = seeded(level * 7919);
  let objective: ChallengeObjective = "clear";
  if (chapterIndex === 2) objective = "bank";
  if (chapterIndex === 3) objective = "sequence";
  if (chapterIndex === 4) objective = level % 5 === 0 ? "bank" : level % 2 === 0 ? "sequence" : "clear";

  let targetCount = chapterIndex === 0
    ? 1 + Math.floor(step / 4)
    : chapterIndex === 1
      ? 2 + Math.floor(step / 3)
      : objective === "bank"
        ? 1
        : Math.min(6, 2 + chapterIndex + Math.floor(step / 4));
  if (level === 1 || level === 2) targetCount = 1;

  const balls: BallSetup[] = [];
  if (level === 1) {
    balls.push({ number: 1, x: 1.12, z: 0.64, role: "target" });
  } else {
    for (let i = 0; i < targetCount; i += 1) {
      const pocketIndex = (level * 2 + i * 2 + (i % 2)) % 6;
      const distance = 0.52 + random() * (0.42 + chapterIndex * 0.07) + i * 0.045;
      const lateral = (random() - 0.5) * (0.18 + chapterIndex * 0.035);
      const point = targetNearPocket(pocketIndex, distance, lateral);
      balls.push({ number: i + 1, x: point.x, z: point.z, role: "target" });
    }
  }

  const blockerCount = chapterIndex === 0
    ? Math.floor(step / 5)
    : chapterIndex === 1
      ? 1 + Math.floor(step / 3)
      : chapterIndex === 2
        ? 1 + Math.floor(step / 4)
        : Math.min(5, 1 + Math.floor(step / 2));

  for (let i = 0; i < blockerCount; i += 1) {
    let x = 0;
    let z = 0;
    let attempts = 0;
    do {
      x = -0.65 + random() * 2.25;
      z = -0.9 + random() * 1.8;
      attempts += 1;
    } while (
      attempts < 30 &&
      balls.some((ball) => Math.hypot(ball.x - x, ball.z - z) < 0.24)
    );
    balls.push({ number: 9 + i, x, z, role: "blocker" });
  }

  const cue = level === 1
    ? { x: -0.63, z: 0.055 }
    : {
        x: -1.72 + random() * 0.35,
        z: (random() - 0.5) * (chapterIndex > 1 ? 1.2 : 0.55),
      };

  let shotLimit = targetCount + Math.max(1, 3 - chapterIndex);
  if (objective === "bank") shotLimit = chapterIndex === 4 ? 2 : Math.max(2, 4 - Math.floor(step / 4));
  if (objective === "sequence") shotLimit = targetCount + (step < 5 ? 2 : 1);
  if (chapterIndex === 4 && objective === "clear") shotLimit = targetCount + 1;
  if (level === 1) shotLimit = 3;

  const description = objective === "bank"
    ? `Masukkan bola ${targetCount > 1 ? "target" : "1"} setelah memantul dari bantal minimal satu kali.`
    : objective === "sequence"
      ? `Masukkan ${targetCount} bola target berurutan dari nomor 1 sampai ${targetCount}.`
      : `Bersihkan bola target nomor 1–${targetCount} sebelum jatah pukulan habis.`;

  return {
    level,
    name: CHALLENGE_NAMES[level - 1],
    chapter: CHAPTERS[chapterIndex].name.trim(),
    chapterIndex,
    objective,
    description,
    shotLimit,
    targetCount,
    reward: 90 + level * 12,
    balls,
    cue,
    par: objective === "bank" ? 1 : targetCount,
  };
}

export function createRack(): { balls: BallSetup[]; cue: { x: number; z: number } } {
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  const balls: BallSetup[] = [];
  let index = 0;
  const spacing = BALL_RADIUS * 2.035;
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column <= row; column += 1) {
      balls.push({
        number: order[index],
        x: 1.03 + row * spacing * 0.866,
        z: (column - row / 2) * spacing,
      });
      index += 1;
    }
  }
  return { balls, cue: { x: -1.68, z: 0 } };
}

export function ballGroup(number: number): Group | "cue" | "eight" {
  if (number === 0) return "cue";
  if (number === 8) return "eight";
  return number < 8 ? "solid" : "stripe";
}

export function calculateReward(mode: GameMode, won: boolean, challengeLevel = 1, difficulty: Difficulty = "pro", replay = false) {
  if (mode === "practice") return 0;
  if (!won) return mode === "ai" ? 35 : 0;
  if (mode === "challenge") {
    const base = getChallenge(challengeLevel).reward;
    return replay ? Math.max(20, Math.round(base * 0.22)) : base;
  }
  return difficulty === "master" ? 420 : difficulty === "pro" ? 280 : 180;
}
