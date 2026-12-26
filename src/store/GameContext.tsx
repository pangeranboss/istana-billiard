import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { CUES, TABLES, LEVELS } from '../data/gameData';

export type Screen = 'menu' | 'venues' | 'event' | 'minigame' | 'shop' | 'game' | 'leaderboard' | 'rewards';

export interface GameConfig {
  mode: 'practice' | 'vsAI' | 'event';
  venueId?: string;
  level?: number;
  botName: string;
  botAvatar: string;
  botSkill: number;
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
}

const DEFAULT_PLAYER: PlayerState = {
  name: 'Pangeran',
  level: 2,
  xp: 60,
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
  recordWin: (coins: number, xp: number) => void;
  recordLoss: (level?: number) => void;
  unlockNextLevel: (lvl: number) => void;
  claimDaily: () => boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  updateName: (n: string) => void;
}

const GameContext = createContext<GameContextType | null>(null);

function loadSave(): PlayerState {
  try {
    const raw = localStorage.getItem('istana-virtual-save-v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_PLAYER, ...parsed };
    }
  } catch {}
  return DEFAULT_PLAYER;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [player, setPlayer] = useState<PlayerState>(loadSave);
  const [screen, setScreen] = useState<Screen>('menu');
  const [gameConfig, setGameConfig] = useState<GameConfig | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try { localStorage.setItem('istana-virtual-save-v1', JSON.stringify(player)); } catch {}
  }, [player]);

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
    let ok = false;
    setPlayer(p => {
      if (p.ownedCues.includes(id)) { ok = true; return p; }
      if (p.level < cue.levelReq) { ok = false; return p; }
      if (p.coins < cue.price) { ok = false; return p; }
      ok = true;
      return { ...p, coins: p.coins - cue.price, ownedCues: [...p.ownedCues, id], selectedCue: id };
    });
    return ok;
  }, []);

  const selectCue = useCallback((id: string) => {
    setPlayer(p => (p.ownedCues.includes(id) ? { ...p, selectedCue: id } : p));
  }, []);

  const buyTable = useCallback((id: string) => {
    const t = TABLES.find(x => x.id === id);
    if (!t) return false;
    let ok = false;
    setPlayer(p => {
      if (p.ownedTables.includes(id)) { ok = true; return p; }
      if (p.coins < t.price) { ok = false; return p; }
      ok = true;
      return { ...p, coins: p.coins - t.price, ownedTables: [...p.ownedTables, id], selectedTable: id };
    });
    return ok;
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

  const recordWin = useCallback((coins: number, xp: number) => {
    setPlayer(p => {
      let xpV = p.xp + xp;
      let level = p.level;
      let xpNext = p.xpNext;
      while (xpV >= xpNext) { xpV -= xpNext; level += 1; xpNext = Math.round(xpNext * 1.35); }
      return { ...p, coins: p.coins + coins, xp: xpV, level, xpNext, wins: p.wins + 1, trophies: p.trophies + 1 };
    });
  }, []);

  const recordLoss = useCallback(() => {
    setPlayer(p => ({ ...p, losses: p.losses + 1 }));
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
    setPlayer(p => ({ ...p, name: n.slice(0, 14) || 'Pangeran' }));
  }, []);

  return (
    <GameContext.Provider value={{ player, screen, setScreen, gameConfig, startGame, addCoins, addCash, addXP, buyCue, selectCue, buyTable, selectTable, acceptTerms, recordWin, recordLoss, unlockNextLevel, claimDaily, toast, showToast, updateName }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
