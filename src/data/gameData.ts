export interface CueStats {
  kekuatan: number; // power 1-10
  membidik: number; // aim 1-10
  putar: number; // spin 1-10
  waktu: number; // time 1-10
}

export interface CueItem {
  id: string;
  name: string;
  tier: string;
  price: number;
  priceLabel: string;
  levelReq: number;
  stats: CueStats;
  gradient: string[];
  glow: string;
  desc: string;
}

export interface TableItem {
  id: string;
  name: string;
  price: number;
  priceLabel: string;
  felt: string;
  feltDark: string;
  feltLight: string;
  rail: string;
  desc: string;
}

export interface LevelInfo {
  level: number;
  botName: string;
  botAvatar: string;
  skill: number; // 0..1 aim error & strategy
  entry: number;
  reward: number;
  xp: number;
  tableId: string;
}

export const CUES: CueItem[] = [
  { id: 'kayu', name: 'Cue Kayu Klasik', tier: 'Standar', price: 0, priceLabel: 'GRATIS', levelReq: 1, stats: { kekuatan: 4, membidik: 4, putar: 3, waktu: 4 }, gradient: ['#c8955a', '#8a5a22'], glow: '#c8955a', desc: 'Stick awal yang setia untuk pemula istana.' },
  { id: 'biru', name: 'Cue Biru Istana', tier: 'Standar', price: 500, priceLabel: '500', levelReq: 1, stats: { kekuatan: 5, membidik: 5, putar: 4, waktu: 4 }, gradient: ['#3b82f6', '#0a2a7a'], glow: '#3b82f6', desc: 'Sentuhan biru royal dengan bidikan stabil.' },
  { id: 'naga', name: 'Cue Naga Merah', tier: 'Langka', price: 2500, priceLabel: '2.5K', levelReq: 2, stats: { kekuatan: 6, membidik: 5, putar: 5, waktu: 5 }, gradient: ['#ef4444', '#7f1d1d'], glow: '#ef4444', desc: 'Kekuatan naga untuk break yang meledak.' },
  { id: 'emas', name: 'Cue Emas Istana', tier: 'Langka', price: 10000, priceLabel: '10K', levelReq: 4, stats: { kekuatan: 6, membidik: 7, putar: 6, waktu: 6 }, gradient: ['#f5c518', '#8a6100'], glow: '#f5c518', desc: 'Kemewahan emas dengan garis bidik panjang.' },
  { id: 'zamrud', name: 'Cue Zamrud Sultan', tier: 'Epik', price: 50000, priceLabel: '50K', levelReq: 7, stats: { kekuatan: 7, membidik: 7, putar: 7, waktu: 7 }, gradient: ['#10b981', '#064e3b'], glow: '#10b981', desc: 'Zamrud berkilau, putaran bola luar biasa.' },
  { id: 'berlian', name: 'Cue Berlian Langit', tier: 'Epik', price: 150000, priceLabel: '150K', levelReq: 10, stats: { kekuatan: 8, membidik: 8, putar: 7, waktu: 8 }, gradient: ['#67e8f9', '#0e7490'], glow: '#67e8f9', desc: 'Sejernih berlian, presisi tingkat master.' },
  { id: 'phoenix', name: 'Cue Api Phoenix', tier: 'Legendaris', price: 500000, priceLabel: '500K', levelReq: 14, stats: { kekuatan: 9, membidik: 8, putar: 9, waktu: 8 }, gradient: ['#fb923c', '#9a3412'], glow: '#fb923c', desc: 'Api phoenix membakar setiap pertahanan lawan.' },
  { id: 'miliarder', name: 'Cue Miliarder', tier: 'Legendaris', price: 1000000, priceLabel: '1B', levelReq: 18, stats: { kekuatan: 9, membidik: 9, putar: 8, waktu: 7 }, gradient: ['#e879f9', '#701a75'], glow: '#e879f9', desc: 'Hanya untuk miliarder meja hijau.' },
  { id: 'multijuta', name: 'Cue Multijutawan', tier: 'Mitos', price: 5000000, priceLabel: '5M', levelReq: 24, stats: { kekuatan: 10, membidik: 9, putar: 9, waktu: 9 }, gradient: ['#f0abfc', '#a21caf'], glow: '#f0abfc', desc: 'Koleksi sultan dengan permata warna-warni.' },
  { id: 'triliun', name: 'Cue Triliuner Mahkota', tier: 'Mitos', price: 10000000, priceLabel: '1.000B', levelReq: 30, stats: { kekuatan: 10, membidik: 10, putar: 10, waktu: 10 }, gradient: ['#1e3a8a', '#f5c518'], glow: '#f5c518', desc: 'Mahkota tertinggi Istana Virtual. Sempurna.' },
];

export const TABLES: TableItem[] = [
  { id: 'biru', name: 'Meja Biru Istana', price: 0, priceLabel: 'GRATIS', felt: '#0f5bff', feltDark: '#082e86', feltLight: '#4d8dff', rail: 'wood', desc: 'Meja kebanggaan Istana Virtual.' },
  { id: 'marun', name: 'Meja Merah Marun', price: 1000, priceLabel: '1K', felt: '#b91c1c', feltDark: '#7f1d1d', feltLight: '#ef4444', rail: 'wood', desc: 'Hangat dan berani seperti sultan.' },
  { id: 'hijau', name: 'Meja Hijau Zamrud', price: 5000, priceLabel: '5K', felt: '#059669', feltDark: '#064e3b', feltLight: '#34d399', rail: 'wood', desc: 'Klasik turnamen dunia.' },
  { id: 'emas', name: 'Meja Emas Royal', price: 25000, priceLabel: '25K', felt: '#b8860b', feltDark: '#713f12', feltLight: '#fbbf24', rail: 'gold', desc: 'Kilau emas untuk para raja.' },
  { id: 'ungu', name: 'Meja Ungu Galaxy', price: 100000, priceLabel: '100K', felt: '#7c3aed', feltDark: '#4c1d95', feltLight: '#a78bfa', rail: 'dark', desc: 'Misteri galaksi di ujung stick.' },
  { id: 'obsidian', name: 'Meja Hitam Obsidian', price: 500000, priceLabel: '500K', felt: '#1f2937', feltDark: '#030712', feltLight: '#6b7280', rail: 'black', desc: 'Gelap, elegan, mematikan.' },
];

const BOT_NAMES = ['Komputer', 'Bima Sakti', 'Sinta Dewi', 'Gatot Kaca', 'Raden Mas', 'Nyai Roro', 'Jaka Tingkir', 'Dewi Fortuna', 'Pangeran Kodok', 'Raja Tega', 'Sultan Andara', 'Bos Besar', 'Master Cue', 'Si Jagoan', 'Kaisar Naga'];

const BOT_AVATARS = ['🤖', '🦁', '🦊', '🐯', '🐲', '👹', '🥷', '🤴', '👸', '🧙', '👽', '💀', '🔥', '⚡', '👑'];

export function buildLevels(): LevelInfo[] {
  const arr: LevelInfo[] = [];
  for (let i = 1; i <= 50; i++) {
    const tier = Math.floor((i - 1) / 10);
    const baseEntry = [50, 100, 250, 500, 1000][tier];
    const mult = 1 + ((i - 1) % 10) * 0.5;
    const entry = Math.round(baseEntry * mult);
    arr.push({
      level: i,
      botName: BOT_NAMES[i % BOT_NAMES.length],
      botAvatar: BOT_AVATARS[i % BOT_AVATARS.length],
      skill: Math.min(0.15 + i * 0.016, 0.95),
      entry,
      reward: entry * 2,
      xp: 40 + i * 8,
      tableId: TABLES[Math.min(tier, TABLES.length - 1)].id,
    });
  }
  return arr;
}
export const LEVELS = buildLevels();

export interface Venue {
  id: string;
  name: string;
  sub: string;
  entry: number;
  reward: number;
  color: string;
  online: number;
  trophyReq: number;
  desc: string;
}

export const VENUES: Venue[] = [
  { id: 'jakarta', name: 'JAKARTA', sub: 'Warung Pool', entry: 50, reward: 100, color: '#2563eb', online: 5946, trophyReq: 0, desc: 'Standar • Pilih Lubang untuk Bola 8' },
  { id: 'bandung', name: 'BANDUNG', sub: 'Cafe Dago', entry: 100, reward: 200, color: '#059669', online: 5212, trophyReq: 8, desc: 'Standar • Lawan lebih pintar' },
  { id: 'surabaya', name: 'SURABAYA', sub: 'Paviliun Pahlawan', entry: 250, reward: 500, color: '#7c3aed', online: 3204, trophyReq: 20, desc: 'Pro • Bidik presisi' },
  { id: 'bali', name: 'BALI', sub: 'Marina Bar', entry: 500, reward: 1000, color: '#db2777', online: 1876, trophyReq: 40, desc: 'Pro • Spin mematikan' },
  { id: 'istana', name: 'ISTANA', sub: 'All In Lounge', entry: 1000, reward: 2000, color: '#dc2626', online: 342, trophyReq: 100, desc: 'Gandakan koin Anda! • Master' },
];

export const LEADERBOARD = [
  { rank: 1, name: 'RajaIstana88', trophy: 15240, level: 42, avatar: '👑' },
  { rank: 2, name: 'SultanCue', trophy: 12890, level: 38, avatar: '🤴' },
  { rank: 3, name: 'DewiBilliard', trophy: 11450, level: 35, avatar: '👸' },
  { rank: 4, name: 'MasterSpin', trophy: 9820, level: 31, avatar: '🧙' },
  { rank: 5, name: 'JagoanPool', trophy: 8740, level: 28, avatar: '🔥' },
  { rank: 6, name: 'BosMejaHijau', trophy: 7650, level: 25, avatar: '💰' },
  { rank: 7, name: 'Pangeran', trophy: 4210, level: 2, avatar: '🤴', you: true },
  { rank: 8, name: 'NagaBonar', trophy: 3980, level: 19, avatar: '🐲' },
  { rank: 9, name: 'SiCepat', trophy: 3510, level: 17, avatar: '⚡' },
  { rank: 10, name: 'PemulaBerani', trophy: 2890, level: 12, avatar: '🌟' },
];

export const BALL_COLORS: Record<number, { base: string; dark: string; light: string; stripe: boolean; label: string }> = {
  0: { base: '#f8fafc', dark: '#cbd5e1', light: '#ffffff', stripe: false, label: '' },
  1: { base: '#facc15', dark: '#a16207', light: '#fef08a', stripe: false, label: '1' },
  2: { base: '#2563eb', dark: '#1e3a8a', light: '#93c5fd', stripe: false, label: '2' },
  3: { base: '#dc2626', dark: '#7f1d1d', light: '#fca5a5', stripe: false, label: '3' },
  4: { base: '#7c3aed', dark: '#4c1d95', light: '#c4b5fd', stripe: false, label: '4' },
  5: { base: '#f97316', dark: '#9a3412', light: '#fdba74', stripe: false, label: '5' },
  6: { base: '#16a34a', dark: '#14532d', light: '#86efac', stripe: false, label: '6' },
  7: { base: '#991b1b', dark: '#450a0a', light: '#f87171', stripe: false, label: '7' },
  8: { base: '#111111', dark: '#000000', light: '#525252', stripe: false, label: '8' },
  9: { base: '#facc15', dark: '#a16207', light: '#fef08a', stripe: true, label: '9' },
  10: { base: '#2563eb', dark: '#1e3a8a', light: '#93c5fd', stripe: true, label: '10' },
  11: { base: '#dc2626', dark: '#7f1d1d', light: '#fca5a5', stripe: true, label: '11' },
  12: { base: '#7c3aed', dark: '#4c1d95', light: '#c4b5fd', stripe: true, label: '12' },
  13: { base: '#f97316', dark: '#9a3412', light: '#fdba74', stripe: true, label: '13' },
  14: { base: '#16a34a', dark: '#14532d', light: '#86efac', stripe: true, label: '14' },
  15: { base: '#991b1b', dark: '#450a0a', light: '#f87171', stripe: true, label: '15' },
};

export function formatCoins(n: number): string {
  if (n >= 1000000000) return (n / 1000000000).toFixed(1).replace('.', ',') + 'B';
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.', ',') + 'M';
  return Math.round(n).toLocaleString('id-ID');
}
