"use client";

import {
  BookOpen,
  Check,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Coins,
  Crown,
  Diamond,
  Gamepad2,
  History,
  LockKeyhole,
  Medal,
  Menu,
  MousePointer2,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GameTable, { type GameResultPayload } from "./GameTable";
import { BilliardAudio } from "@/game/audio";
import {
  CUES,
  TABLES,
  calculateReward,
  createDefaultProfile,
  getChallenge,
  getCue,
  getTable,
  levelFromXp,
  xpForNextLevel,
  type GameMode,
  type MatchRecord,
  type PlayerProfile,
  type TableDefinition,
} from "@/game/data";

type Panel = "menu" | "cues" | "tables" | "levels" | "history" | "help" | null;
type ShopKind = "cue" | "table";

interface Session {
  mode: GameMode;
  level: number;
  key: number;
}

const CHAPTER_LABELS = ["Akademi", "Presisi", "Pantulan", "Urutan", "Master"];

function formatCoins(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  } catch {
    return "Baru saja";
  }
}

function Modal({ title, eyebrow, children, onClose, wide = false, variant = "" }: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
  variant?: string;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);
  return (
    <div className={`modal-backdrop ${variant}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className={`modal-panel ${wide ? "wide" : ""} ${variant}`}>
        <div className="modal-heading">
          <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
          <button className="close-button" onClick={onClose} aria-label="Tutup"><X size={20} /></button>
        </div>
        <div className="modal-content">{children}</div>
      </div>
    </div>
  );
}

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="item-stat"><span>{label}</span><div><i style={{ width: `${value}%` }} /></div><b>{value}</b></div>
  );
}

export default function IstanaVirtual() {
  const audio = useMemo(() => new BilliardAudio(), []);
  const [profile, setProfile] = useState<PlayerProfile>(() => createDefaultProfile("memuat_profil_istana"));
  const profileRef = useRef(profile);
  const [panel, setPanel] = useState<Panel>("menu");
  const [session, setSession] = useState<Session>({ mode: "practice", level: 1, key: 1 });
  const [difficulty, setDifficulty] = useState<"santai" | "pro" | "master">("pro");
  const [sound, setSound] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"loading" | "online" | "local">("loading");
  const [toast, setToast] = useState("");
  const [busyItem, setBusyItem] = useState("");
  const [chapterTab, setChapterTab] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  }, []);

  const commitProfile = useCallback((nextOrUpdater: PlayerProfile | ((previous: PlayerProfile) => PlayerProfile)) => {
    setProfile((previous) => {
      const next = typeof nextOrUpdater === "function" ? nextOrUpdater(previous) : nextOrUpdater;
      profileRef.current = next;
      try {
        localStorage.setItem(`istana_profile_${next.id}`, JSON.stringify(next));
      } catch {
        // Penyimpanan lokal dapat dinonaktifkan browser; database tetap menjadi sumber utama.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      let id = localStorage.getItem("istana_player_id");
      if (!id || !/^[a-zA-Z0-9_-]{8,80}$/.test(id)) {
        id = `istana_${typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
        localStorage.setItem("istana_player_id", id);
      }
      try {
        const cached = localStorage.getItem(`istana_profile_${id}`);
        if (cached && !cancelled) {
          const parsed = JSON.parse(cached) as PlayerProfile;
          if (parsed.id === id) {
            profileRef.current = parsed;
            setProfile(parsed);
          }
        }
      } catch {
        // Cache rusak cukup diabaikan.
      }
      try {
        const response = await fetch(`/api/profile?id=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Profil server tidak tersedia");
        const data = await response.json() as { profile: PlayerProfile };
        if (!cancelled) {
          commitProfile(data.profile);
          setSyncStatus("online");
        }
      } catch {
        if (!cancelled) {
          if (profileRef.current.id !== id) commitProfile(createDefaultProfile(id));
          setSyncStatus("local");
        }
      }
    };
    void boot();
    return () => { cancelled = true; };
  }, [commitProfile]);

  useEffect(() => {
    audio.setEnabled(sound);
  }, [audio, sound]);

  const startGame = useCallback((mode: GameMode, level = 1) => {
    audio.unlock();
    setSession((previous) => ({ mode, level, key: previous.key + 1 }));
    setPanel(null);
    if (mode === "challenge") setChapterTab(Math.floor((level - 1) / 10));
  }, [audio]);

  const purchaseOrEquip = async (kind: ShopKind, itemId: string) => {
    const current = profileRef.current;
    const collection = kind === "cue" ? CUES : TABLES;
    const item = collection.find((entry) => entry.id === itemId);
    if (!item) return;
    const ownedList = kind === "cue" ? current.ownedCues : current.ownedTables;
    const owned = ownedList.includes(itemId);
    if (!owned && current.coins < item.price) {
      showToast(`Koin kurang ${formatCoins(item.price - current.coins)}. Menangkan pertandingan untuk mengumpulkannya.`);
      return;
    }
    setBusyItem(`${kind}-${itemId}`);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id, action: owned ? "equip" : "purchase", kind, itemId }),
      });
      const data = await response.json() as { profile?: PlayerProfile; error?: string; message?: string };
      if (!response.ok || !data.profile) {
        if (response.status < 500 && response.status !== 503) throw new Error(data.error || "Transaksi gagal");
        throw new Error("OFFLINE");
      }
      commitProfile(data.profile);
      setSyncStatus("online");
      showToast(owned ? `${item.name} dipasang.` : `${item.name} berhasil dibeli dan dipasang.`);
    } catch (error) {
      if (error instanceof Error && error.message !== "OFFLINE" && !error.message.includes("fetch")) {
        showToast(error.message);
      } else {
        commitProfile((previous) => {
          const previousOwned = kind === "cue" ? previous.ownedCues : previous.ownedTables;
          const nowOwned = previousOwned.includes(itemId);
          if (!nowOwned && previous.coins < item.price) return previous;
          return {
            ...previous,
            coins: nowOwned ? previous.coins : previous.coins - item.price,
            ownedCues: kind === "cue" && !nowOwned ? [...previous.ownedCues, itemId] : previous.ownedCues,
            ownedTables: kind === "table" && !nowOwned ? [...previous.ownedTables, itemId] : previous.ownedTables,
            selectedCue: kind === "cue" ? itemId : previous.selectedCue,
            selectedTable: kind === "table" ? itemId : previous.selectedTable,
          };
        });
        setSyncStatus("local");
        showToast(`${item.name} ${owned ? "dipasang" : "dibeli"} · tersimpan lokal.`);
      }
    } finally {
      setBusyItem("");
    }
  };

  const recordResult = useCallback(async (result: GameResultPayload) => {
    const current = profileRef.current;
    const previousStars = current.challengeStars[String(result.challengeLevel)] ?? 0;
    const replay = previousStars > 0;
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id, action: "result", ...result }),
      });
      const data = await response.json() as { profile?: PlayerProfile; reward?: number; xpEarned?: number };
      if (!response.ok || !data.profile) throw new Error("OFFLINE");
      commitProfile(data.profile);
      setSyncStatus("online");
      showToast(result.won ? `+${formatCoins(data.reward ?? 0)} koin · +${data.xpEarned ?? 0} XP` : `Pertandingan dicatat · +${data.xpEarned ?? 0} XP`);
    } catch {
      commitProfile((previous) => {
        const oldStars = previous.challengeStars[String(result.challengeLevel)] ?? 0;
        const reward = calculateReward(result.mode, result.won, result.challengeLevel, result.difficulty, oldStars > 0);
        const xpEarned = result.mode === "practice"
          ? Math.min(50, Math.floor(result.scoreEarned / 100))
          : result.won
            ? 90 + (result.mode === "challenge" ? result.challengeLevel * 4 : result.difficulty === "master" ? 100 : 40)
            : 25;
        const historyItem: MatchRecord = {
          id: `${Date.now()}-local`,
          mode: result.mode,
          result: result.mode === "practice" ? "practice" : result.won ? "win" : "loss",
          title: result.title,
          detail: result.detail,
          coins: reward,
          score: result.scoreEarned,
          at: new Date().toISOString(),
        };
        const newXp = previous.xp + xpEarned;
        return {
          ...previous,
          coins: previous.coins + reward,
          xp: newXp,
          level: levelFromXp(newXp),
          score: previous.score + result.scoreEarned,
          wins: previous.wins + (result.mode !== "practice" && result.won ? 1 : 0),
          losses: previous.losses + (result.mode !== "practice" && !result.won ? 1 : 0),
          highestChallenge: result.mode === "challenge" && result.won
            ? Math.max(previous.highestChallenge, Math.min(50, result.challengeLevel + 1))
            : previous.highestChallenge,
          challengeStars: result.mode === "challenge" && result.won
            ? { ...previous.challengeStars, [String(result.challengeLevel)]: Math.max(oldStars, result.stars) }
            : previous.challengeStars,
          history: [historyItem, ...previous.history].slice(0, 30),
        };
      });
      setSyncStatus("local");
      showToast("Hasil tersimpan lokal; sinkronisasi server sedang tidak tersedia.");
    }
  }, [commitProfile, showToast]);

  const selectedCue = getCue(profile.selectedCue);
  const selectedTable = getTable(profile.selectedTable);
  const totalStars = Object.values(profile.challengeStars).reduce((sum, stars) => sum + stars, 0);
  const nextLevelXp = xpForNextLevel(profile.level);
  const previousLevelXp = (profile.level - 1) * (profile.level - 1) * 180;
  const levelProgress = Math.max(0, Math.min(100, (profile.xp - previousLevelXp) / Math.max(1, nextLevelXp - previousLevelXp) * 100));
  const winRate = profile.wins + profile.losses > 0 ? Math.round(profile.wins / (profile.wins + profile.losses) * 100) : 0;

  return (
    <main className={`istana-app room-${selectedTable.room}`}>
      <header className="app-header">
        <button className="brand" onClick={() => setPanel("menu")} aria-label="Buka menu utama">
          <span className="brand-mark"><Crown size={24} /></span>
          <span><b>ISTANA VIRTUAL</b><small>PREMIUM BILLIARD CLUB</small></span>
        </button>
        <div className="header-stats">
          <div className="player-level" title={`${profile.xp} XP`}>
            <span className="level-medallion">{profile.level}</span>
            <div><small>LEVEL PEMAIN</small><div className="xp-track"><i style={{ width: `${levelProgress}%` }} /></div></div>
          </div>
          <div className="header-stat score-stat"><Trophy size={16} /><span><small>SKOR</small><b>{formatCoins(profile.score)}</b></span></div>
          <div className="header-stat coin-stat"><Coins size={17} /><span><small>KOIN</small><b>{formatCoins(profile.coins)}</b></span></div>
        </div>
        <nav className="header-actions" aria-label="Menu permainan">
          <button onClick={() => setPanel("cues")}><ShoppingBag size={17} /><span>Stick</span></button>
          <button onClick={() => setPanel("tables")}><Diamond size={17} /><span>Meja</span></button>
          <button onClick={() => setPanel("history")}><History size={17} /><span>Riwayat</span></button>
          <button onClick={() => {
            setSound((enabled) => !enabled);
            if (!sound) audio.unlock();
          }} aria-label={sound ? "Matikan suara" : "Nyalakan suara"}>{sound ? <Volume2 size={18} /> : <VolumeX size={18} />}</button>
          <button onClick={() => setPanel("menu")} aria-label="Menu"><Menu size={19} /></button>
        </nav>
      </header>

      <div className="sync-line">
        <span className={`sync-dot ${syncStatus}`} />
        {syncStatus === "online" ? "Progres tersimpan di server" : syncStatus === "local" ? "Mode lokal · progres tersimpan di perangkat" : "Memuat profil pemain…"}
        <span className="selected-equipment">{selectedCue.name} · {selectedTable.name}</span>
      </div>

      <GameTable
        key={session.key}
        mode={session.mode}
        challengeLevel={session.level}
        difficulty={difficulty}
        cue={selectedCue}
        table={selectedTable}
        audio={audio}
        paused={panel !== null}
        previousStars={profile.challengeStars[String(session.level)] ?? 0}
        onResult={recordResult}
        onRestart={() => startGame(session.mode, session.level)}
        onNextChallenge={() => startGame("challenge", Math.min(50, session.level + 1))}
        onExit={() => setPanel("menu")}
        onOpenHelp={() => setPanel("help")}
      />

      <footer className="app-footer">
        <span><MousePointer2 size={13} /> Mouse / sentuh untuk bidik</span>
        <span>← → arah · ↑ ↓ tenaga · Spasi pukul</span>
        <span>Fisika real-time · 8-ball · 50 tantangan</span>
      </footer>

      {panel === "menu" && (
        <Modal title="Pilih Meja Permainan" eyebrow="SELAMAT DATANG DI ISTANA" onClose={() => setPanel(null)} wide variant="fresh-menu">
          <div className="fresh-hero">
            <div className="fresh-topbar">
              <span className="fresh-player"><i className="fresh-avatar"><Crown size={18} /></i><span><b>{profile.name}</b><small>Lv. {profile.level}</small></span></span>
              <span className="fresh-pill coin"><Coins size={16} /> {formatCoins(profile.coins)}</span>
              <span className="fresh-pill star"><Star size={16} /> {totalStars}/150</span>
            </div>
            <h3 className="fresh-logo"><span>ISTANA</span><span className="gold-word">VIRTUAL</span></h3>
            <p className="fresh-tagline">Premium Billiard Club</p>
            <div className="fresh-table" aria-hidden="true">
              <div className="fresh-cloth">
                <span className="fresh-cloth-logo">ISTANA VIRTUAL</span>
                <i className="fresh-pocket p1" /><i className="fresh-pocket p2" /><i className="fresh-pocket p3" />
                <i className="fresh-pocket p4" /><i className="fresh-pocket p5" /><i className="fresh-pocket p6" />
                <i className="fresh-ball b-white" /><i className="fresh-ball b-red">3</i><i className="fresh-ball b-blue">2</i>
                <i className="fresh-ball b-yellow">9</i><i className="fresh-ball b-black">8</i><i className="fresh-ball b-green">6</i>
                <i className="fresh-ball b-purple">12</i><i className="fresh-cue" />
              </div>
            </div>
          </div>
          <div className="fresh-grid">
            <article className="fresh-card practice-card">
              <div className="fresh-card-icon mint"><Target size={26} /></div>
              <div className="fresh-card-body">
                <h4>Latihan Bebas</h4>
                <p>Main santai, atur gaya bebasmu. 15 bola &amp; rack otomatis, tanpa aturan giliran.</p>
                <button className="fresh-card-button" onClick={() => startGame("practice")}>Masuk Meja <ChevronRight size={16} /></button>
              </div>
            </article>
            <article className="fresh-card ai-card">
              <div className="fresh-card-icon lavender"><Swords size={26} /></div>
              <div className="fresh-card-body">
                <h4>Lawan Komputer</h4>
                <p>Uji skill lawan AI di duel 8-ball.</p>
                <div className="difficulty-picker fresh-difficulty">
                  {(["santai", "pro", "master"] as const).map((level) => <button key={level} className={difficulty === level ? "active" : ""} onClick={() => setDifficulty(level)}>{level}</button>)}
                </div>
                <button className="fresh-card-button" onClick={() => startGame("ai")}>Mulai Duel <ChevronRight size={16} /></button>
              </div>
            </article>
            <article className="fresh-card challenge-card">
              <div className="fresh-card-icon peach"><Trophy size={26} /></div>
              <div className="fresh-card-body">
                <h4>Tantangan Level</h4>
                <p>Selesaikan misi 50 level, naik level dan kumpulkan bintang.</p>
                <div className="challenge-progress fresh-progress"><div><i style={{ width: `${totalStars / 150 * 100}%` }} /></div><span>{totalStars}/150</span></div>
                <button className="fresh-card-button" onClick={() => startGame("challenge", profile.highestChallenge)}>Lanjut Level {profile.highestChallenge} <ChevronRight size={16} /></button>
                <button className="fresh-text-button" onClick={() => setPanel("levels")}>Lihat semua 50 level</button>
              </div>
            </article>
            <article className="fresh-card shop-card">
              <div className="fresh-card-icon rose"><ShoppingBag size={26} /></div>
              <div className="fresh-card-body">
                <h4>Toko Stick dan Meja</h4>
                <p>Upgrade stick &amp; meja favoritmu. Aktif: {selectedCue.name} · {selectedTable.name}</p>
                <div className="fresh-shop-actions">
                  <button className="fresh-card-button" onClick={() => setPanel("cues")}>Stick <ChevronRight size={16} /></button>
                  <button className="fresh-card-button" onClick={() => setPanel("tables")}>Meja <ChevronRight size={16} /></button>
                </div>
              </div>
            </article>
          </div>
          <button className="fresh-main-button" onClick={() => startGame("practice")}>
            <span className="fresh-play"><Play size={26} fill="currentColor" /></span>
            MAIN SEKARANG <ChevronRight size={24} /><ChevronRight size={24} className="fresh-chev2" />
          </button>
        </Modal>
      )}

      {panel === "levels" && (
        <Modal title="50 Tantangan Istana" eyebrow="PILIH MISI" onClose={() => setPanel("menu")} wide>
          <div className="level-summary"><span><Trophy size={17} /> Terbuka sampai level <b>{profile.highestChallenge}</b></span><span><Star size={17} /> <b>{totalStars}</b> / 150 bintang</span></div>
          <div className="chapter-tabs">
            {CHAPTER_LABELS.map((label, index) => <button key={label} className={chapterTab === index ? "active" : ""} onClick={() => setChapterTab(index)}><small>BAB {index + 1}</small>{label}</button>)}
          </div>
          <div className="level-grid">
            {Array.from({ length: 10 }, (_, index) => {
              const level = chapterTab * 10 + index + 1;
              const challenge = getChallenge(level);
              const locked = level > profile.highestChallenge;
              const stars = profile.challengeStars[String(level)] ?? 0;
              return (
                <button key={level} className={`level-card ${locked ? "locked" : ""} ${stars ? "completed" : ""}`} disabled={locked} onClick={() => startGame("challenge", level)}>
                  <span className="level-number">{locked ? <LockKeyhole size={17} /> : String(level).padStart(2, "0")}</span>
                  <strong>{challenge.name}</strong>
                  <small>{challenge.objective === "bank" ? "BANK WAJIB" : challenge.objective === "sequence" ? `${challenge.targetCount} BERURUTAN` : `${challenge.targetCount} TARGET`} · {challenge.shotLimit} PUKULAN</small>
                  <span className="level-stars">{[1, 2, 3].map((star) => <Star key={star} size={12} className={star <= stars ? "earned" : ""} />)}</span>
                </button>
              );
            })}
          </div>
          <p className="panel-note">Menang untuk membuka level berikutnya. Sisa pukulan dan tanpa scratch menentukan bintang. Hadiah replay lebih kecil, tetapi skor terbaik tetap tercatat.</p>
        </Modal>
      )}

      {panel === "cues" && (
        <Modal title="Toko Stick" eyebrow="KOLEKSI PERALATAN" onClose={() => setPanel(null)} wide>
          <div className="shop-balance"><span>Setiap atribut memengaruhi pukulan sesungguhnya.</span><b><Coins size={17} /> {formatCoins(profile.coins)}</b></div>
          <div className="shop-grid cue-shop">
            {CUES.map((item) => {
              const owned = profile.ownedCues.includes(item.id);
              const equipped = profile.selectedCue === item.id;
              return (
                <article className={`shop-item ${equipped ? "equipped" : ""}`} key={item.id}>
                  <div className="cue-preview" style={{ "--cue-light": item.colors[0], "--cue-main": item.colors[1], "--cue-dark": item.colors[2] } as React.CSSProperties}>
                    <div className="cue-model"><i /><i /><i /></div>
                    {equipped && <span><Check size={13} /> DIPASANG</span>}
                  </div>
                  <span className="eyebrow">{item.id === "starter" ? "STICK GRATIS" : item.id === "diamond" ? "KOLEKSI TERTINGGI" : "ISTANA COLLECTION"}</span>
                  <h3>{item.name}</h3><p>{item.description}</p>
                  <StatBar label="Kekuatan" value={item.power} /><StatBar label="Akurasi" value={item.accuracy} /><StatBar label="Spin" value={item.spin} />
                  <button className={`button full ${equipped ? "owned" : "gold"}`} disabled={equipped || busyItem === `cue-${item.id}`} onClick={() => purchaseOrEquip("cue", item.id)}>
                    {busyItem === `cue-${item.id}` ? "Memproses…" : equipped ? <><ShieldCheck size={16} /> Sedang Dipakai</> : owned ? "Pasang Stick" : <><Coins size={16} /> {formatCoins(item.price)}</>}
                  </button>
                </article>
              );
            })}
          </div>
        </Modal>
      )}

      {panel === "tables" && (
        <Modal title="Toko Meja & Ruangan" eyebrow="UBAH SUASANA BERMAIN" onClose={() => setPanel(null)} wide>
          <div className="shop-balance"><span>Semua kain memiliki logo ISTANA VIRTUAL dan fisika kecepatan berbeda.</span><b><Coins size={17} /> {formatCoins(profile.coins)}</b></div>
          <div className="shop-grid table-shop">
            {TABLES.map((item) => {
              const owned = profile.ownedTables.includes(item.id);
              const equipped = profile.selectedTable === item.id;
              return (
                <article className={`shop-item ${equipped ? "equipped" : ""}`} key={item.id}>
                  <div className={`table-preview preview-${item.room}`} style={{ "--preview-cloth": item.cloth, "--preview-wood": item.wood, "--preview-accent": item.accent } as React.CSSProperties}>
                    <div className="mini-table"><span>ISTANA VIRTUAL</span><i /><i /><i /><i /></div>
                    {equipped && <span className="equipped-tag"><Check size={13} /> DIPASANG</span>}
                  </div>
                  <span className="eyebrow">{item.room.toUpperCase()} ROOM</span><h3>{item.name}</h3><p>{item.description}</p>
                  <div className="table-attributes"><span>KAIN <i style={{ background: item.cloth }} /></span><span>KECEPATAN <b>{Math.round(item.speed * 100)}</b></span></div>
                  <button className={`button full ${equipped ? "owned" : "gold"}`} disabled={equipped || busyItem === `table-${item.id}`} onClick={() => purchaseOrEquip("table", item.id)}>
                    {busyItem === `table-${item.id}` ? "Memproses…" : equipped ? <><ShieldCheck size={16} /> Sedang Dipakai</> : owned ? "Pindah ke Meja" : <><Coins size={16} /> {formatCoins(item.price)}</>}
                  </button>
                </article>
              );
            })}
          </div>
        </Modal>
      )}

      {panel === "history" && (
        <Modal title="Riwayat & Statistik" eyebrow="PERJALANAN PEMAIN" onClose={() => setPanel(null)}>
          <div className="history-stats">
            <div><Trophy size={20} /><span><small>MENANG</small><b>{profile.wins}</b></span></div>
            <div><Swords size={20} /><span><small>WIN RATE</small><b>{winRate}%</b></span></div>
            <div><Star size={20} /><span><small>BINTANG</small><b>{totalStars}</b></span></div>
            <div><Zap size={20} /><span><small>TOTAL XP</small><b>{formatCoins(profile.xp)}</b></span></div>
          </div>
          <div className="history-list">
            {profile.history.length === 0 ? (
              <div className="empty-state"><History size={34} /><h3>Belum ada pertandingan</h3><p>Selesaikan duel komputer atau tantangan untuk membangun riwayat kemenangan.</p><button className="button gold" onClick={() => setPanel("menu")}>Pilih Mode</button></div>
            ) : profile.history.map((record) => (
              <article className="history-row" key={record.id}>
                <span className={`history-result ${record.result}`}>{record.result === "win" ? <Trophy size={17} /> : record.result === "loss" ? <Swords size={17} /> : <Target size={17} />}</span>
                <div><strong>{record.title}</strong><p>{record.detail}</p><small><Clock3 size={12} /> {formatDate(record.at)}</small></div>
                <span className="history-score"><b>{formatCoins(record.score)}</b><small>SKOR</small>{record.coins > 0 && <em>+{formatCoins(record.coins)} koin</em>}</span>
              </article>
            ))}
          </div>
        </Modal>
      )}

      {panel === "help" && (
        <Modal title="Cara Bermain" eyebrow="PANDUAN PEMAIN" onClose={() => setPanel(null)}>
          <div className="help-sections">
            <section><span><MousePointer2 size={21} /></span><div><h3>Bidik & Pukul</h3><p>Klik/geser pada kain untuk mengatur arah. Gunakan slider tenaga lalu tekan <b>PUKUL</b>. Di PC: tombol panah mengatur arah/tenaga dan Spasi memukul.</p></div></section>
            <section><span><RotateCcw size={21} /></span><div><h3>Spin Nyata</h3><p>Geser titik pada bola putih: atas untuk follow, bawah untuk draw, kiri/kanan untuk side spin. Spin memengaruhi laju, defleksi tumbukan, dan pantulan bantal.</p></div></section>
            <section><span><Swords size={21} /></span><div><h3>Aturan 8-Ball</h3><p>Bola pertama yang masuk menentukan solid atau stripes. Masukkan kelompok sendiri untuk melanjutkan giliran. Bersihkan kelompok sebelum bola 8. Scratch, salah target, atau tanpa pantulan memberi lawan ball-in-hand.</p></div></section>
            <section><span><Medal size={21} /></span><div><h3>Tantangan</h3><p><b>Target:</b> bersihkan semua bola tujuan. <b>Bank:</b> bola target wajib memantul sebelum masuk. <b>Urutan:</b> masukkan nomor 1, 2, 3 dan seterusnya. Tombol Ulang menyusun ulang level.</p></div></section>
            <section><span><CircleDollarSign size={21} /></span><div><h3>Koin & Peralatan</h3><p>Menang duel dan tantangan menghasilkan koin serta XP. Stick meningkatkan batas tenaga, kestabilan arah, dan kontrol spin. Meja mengubah gesekan kain dan suasana ruangan.</p></div></section>
          </div>
          <button className="button gold full" onClick={() => setPanel(null)}><Gamepad2 size={17} /> Kembali ke Meja</button>
        </Modal>
      )}

      {toast && <div className="toast" role="status"><Sparkles size={17} /> {toast}</div>}
    </main>
  );
}
