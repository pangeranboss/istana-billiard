import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { CUES, TABLES, LEVELS } from '../data/gameData';
import { sendHeartbeat } from '../game/heartbeat';

export type Screen = 'menu' | 'venues' | 'event' | 'minigame' | 'shop' | 'game' | 'leaderboard' | 'rewards' | 'profile';

export interface GameConfig {
  mode: 'practice' | 'vsAI' | 'event';
  venueId?: string;
  level?: number;
  botName: string;
  botAvatar: string;
  botSkill: number;
  botLevel?: number;
  botCueId?: string;
  entry: number;
  reward: number;
  xpReward: number;
}

export interface PlayerState {
  name: string;
  level: number;
  xp: number;
  xpNext: number;
  coins: number;
  cash: number;
  trophies: number;
  wins: number;
  losses: number;
  ownedCues: string[];
  selectedCue: string;
  ownedTables: string[];
  selectedTable: string;
  unlockedLevel: number;
  acceptedTerms: boolean;
  lastDaily: string;
  avatar: string;
  profileEmoji: string;
  country: string;
  uniqueId: string;
  usernameRegistered: boolean;
  ballsPotted: number;
  totalCoinsWon: number;
  streak: number;
  bestStreak: number;
  vipPoints: number;
  tournamentsPlayed: number;
  tournamentsWon: number;
  venueWins: string[];
  claimedTrophyRewards: number[];
  supportReceived: number;
  supportSent: number;
}

const DEFAULT_PLAYER: PlayerState = {
  name: 'Pangeran',
  level: 1,
  xp: 0,
  xpNext: 200,
  coins: 1050,
  cash: 5,
  trophies: 4,
  wins: 4,
  losses: 0,
  ownedCues: ['kayu'],
  selectedCue: 'kayu',
  ownedTables: ['biru'],
  selectedTable: 'biru',
  unlockedLevel: 1,
  acceptedTerms: false,
  lastDaily: '',
  avatar: '',
  profileEmoji: '🤴',
  country: 'ID',
  uniqueId: '',
  usernameRegistered: false,
  ballsPotted: 0,
  totalCoinsWon: 0,
  streak: 0,
  bestStreak: 0,
  vipPoints: 0,
  tournamentsPlayed: 0,
  tournamentsWon: 0,
  venueWins: [],
  claimedTrophyRewards: [],
  supportReceived: 0,
  supportSent: 0,
};

interface GameContextType {
  player: PlayerState;
  screen: Screen;
  setScreen: (s: Screen) => void;
  gameConfig: GameConfig | null;
  startGame: (cfg: GameConfig) => void;
  addCoins: (n: number) => void;
  addCash: (n: number) => void;
  addXP: (n: number) => { leveled: boolean; newLevel: number };
  buyCue: (id: string) => boolean;
  selectCue: (id: string) => void;
  buyTable: (id: string) => boolean;
  selectTable: (id: string) => void;
  acceptTerms: () => void;
  recordWin: (coins: number, xp: number, opts?: { venueId?: string; tournament?: boolean }) => void;
  recordLoss: (opts?: { tournament?: boolean }) => void;
  addBallsPotted: (n: number) => void;
  updateProfile: (patch: Partial<Pick<PlayerState, 'avatar' | 'profileEmoji' | 'country'>>) => void;
  claimTrophyReward: (milestone: number, reward: number) => boolean;
  unlockNextLevel: (lvl: number) => void;
  claimDaily: () => boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  updateName: (n: string) => void;
  registerUsername: (n: string) => void;
}

const GameContext = createContext<GameContextType | null>(null);

function makeUniqueId(): string {
  const d = () => Math.floor(Math.random() * 10);
  const g = (n: number) => Array.from({ length: n }, d).join('');
  return `${g(3)}-${g(3)}-${g(3)}-${g(1)}`;
}

function loadSave(): PlayerState {
  try {
    const raw = localStorage.getItem('istana-virtual-save-v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_PLAYER, ...parsed };
      if (!merged.uniqueId) merged.uniqueId = makeUniqueId();
      return merged;
    }
  } catch {}
  return { ...DEFAULT_PLAYER, uniqueId: makeUniqueId() };
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<PlayerState>(loadSave);
  const [screen, setScreen] = useState<Screen>('menu');
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const playerRef = React.useRef(player);
  playerRef.current = player;

  useEffect(() => {
    try { localStorage.setItem('istana-virtual-save-v1', JSON.stringify(player)); } catch {}
  }, [player]);

  // Heartbeat panel admin: kirim saat daftar/terbuka lalu tiap 45 detik.
  // Gagal diam-diam, permainan tidak terganggu.
  useEffect(() => {
    if (!player.usernameRegistered) return;
    sendHeartbeat(playerRef.current);
    const t = setInterval(() => { sendHeartbeat(playerRef.current); }, 45000);
    const onVisible = () => { if (!document.hidden) sendHeartbeat(playerRef.current); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [player.usernameRegistered]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const addCoins = useCallback((n: number) => {
    setPlayer(p => ({ ...p, coins: Math.max(0, p.coins + n) }));
  }, []);
  const addCash = useCallback((n: number) => {
    setPlayer(p => ({ ...p, cash: Math.max(0, p.cash + n) }));
  }, []);

  const addXP = useCallback((n: number) => {
    let leveled = false;
    let newLevel = 0;
    setPlayer(p => {
      let xp = p.xp + n;
      let level = p.level;
      let xpNext = p.xpNext;
      while (xp >= xpNext) {
        xp -= xpNext;
        level += 1;
        xpNext = Math.round(xpNext * 1.35);
        leveled = true;
        newLevel = level;
      }
      return { ...p, xp, level, xpNext };
    });
    return { leveled, newLevel };
  }, []);

  const buyCue = useCallback((id: string) => {
    const cue = CUES.find(c => c.id === id);
    if (!cue) return false;
    const p = playerRef.current;
    if (p.ownedCues.includes(id)) {
      // Sudah dimiliki: hanya pakai, saldo tidak dipotong lagi.
      const next = { ...p, selectedCue: id };
      playerRef.current = next;
      setPlayer(next);
      return true;
    }
    if (p.level < cue.levelReq || p.coins < cue.price) return false;
    const next = { ...p, coins: p.coins - cue.price, ownedCues: [...p.ownedCues, id], selectedCue: id };
    playerRef.current = next;
    setPlayer(next);
    return true;
  }, []);

  const selectCue = useCallback((id: string) => {
    setPlayer(p => (p.ownedCues.includes(id) ? { ...p, selectedCue: id } : p));
  }, []);

  const buyTable = useCallback((id: string) => {
    const t = TABLES.find(x => x.id === id);
    if (!t) return false;
    const p = playerRef.current;
    if (p.ownedTables.includes(id)) {
      const next = { ...p, selectedTable: id };
      playerRef.current = next;
      setPlayer(next);
      return true;
    }
    if (p.coins < t.price) return false;
    const next = { ...p, coins: p.coins - t.price, ownedTables: [...p.ownedTables, id], selectedTable: id };
    playerRef.current = next;
    setPlayer(next);
    return true;
  }, []);

  const selectTable = useCallback((id: string) => {
    setPlayer(p => (p.ownedTables.includes(id) ? { ...p, selectedTable: id } : p));
  }, []);

  const acceptTerms = useCallback(() => {
    setPlayer(p => ({ ...p, acceptedTerms: true }));
  }, []);

  const startGame = useCallback((cfg: GameConfig) => {
    if (cfg.mode !== 'practice' && cfg.entry > 0) {
      // deduct entry - check funds in caller, but deduct here
      setPlayer(p => ({ ...p, coins: Math.max(0, p.coins - cfg.entry) }));
    }
    setGameConfig(cfg);
    setScreen('game');
  }, []);

  const recordWin = useCallback((coins: number, xp: number, opts?: { venueId?: string; tournament?: boolean }) => {
    setPlayer(p => {
      let xpV = p.xp + xp;
      let level = p.level;
      let xpNext = p.xpNext;
      while (xpV >= xpNext) { xpV -= xpNext; level += 1; xpNext = Math.round(xpNext * 1.35); }
      const streak = p.streak + 1;
      return {
        ...p, coins: p.coins + coins, xp: xpV, level, xpNext,
        wins: p.wins + 1, trophies: p.trophies + 1,
        totalCoinsWon: p.totalCoinsWon + Math.max(0, coins),
        streak, bestStreak: Math.max(p.bestStreak, streak),
        vipPoints: p.vipPoints + 10,
        tournamentsPlayed: p.tournamentsPlayed + (opts?.tournament ? 1 : 0),
        tournamentsWon: p.tournamentsWon + (opts?.tournament ? 1 : 0),
        venueWins: opts?.venueId && !p.venueWins.includes(opts.venueId) ? [...p.venueWins, opts.venueId] : p.venueWins,
      };
    });
  }, []);

  const recordLoss = useCallback((opts?: { tournament?: boolean }) => {
    setPlayer(p => ({
      ...p, losses: p.losses + 1, streak: 0, vipPoints: p.vipPoints + 2,
      tournamentsPlayed: p.tournamentsPlayed + (opts?.tournament ? 1 : 0),
    }));
  }, []);

  const addBallsPotted = useCallback((n: number) => {
    if (n <= 0) return;
    setPlayer(p => ({ ...p, ballsPotted: p.ballsPotted + n }));
  }, []);

  const updateProfile = useCallback((patch: Partial<Pick<PlayerState, 'avatar' | 'profileEmoji' | 'country'>>) => {
    setPlayer(p => ({ ...p, ...patch }));
  }, []);

  const claimTrophyReward = useCallback((milestone: number, reward: number) => {
    let ok = false;
    setPlayer(p => {
      if (p.trophies < milestone || p.claimedTrophyRewards.includes(milestone)) return p;
      ok = true;
      return { ...p, coins: p.coins + reward, claimedTrophyRewards: [...p.claimedTrophyRewards, milestone] };
    });
    return ok;
  }, []);

  const unlockNextLevel = useCallback((lvl: number) => {
    setPlayer(p => ({ ...p, unlockedLevel: Math.max(p.unlockedLevel, Math.min(lvl + 1, LEVELS.length)) }));
  }, []);

  const claimDaily = useCallback(() => {
    const today = new Date().toDateString();
    let ok = false;
    setPlayer(p => {
      if (p.lastDaily === today) { ok = false; return p; }
      ok = true;
      return { ...p, lastDaily: today, coins: p.coins + 500, cash: p.cash + 1 };
    });
    return ok;
  }, []);

  const updateName = useCallback((n: string) => {
    const clean = n.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
    if (clean.length < 3) return;
    setPlayer(p => ({ ...p, name: clean, usernameRegistered: true }));
  }, []);

  const registerUsername = useCallback((n: string) => {
    const clean = n.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
    if (clean.length < 3) return;
    setPlayer(p => ({ ...p, name: clean, usernameRegistered: true }));
  }, []);

  return (
    <GameContext.Provider value={{ player, screen, setScreen, gameConfig, startGame, addCoins, addCash, addXP, buyCue, selectCue, buyTable, selectTable, acceptTerms, recordWin, recordLoss, addBallsPotted, updateProfile, claimTrophyReward, unlockNextLevel, claimDaily, toast, showToast, updateName, registerUsername }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
