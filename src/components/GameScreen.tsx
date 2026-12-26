import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Menu, X, Settings, MessageCircle, Zap, RotateCcw, LogOut, Volume2, VolumeX, Home } from 'lucide-react';
import PoolTable, { PoolTableHandle, HudState } from './PoolTable';
import { useGame } from '../store/GameContext';
import { CUES, TABLES, formatCoins } from '../data/gameData';
import { BallIcon, OrientationToggle } from './shared';
import { onWinSound } from '../game/engine';

const CHAT_LINES = ['Semoga beruntung! 🍀', 'Tembakan bagus! 👏', 'Wah, hampir masuk!', 'Giliranmu, tunjukkan skillmu! 🎱', 'Main yang sportif ya! 🤝', 'Istana Virtual memang seru! 👑'];

function useLandscape() {
  const [isLandscape, setIsLandscape] = useState(() => window.innerWidth > window.innerHeight * 0.9);
  useEffect(() => {
    const onR = () => setIsLandscape(window.innerWidth > window.innerHeight * 0.9);
    window.addEventListener('resize', onR);
    window.addEventListener('orientationchange', onR);
    return () => { window.removeEventListener('resize', onR); window.removeEventListener('orientationchange', onR); };
  }, []);
  return isLandscape;
}

export default function GameScreen() {
  const { player, gameConfig, setScreen, recordWin, recordLoss, addBallsPotted, unlockNextLevel, showToast, selectCue, addCoins, addXP } = useGame();
  const tableRef = useRef<PoolTableHandle>(null);
  const [power, setPower] = useState(55);
  const [spin, setSpin] = useState({ x: 0, y: 0 });
  const [showSpin, setShowSpin] = useState(false);
  const [showCueList, setShowCueList] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [chatIdx, setChatIdx] = useState(0);
  const [showChat, setShowChat] = useState(false);
  const [hud, setHud] = useState<HudState | null>(null);
  const [result, setResult] = useState<{ won: boolean; reason: string } | null>(null);
  const [round, setRound] = useState(0);
  const isLandscape = useLandscape();

  const cfg = gameConfig || { mode: 'practice' as const, botName: 'Latihan', botAvatar: '🎯', botSkill: 0, entry: 0, reward: 0, xpReward: 20 };
  const cue = CUES.find(c => c.id === player.selectedCue) || CUES[0];
  const table = TABLES.find(t => t.id === player.selectedTable) || TABLES[0];
  const isPractice = cfg.mode === 'practice';

  const pottedSeenRef = useRef(0);
  const handleHUD = useCallback((h: HudState) => {
    setHud(h);
    const c = h.playerPotted.length;
    if (c > pottedSeenRef.current) addBallsPotted(c - pottedSeenRef.current);
    pottedSeenRef.current = c;
  }, [addBallsPotted]);

  const handleEnd = useCallback((won: boolean, reason: string) => {
    if (isPractice) {
      addXP(25);
      addCoins(25);
      setResult({ won: true, reason });
      onWinSound();
      return;
    }
    if (won) {
      recordWin(cfg.reward, cfg.xpReward, { venueId: cfg.venueId, tournament: cfg.mode === 'event' });
      if (cfg.mode === 'event' && cfg.level) unlockNextLevel(cfg.level);
      onWinSound();
    } else {
      recordLoss({ tournament: cfg.mode === 'event' });
      addCoins(10);
      addXP(10);
    }
    setResult({ won, reason });
  }, [isPractice, cfg, recordWin, recordLoss, unlockNextLevel, addCoins, addXP]);

  const handleShoot = () => {
    if (hud?.phase === 'ballInHand') { showToast('Taruh bola putih dulu (geser & lepas)!'); return; }
    if (hud?.turn !== 'player') { showToast('Tunggu giliran Anda!'); return; }
    tableRef.current?.shoot();
  };

  const handleQuit = (forfeit: boolean) => {
    setShowMenu(false);
    if (forfeit && !result && !isPractice) {
      recordLoss({ tournament: cfg.mode === 'event' });
      showToast('Anda menyerah. Koin taruhan hangus.');
    }
    setScreen('menu');
  };

  const handleReplay = () => {
    if (!isPractice && cfg.entry > 0) {
      if (player.coins < cfg.entry) {
        showToast('Koin tidak cukup untuk main lagi!');
        setScreen(cfg.mode === 'event' ? 'event' : 'venues');
        return;
      }
      addCoins(-cfg.entry);
    }
    setResult(null);
    setHud(null);
    pottedSeenRef.current = 0;
    setPower(55);
    setSpin({ x: 0, y: 0 });
    setRound(r => r + 1);
  };

  const timerPct = hud ? Math.max(0, (hud.timer / hud.timerMax) * 100) : 100;

  return (
    <div className="relative w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% 0%, #16215c 0%, #0a1138 50%, #04081f 100%)', ...(isLandscape ? { height: '100dvh', overflow: 'hidden' } : {}) }}>
      {/* ===== TOP BAR (landscape: tipis seperti game pool, meja yang membesar) ===== */}
      <div className={isLandscape ? 'flex items-center gap-1.5 px-1.5 pt-1 h-[54px] shrink-0' : 'flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2 pt-2'}>
        <button onClick={() => setShowMenu(true)} className={`btn-glossy rounded-lg flex items-center justify-center border border-white/30 shrink-0 ${isLandscape ? 'w-9 h-9' : 'w-8 h-8 sm:w-10 sm:h-10'}`} style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}>
          <Menu size={18} className="text-white" strokeWidth={3} />
        </button>

        <PlayerCard compact={isLandscape} name={player.name} level={player.level} avatar="🤴" active={hud?.turn === 'player'} group={hud?.playerGroup ?? null} potted={hud?.playerPotted ?? []} side="left" timerPct={hud?.turn === 'player' ? timerPct : 100} />

        {/* pot center */}
        <div className="flex flex-col items-center shrink-0 mx-auto">
          <div className={`flex items-center gap-1 rounded-xl border-2 border-yellow-500 ${isLandscape ? 'px-2 py-0' : 'px-1.5 sm:px-3 py-0.5 sm:py-1'}`} style={{ background: 'linear-gradient(180deg,#1a2450,#0a0f30)', boxShadow: '0 3px 10px rgba(0,0,0,.6)' }}>
            <span className={isLandscape ? 'text-sm' : 'text-sm sm:text-lg'}>🪙</span>
            <span className={`font-black text-yellow-300 tabular-nums ${isLandscape ? 'text-sm' : 'text-xs sm:text-lg'}`}>{formatCoins(isPractice ? 0 : cfg.reward)}</span>
          </div>
          <div className={`font-bold mt-0.5 rounded-full whitespace-nowrap ${isLandscape ? 'text-[9px] px-1.5 py-px' : 'text-[9px] sm:text-xs px-1.5 sm:px-2 py-0.5'}`} style={{ background: hud?.turn === 'player' ? 'linear-gradient(180deg,#2563eb,#1e3a8a)' : 'linear-gradient(180deg,#7f1d1d,#450a0a)', border: '1px solid rgba(255,255,255,.3)' }}>
            {isPractice ? 'Latihan' : hud?.turn === 'player' ? 'Giliran Anda' : `Giliran ${cfg.botName.split(' ')[0]}`}
          </div>
        </div>

        <PlayerCard compact={isLandscape} name={cfg.botName} level={cfg.mode === 'event' ? (cfg.level || 1) : 1} avatar={cfg.botAvatar} active={hud?.turn === 'bot'} group={hud?.botGroup ?? null} potted={hud?.botPotted ?? []} side="right" timerPct={hud?.turn === 'bot' ? timerPct : 100} bot />

        {isLandscape && <OrientationToggle showToast={showToast} className="!px-2 !py-1 !text-[10px]" />}
        <button onClick={() => setShowOptions(true)} className={`btn-glossy rounded-full hidden min-[420px]:flex items-center justify-center border border-white/30 shrink-0 ${isLandscape ? 'w-9 h-9' : 'w-8 h-8 sm:w-10 sm:h-10'}`} style={{ background: 'linear-gradient(180deg,#475569,#1e293b)' }}>
          <Settings size={16} className="text-white" />
        </button>
      </div>

      {/* tombol Landscape portrait / Portrait landscape */}
      {!isLandscape && (
        <div className="flex justify-center mt-1">
          <OrientationToggle showToast={showToast} />
        </div>
      )}

      {/* ===== MIDDLE ===== */}
      <div className={`flex-1 flex min-h-0 ${isLandscape ? 'flex-row items-stretch gap-1 px-1 py-1' : 'flex-col items-stretch gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1.5'}`}>
        {/* power slider */}
        {isLandscape ? (
          <PowerSliderVertical power={power} onChange={setPower} />
        ) : null}

        {/* table */}
        <div className="relative flex-1 flex flex-col min-w-0 min-h-0 justify-center items-center">
          <div className={`rounded-2xl border-2 border-yellow-700/50 w-full ${isLandscape ? 'p-0.5' : 'p-1'}`} style={{ background: 'linear-gradient(180deg, rgba(30,20,10,.6), rgba(10,6,2,.6))', boxShadow: '0 10px 40px rgba(0,0,0,.6)', ...(isLandscape ? { maxWidth: 'min(100%, calc((100dvh - 66px) * 1.817))' } : {}) }}>
            <PoolTable
              key={round}
              ref={tableRef}
              mode={cfg.mode}
              botSkill={cfg.botSkill}
              cueStats={cue.stats}
              cueShaft={cue.shaft}
              table={table}
              power={power}
              spin={spin}
              onHUD={handleHUD}
              onEnd={handleEnd}
            />
          </div>
          {/* portrait controls row */}
          {!isLandscape && (
            <div className="flex items-center gap-2 mt-1.5 w-full">
              <PowerSliderHorizontal power={power} onChange={setPower} />
              <button onClick={() => setShowSpin(true)} className="flex flex-col items-center shrink-0">
                <div className="relative w-11 h-11 rounded-full border-2 border-yellow-500 overflow-hidden" style={{ background: 'radial-gradient(circle at 35% 30%, #fff, #cbd5e1 60%, #64748b)' }}>
                  <div className="absolute w-2 h-2 rounded-full bg-red-600 border border-white" style={{ left: `calc(50% + ${spin.x * 12}px - 4px)`, top: `calc(50% + ${spin.y * 12}px - 4px)` }} />
                </div>
                <span className="text-[8px] font-black">SPIN</span>
              </button>
              <button onClick={() => setShowCueList(true)} className="flex flex-col items-center shrink-0">
                <div className="w-11 h-11 rounded-full border-2 flex items-center justify-center text-xl" style={{ borderColor: cue.glow, background: 'linear-gradient(180deg,#16215c,#080d2a)' }}>🥢</div>
                <span className="text-[8px] font-black">CUE</span>
              </button>
            </div>
          )}
          {/* landscape: pesan pill kecil melayang di bawah meja, PUKUL di kolom kanan */}
          {isLandscape && (
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full px-2.5 py-0.5 border border-white/20 max-w-[92%] pointer-events-none" style={{ background: 'rgba(5,10,35,.82)' }}>
              <span className="text-[11px] shrink-0">🎱</span>
              <span className="text-[10px] font-semibold text-white/90 truncate">{hud?.message || 'Memuat meja...'}</span>
            </div>
          )}
          {/* bottom message + shoot (portrait) */}
          {!isLandscape && (
          <div className="flex items-center gap-2 mt-1.5 w-full">
            <div className="flex-1 flex items-center gap-2 rounded-xl px-2 py-1.5 border border-white/20 min-w-0" style={{ background: 'rgba(5,10,35,.85)' }}>
              <span className="text-sm shrink-0">🎱</span>
              <span className="text-[11px] sm:text-sm font-semibold text-white/90 truncate">{hud?.message || 'Memuat meja...'}</span>
            </div>
            <button
              onClick={handleShoot}
              disabled={hud?.turn !== 'player' || hud?.phase === 'moving' || hud?.phase === 'over'}
              className="btn-glossy rounded-xl px-4 sm:px-8 py-2 sm:py-2.5 font-black text-sm sm:text-xl border-2 shrink-0 disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', borderColor: '#86efac', boxShadow: '0 4px 0 rgba(0,0,0,.45), 0 8px 24px rgba(34,197,94,.4)', textShadow: '0 2px 0 rgba(0,0,0,.4)' }}
            >
              🎯 PUKUL
            </button>
            <button onClick={() => { setShowChat(true); setChatIdx((chatIdx + 1) % CHAT_LINES.length); setTimeout(() => setShowChat(false), 2200); }} className="btn-glossy hidden sm:flex items-center gap-1.5 rounded-xl px-3 py-2.5 border border-white/25 text-sm font-bold shrink-0" style={{ background: 'linear-gradient(180deg,#334155,#0f172a)' }}>
              <MessageCircle size={16} /> Obrolan
            </button>
          </div>
          )}
          {showChat && (
            <div className="fixed bottom-20 right-4 z-40 rounded-xl px-3 py-2 text-sm font-bold border border-white/30 shadow-xl" style={{ background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)' }}>
              💬 {CHAT_LINES[chatIdx]}
            </div>
          )}
        </div>

        {/* right controls (landscape) */}
        {isLandscape && (
          <div className="flex flex-col items-center justify-center gap-1.5 shrink-0 w-[62px]">
            <button onClick={() => setShowSpin(!showSpin)} className="flex flex-col items-center gap-0.5">
              <div className="btn-glossy relative w-[52px] h-[52px] rounded-full border-[3px] border-yellow-500 overflow-hidden" style={{ background: 'radial-gradient(circle at 35% 30%, #fff, #cbd5e1 60%, #64748b)', boxShadow: '0 4px 14px rgba(0,0,0,.6)' }}>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-8 h-8 rounded-full border-2 border-dashed border-slate-500/60" />
                </div>
                <div className="absolute w-2.5 h-2.5 rounded-full bg-red-600 border border-white shadow pointer-events-none" style={{ left: `calc(50% + ${spin.x * 16}px - 5px)`, top: `calc(50% + ${spin.y * 16}px - 5px)` }} />
              </div>
              <span className="text-[9px] font-black text-white leading-none">SPIN</span>
            </button>
            <button onClick={() => setShowCueList(!showCueList)} className="flex flex-col items-center gap-0.5">
              <div className="btn-glossy w-[52px] h-[52px] rounded-full border-[3px] flex items-center justify-center text-2xl" style={{ borderColor: cue.glow, background: 'linear-gradient(180deg,#16215c,#080d2a)', boxShadow: `0 4px 14px rgba(0,0,0,.6), 0 0 14px ${cue.glow}66` }}>
                🥢
              </div>
              <span className="text-[9px] font-black text-white leading-none">Tongkat</span>
            </button>
            <button
              onClick={handleShoot}
              disabled={hud?.turn !== 'player' || hud?.phase === 'moving' || hud?.phase === 'over'}
              className="btn-glossy w-full rounded-xl px-1 py-2.5 font-black text-[13px] border-2 disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', borderColor: '#86efac', boxShadow: '0 4px 0 rgba(0,0,0,.45), 0 8px 24px rgba(34,197,94,.4)', textShadow: '0 2px 0 rgba(0,0,0,.4)' }}
            >
              🎯 PUKUL
            </button>
            <div className="flex gap-1">
              {[25, 55, 85].map(v => (
                <button key={v} onClick={() => setPower(v)} className={`text-[9px] font-black rounded-md px-0 w-[19px] py-0.5 border ${power === v ? 'border-yellow-300 text-yellow-200' : 'border-white/20 text-white/60'}`} style={{ background: power === v ? 'rgba(245,197,24,.2)' : 'rgba(255,255,255,.05)' }}>{v}</button>
              ))}
            </div>
            <button onClick={() => { setShowChat(true); setChatIdx((chatIdx + 1) % CHAT_LINES.length); setTimeout(() => setShowChat(false), 2200); }} className="btn-glossy flex items-center justify-center w-9 h-9 rounded-full border border-white/25 shrink-0" style={{ background: 'linear-gradient(180deg,#334155,#0f172a)' }} aria-label="Obrolan">
              <MessageCircle size={15} />
            </button>
          </div>
        )}
      </div>

      {/* ===== spin popup ===== */}
      {showSpin && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,.5)' }} onClick={() => setShowSpin(false)}>
          <div className="rounded-2xl p-4 border-2 border-yellow-500" style={{ background: 'linear-gradient(180deg,#16215c,#080d2a)' }} onClick={e => e.stopPropagation()}>
            <div className="text-center font-black mb-2">Atur Putaran Bola 🎯</div>
            <SpinPicker spin={spin} onChange={setSpin} />
            <div className="flex gap-2 mt-3">
              <button onClick={() => { setSpin({ x: 0, y: 0 }); }} className="flex-1 rounded-lg py-2 text-sm font-bold border border-white/25 bg-white/5">Reset</button>
              <button onClick={() => setShowSpin(false)} className="btn-glossy flex-1 rounded-lg py-2 text-sm font-black border border-green-300" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}>OK</button>
            </div>
            <p className="text-[11px] text-white/60 mt-2 text-center">Atas = follow • Bawah = draw • Samping = english</p>
          </div>
        </div>
      )}

      {/* ===== cue list popup ===== */}
      {showCueList && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,.55)' }} onClick={() => setShowCueList(false)}>
          <div className="rounded-2xl p-4 border-2 border-yellow-500 w-full max-w-sm" style={{ background: 'linear-gradient(180deg,#16215c,#080d2a)' }} onClick={e => e.stopPropagation()}>
            <div className="text-center font-black mb-2">Pilih Tongkat 🥢</div>
            <div className="nice-scroll max-h-64 overflow-y-auto space-y-2">
              {player.ownedCues.map(id => {
                const c = CUES.find(x => x.id === id)!;
                const active = id === player.selectedCue;
                return (
                  <button key={id} onClick={() => { selectCue(id); setShowCueList(false); showToast(`Menggunakan ${c.name}`); }} className={`w-full rounded-xl p-2 border-2 text-left ${active ? 'border-yellow-400' : 'border-white/15'}`} style={{ background: active ? 'rgba(245,197,24,.12)' : 'rgba(255,255,255,.04)' }}>
                    <div className="text-sm font-bold">{c.name} {active && '✓'}</div>
                    <div className="text-[11px] text-white/60">Kuat {c.stats.kekuatan} • Bidik {c.stats.membidik} • Putar {c.stats.putar} • Waktu {c.stats.waktu}</div>
                  </button>
                );
              })}
            </div>
            <button onClick={() => { setShowCueList(false); setScreen('shop'); }} className="btn-glossy w-full mt-2 rounded-lg py-2 text-sm font-black border border-orange-300" style={{ background: 'linear-gradient(180deg,#fb923c,#c2410c)' }}>Beli Cue Baru 🛒</button>
          </div>
        </div>
      )}

      {/* ===== hamburger menu ===== */}
      {showMenu && (
        <div className="fixed inset-0 z-50 flex items-start justify-start p-3" style={{ background: 'rgba(0,0,0,.6)' }} onClick={() => setShowMenu(false)}>
          <div className="rounded-2xl overflow-hidden w-60 border-2 border-yellow-500" style={{ background: 'linear-gradient(180deg,#1c2658,#080d2a)' }} onClick={e => e.stopPropagation()}>
            <div className="px-4 py-2.5 font-black border-b border-white/10 flex items-center gap-2"><Menu size={16} /> MENU</div>
            {[
              { icon: <X size={16} />, label: 'Tutup', fn: () => setShowMenu(false) },
              { icon: <span>🥢</span>, label: 'Cue', fn: () => { setShowMenu(false); setShowCueList(true); } },
              { icon: <Settings size={16} />, label: 'Opsi', fn: () => { setShowMenu(false); setShowOptions(true); } },
              { icon: <Home size={16} />, label: 'Menu Utama', fn: () => handleQuit(false) },
              { icon: <LogOut size={16} />, label: 'Keluar', fn: () => handleQuit(true), danger: true },
            ].map((m, i) => (
              <button key={i} onClick={m.fn} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold hover:bg-white/10 border-b border-white/5 ${m.danger ? 'text-red-300' : 'text-white'}`}>
                {m.icon} {m.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ===== options ===== */}
      {showOptions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,.6)' }} onClick={() => setShowOptions(false)}>
          <div className="rounded-2xl p-5 border-2 border-yellow-500 w-full max-w-xs" style={{ background: 'linear-gradient(180deg,#16215c,#080d2a)' }} onClick={e => e.stopPropagation()}>
            <div className="font-black text-lg mb-3">⚙️ Opsi</div>
            <button onClick={() => setSoundOn(!soundOn)} className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 border border-white/20 bg-white/5 font-bold text-sm">
              <span className="flex items-center gap-2">{soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />} Suara</span>
              <span className={soundOn ? 'text-green-400' : 'text-white/40'}>{soundOn ? 'ON' : 'OFF'}</span>
            </button>
            <button onClick={() => { localStorage.removeItem('istana-virtual-save-v1'); window.location.reload(); }} className="w-full mt-2 rounded-xl px-3 py-2.5 border border-red-400/40 text-red-300 font-bold text-sm">Hapus Data</button>
            <button onClick={() => setShowOptions(false)} className="btn-glossy w-full mt-2 rounded-xl py-2.5 font-black border border-green-300" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}>Tutup</button>
          </div>
        </div>
      )}

      {/* ===== result / winner VS ===== */}
      {result && (
        <WinnerOverlay
          won={result.won}
          reason={result.reason}
          reward={isPractice ? 25 : cfg.reward}
          xp={isPractice ? 25 : cfg.xpReward}
          isPractice={isPractice}
          onReplay={handleReplay}
          onMenu={() => setScreen(isPractice ? 'menu' : cfg.mode === 'event' ? 'event' : 'venues')}
        />
      )}
    </div>
  );
}

// ---------- power sliders (custom drag, mouse + touch) ----------
function PowerSliderVertical({ power, onChange }: { power: number; onChange: (p: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  function setFromEvent(e: React.PointerEvent) {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const pct = 1 - (e.clientY - r.top) / r.height;
    onChange(Math.round(Math.max(0, Math.min(1, pct)) * 100));
  }
  return (
    <div className="flex flex-col items-center rounded-xl border border-yellow-600/60 px-1 py-1 shrink-0" style={{ background: 'linear-gradient(180deg, rgba(15,22,55,.95), rgba(5,8,25,.95))', minWidth: 46 }}>
      <span className="text-[9px] font-black text-white/90 tracking-wide">KUAT</span>
      <div
        ref={ref}
        className="relative flex-1 my-1 w-7 rounded-full border border-white/25 overflow-visible cursor-pointer"
        style={{ minHeight: 0, background: 'linear-gradient(180deg,#ef4444 0%,#f97316 30%,#facc15 55%,#22c55e 100%)', touchAction: 'none' }}
        onPointerDown={e => { dragging.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFromEvent(e); }}
        onPointerMove={e => { if (dragging.current) setFromEvent(e); }}
        onPointerUp={() => { dragging.current = false; }}
      >
        <div className="absolute top-0 left-0 right-0 rounded-t-full bg-black/70 pointer-events-none" style={{ height: `${100 - power}%` }} />
        <div className="absolute left-1/2 -translate-x-1/2 w-7 h-7 rounded-full pointer-events-none flex items-center justify-center" style={{ bottom: `calc(${power}% - 14px)`, background: 'radial-gradient(circle at 35% 30%, #fff, #7db8ff 30%, #1d4ed8 60%, #0a1a4a)', border: '2px solid #fff', boxShadow: '0 0 10px rgba(80,150,255,.9)' }}>
          <Zap size={12} className="text-white" />
        </div>
      </div>
      <span className="text-[8px] font-bold text-white/70">Kekuatan</span>
      <span className="text-xs font-black text-yellow-300 tabular-nums">{power}</span>
    </div>
  );
}

function PowerSliderHorizontal({ power, onChange }: { power: number; onChange: (p: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  function setFromEvent(e: React.PointerEvent) {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const pct = (e.clientX - r.left) / r.width;
    onChange(Math.round(Math.max(0, Math.min(1, pct)) * 100));
  }
  return (
    <div className="flex-1 flex items-center gap-2 rounded-xl border border-yellow-600/60 px-2 py-1.5" style={{ background: 'linear-gradient(180deg, rgba(15,22,55,.95), rgba(5,8,25,.95))' }}>
      <span className="text-[9px] font-black text-white/80">KUAT</span>
      <div
        ref={ref}
        className="relative flex-1 h-7 rounded-full border border-white/25 cursor-pointer"
        style={{ background: 'linear-gradient(90deg,#22c55e 0%,#facc15 45%,#f97316 70%,#ef4444 100%)', touchAction: 'none' }}
        onPointerDown={e => { dragging.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFromEvent(e); }}
        onPointerMove={e => { if (dragging.current) setFromEvent(e); }}
        onPointerUp={() => { dragging.current = false; }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full pointer-events-none" style={{ left: `${power}%`, background: 'radial-gradient(circle at 35% 30%, #fff, #7db8ff 30%, #1d4ed8 60%, #0a1a4a)', border: '2px solid #fff', boxShadow: '0 0 10px rgba(80,150,255,.9)' }} />
      </div>
      <span className="text-xs font-black text-yellow-300 tabular-nums w-7 text-right">{power}</span>
    </div>
  );
}

// ---------- player card ----------
function PlayerCard({ name, level, avatar, active, group, potted, side, timerPct, bot = false, compact = false }: {
  name: string; level: number; avatar: string; active: boolean; group: 'solid' | 'stripe' | null; potted: number[]; side: 'left' | 'right'; timerPct: number; bot?: boolean; compact?: boolean;
}) {
  const myBalls = group === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : group === 'stripe' ? [9, 10, 11, 12, 13, 14, 15] : [];
  return (
    <div className={`flex items-center rounded-xl border-2 min-w-0 ${compact ? 'gap-1.5 px-1.5 py-0.5 flex-1' : 'gap-1 sm:gap-1.5 px-1 sm:px-1.5 py-0.5 sm:py-1 flex-1 sm:flex-none'} ${side === 'right' ? 'flex-row-reverse' : ''} ${active ? 'border-green-400' : 'border-white/20'}`} style={{ background: active ? (bot ? 'linear-gradient(180deg,#7f1d1d,#450a0a)' : 'linear-gradient(180deg,#1e40af,#172554)') : 'linear-gradient(180deg, rgba(20,28,60,.9), rgba(8,12,35,.9))', boxShadow: active ? '0 0 14px rgba(34,197,94,.5)' : 'none', maxWidth: compact ? '34%' : '31%' }}>
      <div className={`relative rounded-lg overflow-hidden border-2 border-yellow-500 shrink-0 flex items-center justify-center ${compact ? 'w-9 h-9 text-xl' : 'w-8 h-8 sm:w-11 sm:h-11 text-lg sm:text-2xl'}`} style={{ background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)' }}>
        {avatar}
        {active && <div className="absolute inset-0 border-2 border-green-400 rounded-lg animate-pulse" />}
      </div>
      <div className={`min-w-0 flex-1 ${side === 'right' ? 'text-right' : ''}`}>
        <div className={`font-black truncate leading-tight ${compact ? 'text-xs' : 'text-[11px] sm:text-sm'}`}>{name}</div>
        <div className="flex items-center gap-1" style={{ flexDirection: side === 'right' ? 'row-reverse' : 'row' }}>
          <span className={`font-bold text-cyan-300 bg-black/50 px-1 rounded whitespace-nowrap ${compact ? 'text-[9px]' : 'text-[8px] sm:text-[10px]'}`}>Lv.{level}</span>
          <div className="flex-1 min-w-[24px] h-1.5 rounded-full bg-black/60 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${active ? timerPct : 100}%`, background: timerPct < 25 && active ? '#ef4444' : 'linear-gradient(90deg,#4ade80,#22d3ee)' }} />
          </div>
          {compact && (
            <div className="flex gap-[2px] shrink-0" style={{ flexDirection: side === 'right' ? 'row-reverse' : 'row' }}>
              {(myBalls.length ? myBalls : [0, 0, 0, 0, 0, 0]).map((n, i) => {
                if (n === 0) return <div key={i} className="w-3 h-3 rounded-full border border-yellow-600/70 bg-black/50" />;
                return potted.includes(n)
                  ? <div key={i}><BallIcon n={n} size={12} /></div>
                  : <div key={i} className="w-3 h-3 rounded-full border border-white/30 bg-black/40" />;
              })}
            </div>
          )}
        </div>
        {!compact && (
        <div className="hidden min-[420px]:flex gap-[2px] mt-0.5" style={{ justifyContent: side === 'right' ? 'flex-end' : 'flex-start' }}>
          {(myBalls.length ? myBalls : [0, 0, 0, 0, 0, 0]).map((n, i) => {
            if (n === 0) return <div key={i} className="w-3 h-3 sm:w-4 sm:h-4 rounded-full border border-yellow-600/70 bg-black/50" />;
            const isPotted = potted.includes(n);
            return isPotted
              ? <div key={i}><BallIcon n={n} size={13} /></div>
              : <div key={i} className="w-3 h-3 sm:w-4 sm:h-4 rounded-full border border-white/30 bg-black/40" />;
          })}
        </div>
        )}
      </div>
    </div>
  );
}

// ---------- spin picker ----------
function SpinPicker({ spin, onChange }: { spin: { x: number; y: number }; onChange: (s: { x: number; y: number }) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  function setFromEvent(e: React.PointerEvent) {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width - 0.5) * 2;
    let y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    onChange({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
  }
  return (
    <div ref={ref} className="relative w-44 h-44 mx-auto rounded-full cursor-pointer" style={{ background: 'radial-gradient(circle at 35% 30%, #fff, #cbd5e1 55%, #64748b)', boxShadow: '0 6px 20px rgba(0,0,0,.6), inset -4px -6px 12px rgba(0,0,0,.3)', touchAction: 'none' }}
      onPointerDown={e => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); setFromEvent(e); }}
      onPointerMove={e => { if (e.buttons > 0) setFromEvent(e); }}
    >
      <div className="absolute inset-4 rounded-full border-2 border-dashed border-slate-500/50 pointer-events-none" />
      <div className="absolute left-1/2 top-2 bottom-2 w-px bg-slate-400/40 pointer-events-none" />
      <div className="absolute top-1/2 left-2 right-2 h-px bg-slate-400/40 pointer-events-none" />
      <div className="absolute w-5 h-5 rounded-full bg-red-600 border-2 border-white shadow-lg pointer-events-none" style={{ left: `calc(50% + ${spin.x * 72}px - 10px)`, top: `calc(50% + ${spin.y * 72}px - 10px)`, boxShadow: '0 0 10px rgba(220,38,38,.8)' }} />
    </div>
  );
}

// ---------- winner overlay ----------
function WinnerOverlay({ won, reason, reward, xp, isPractice, onReplay, onMenu }: {
  won: boolean; reason: string; reward: number; xp: number; isPractice: boolean; onReplay: () => void; onMenu: () => void;
}) {
  const { player } = useGame();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto" style={{ background: 'rgba(2,6,24,.85)', backdropFilter: 'blur(6px)' }}>
      {won && <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 30 }).map((_, i) => (
          <div key={i} className="absolute top-0" style={{ left: `${(i * 37) % 100}%`, width: 8, height: 12, background: ['#f5c518', '#ef4444', '#22c55e', '#3b82f6', '#e879f9'][i % 5], animation: `confetti-fall ${2 + (i % 4)}s linear infinite`, animationDelay: `${(i % 10) * 0.25}s` }} />
        ))}
      </div>}
      <div className="relative w-full max-w-md rounded-3xl overflow-hidden border-[3px] my-auto" style={{ borderColor: won ? '#f5c518' : '#64748b', background: 'linear-gradient(180deg,#1c2658 0%,#0a1138 60%,#060a28 100%)', boxShadow: won ? '0 0 60px rgba(245,197,24,.4)' : '0 20px 60px rgba(0,0,0,.7)' }}>
        <div className="text-center pt-5 pb-2 px-4">
          <div className="text-5xl mb-1">{won ? '🏆' : '😞'}</div>
          <div className={`font-cinzel font-black text-3xl sm:text-4xl ${won ? 'text-gold-grad' : 'text-slate-300'}`}>{won ? 'MENANG!' : 'KALAH'}</div>
          <div className="text-white/70 text-sm mt-1 font-semibold">{reason}</div>
        </div>
        <div className="flex items-center justify-center gap-3 px-6 py-3">
          <div className="flex flex-col items-center">
            <div className="text-4xl">🤴</div>
            <div className="text-xs font-black">{player.name}</div>
            <div className="text-[10px] text-cyan-300 font-bold">Level {player.level}</div>
          </div>
          <div className="font-black text-2xl italic px-3 py-1 rounded-lg" style={{ background: won ? 'linear-gradient(180deg,#f5c518,#b8860b)' : 'linear-gradient(180deg,#64748b,#334155)', color: won ? '#000' : '#fff', textShadow: won ? 'none' : '0 1px 0 #000' }}>VS</div>
          <div className="flex flex-col items-center opacity-80">
            <div className="text-4xl">🤖</div>
            <div className="text-xs font-black">Lawan</div>
          </div>
        </div>
        <div className="mx-4 rounded-2xl p-3 border border-yellow-500/40" style={{ background: 'rgba(0,0,0,.4)' }}>
          <div className="flex items-center justify-center gap-6">
            <div className="text-center">
              <div className="text-2xl">🪙</div>
              <div className="font-black text-yellow-300 text-lg">+{formatCoins(won ? reward : 10)}</div>
              <div className="text-[10px] text-white/60 font-bold">KOIN</div>
            </div>
            <div className="text-center">
              <div className="text-2xl">⭐</div>
              <div className="font-black text-cyan-300 text-lg">+{won ? xp : 10} XP</div>
              <div className="text-[10px] text-white/60 font-bold">PENGALAMAN</div>
            </div>
            {won && !isPractice && <div className="text-center"><div className="text-2xl">🏆</div><div className="font-black text-green-300 text-lg">+1</div><div className="text-[10px] text-white/60 font-bold">TROFI</div></div>}
          </div>
        </div>
        <div className="flex gap-2 p-4">
          <button onClick={onMenu} className="btn-glossy flex-1 rounded-xl py-3 font-black border-2 border-white/30" style={{ background: 'linear-gradient(180deg,#64748b,#334155)' }}>
            {isPractice ? 'Menu' : 'Lanjut'}
          </button>
          <button onClick={onReplay} className="btn-glossy flex-1 rounded-xl py-3 font-black border-2 border-green-300 flex items-center justify-center gap-2" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}>
            <RotateCcw size={18} /> Main Lagi
          </button>
        </div>
      </div>
    </div>
  );
}
