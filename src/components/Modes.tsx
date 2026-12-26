import { useState, useEffect, useRef, useMemo } from 'react';
import { ArrowLeft, Lock, Trophy, Play, Star, Dices, Check, X } from 'lucide-react';
import { useGame } from '../store/GameContext';
import { VENUES, LEVELS, LEADERBOARD, CUES, pickBotCue, formatCoins } from '../data/gameData';
import { TopBar } from './MainMenu';
import { BallIcon, CueStickVisual } from './shared';
import { COUNTRIES } from './Profile';
import { onSearchTickSound, onLockedSound, onCoinSound, onCountdownSound, onCueSound } from '../game/engine';

// ================= 1v1 VENUES =================
export function VenuesScreen() {
  const { player, setScreen, startGame, showToast } = useGame();
  const [sel, setSel] = useState(0);
  const [matching, setMatching] = useState(false);
  const venue = VENUES[sel];
  const locked = player.trophies < venue.trophyReq;
  const afford = player.coins >= venue.entry;
  const botSkill = 0.25 + sel * 0.14;
  const prev = VENUES[(sel + VENUES.length - 1) % VENUES.length];
  const next = VENUES[(sel + 1) % VENUES.length];

  const card = (v: typeof venue, side: 'left' | 'center' | 'right') => {
    const vLocked = player.trophies < v.trophyReq;
    const gotRing = player.venueWins.includes(v.id);
    const center = side === 'center';
    return (
      <div
        key={`${side}-${v.id}`}
        onClick={() => { if (!center) setSel(VENUES.indexOf(v)); }}
        className={`${center ? 'venues-card relative z-10' : 'absolute top-1/2 z-0 cursor-pointer'} rounded-3xl overflow-hidden border-2`}
        style={{
          width: center ? 'min(540px, 74vw)' : 'min(430px, 58vw)',
          transform: center ? 'none' : `translate(calc(-50% ${side === 'left' ? '-' : '+'} min(235px, 42vw)), -50%) scale(.84)`,
          left: center ? undefined : '50%',
          marginLeft: center ? undefined : undefined,
          opacity: center ? 1 : 0.88,
          filter: center ? 'none' : 'saturate(.8) brightness(.85)',
          borderColor: center ? '#f5c518' : 'rgba(255,255,255,.25)',
          background: `linear-gradient(180deg, ${v.color}40, rgba(5,8,25,.92)), linear-gradient(180deg,#16215c,#080d2a)`,
          boxShadow: center ? `0 14px 44px rgba(0,0,0,.65), 0 0 34px ${v.color}55` : '0 10px 30px rgba(0,0,0,.6)',
          transition: 'all .3s ease',
        }}
      >
        <div className="venues-cardpad p-4 text-center relative">
          {vLocked && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1" style={{ background: 'rgba(0,0,0,.78)' }}>
              <div className="w-14 h-14 rounded-full flex items-center justify-center border-2 border-yellow-400" style={{ background: 'radial-gradient(circle at 35% 30%, #475569, #0f172a)' }}>
                <Lock size={28} className="text-yellow-300" />
              </div>
              <div className="font-black text-sm">Membuka di {v.trophyReq} 🏆</div>
              <div className="text-xs text-white/60">Trofi Anda: {player.trophies}</div>
            </div>
          )}
          {/* cincin ruangan */}
          <div className="absolute top-2 right-2 flex flex-col items-center" title={gotRing ? 'Cincin juara didapat' : 'Menang di ruangan ini untuk cincin juara'}>
            <span className="text-3xl leading-none" style={{ filter: gotRing ? 'drop-shadow(0 0 7px rgba(245,197,24,.95))' : 'grayscale(1) opacity(.45)' }}>💍</span>
            <span className={`text-[8px] font-black ${gotRing ? 'text-yellow-300' : 'text-white/45'}`}>{gotRing ? 'CINCIN ✓' : 'CINCIN'}</span>
          </div>
          <div className="text-[10px] font-bold tracking-[.35em] text-white/60">ISTANA VIRTUAL</div>
          <div className="venue-name font-cinzel font-black text-3xl sm:text-4xl" style={{ color: v.color === '#dc2626' ? '#fca5a5' : '#fff', textShadow: `0 2px 0 #000, 0 0 22px ${v.color}` }}>
            {v.name}
          </div>
          <div className="venue-sub font-black text-lg text-yellow-300">{v.sub}</div>
          <div className="venue-stats flex items-center justify-center gap-3 mt-2 text-xs font-bold">
            <span className="bg-black/50 rounded-lg px-2 py-1">Menang: {player.wins} 🏆</span>
            <span className="bg-yellow-500 text-black rounded-lg px-2 py-1">{player.trophies}/100 🏆</span>
            <span className="bg-black/50 rounded-lg px-2 py-1">Kalah: {player.losses}</span>
          </div>
          <div className="venue-info mt-3 rounded-xl p-3 border border-white/15" style={{ background: 'rgba(0,0,0,.42)' }}>
            <div className="venue-reward font-black text-xl">Hadiah: {formatCoins(v.reward)} 🪙</div>
            <div className="font-black mt-1">Biaya masuk: {formatCoins(v.entry)} 🪙</div>
            <div className="text-xs text-white/55 mt-0.5">🤖 {v.desc}</div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="venues-root relative w-full min-h-full flex flex-col overflow-hidden" style={{ backgroundImage: "linear-gradient(180deg, rgba(2,10,45,.55), rgba(2,10,45,.35) 45%, rgba(2,6,30,.72)), url('/menu-bg.webp')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
      {/* bola besar dekorasi latar meja biru */}
      <div className="absolute -right-10 -top-8 opacity-70 pointer-events-none rotate-12"><BallIcon n={8} size={150} /></div>
      <div className="absolute -left-12 bottom-6 opacity-60 pointer-events-none -rotate-12"><BallIcon n={9} size={130} /></div>
      <div className="absolute right-[16%] bottom-2 opacity-50 pointer-events-none hidden sm:block"><BallIcon n={1} size={74} /></div>
      <div className="relative z-10 flex flex-col min-h-full">
      <TopBar compact />
      <div className="venues-title flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg" style={{ textShadow: '0 2px 6px #000' }}>⚔️ Main 1 lawan 1</h2>
        <div className="flex-1" />
      </div>

      {/* carousel ruangan: kartu tengah besar, kiri kanan sebagian terlihat */}
      <div className="venues-body flex-1 flex flex-col items-center justify-center px-3 py-2 w-full">
        <div className="venues-cardwrap relative flex items-center justify-center w-full">
          {card(prev, 'left')}
          {card(venue, 'center')}
          {card(next, 'right')}
          <button onClick={() => setSel((sel + VENUES.length - 1) % VENUES.length)} aria-label="Ruangan sebelumnya" className="venues-arrow btn-glossy z-20 w-10 h-16 rounded-xl border border-white/30 text-2xl font-black" style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', background: 'rgba(5,10,35,.75)' }}>‹</button>
          <button onClick={() => setSel((sel + 1) % VENUES.length)} aria-label="Ruangan berikutnya" className="venues-arrow btn-glossy z-20 w-10 h-16 rounded-xl border border-white/30 text-2xl font-black" style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', background: 'rgba(5,10,35,.75)' }}>›</button>
        </div>

        <div className="venues-dots flex gap-1.5 mt-2 relative z-10">
          {VENUES.map((v, i) => (
            <button key={v.id} onClick={() => setSel(i)} aria-label={v.name} className="rounded-full transition-all" style={{ width: i === sel ? 22 : 9, height: 9, background: i === sel ? '#f5c518' : 'rgba(255,255,255,.3)', boxShadow: '0 1px 4px rgba(0,0,0,.6)' }} />
          ))}
        </div>

        <button
          onClick={() => {
            if (locked) { showToast(`Butuh ${venue.trophyReq} trofi untuk membuka!`); return; }
            if (!afford) { showToast('Koin tidak cukup! Klaim imbalan gratis dulu.'); setScreen('rewards'); return; }
            setMatching(true);
          }}
          disabled={locked}
          className="venues-play btn-glossy relative z-10 mt-3 rounded-2xl px-10 py-3.5 font-black text-xl border-2 border-green-300 flex items-center gap-2 disabled:opacity-40"
          style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 4px 0 rgba(0,0,0,.45), 0 8px 28px rgba(34,197,94,.45)' }}
        >
          <Play size={22} /> MAIN SEKARANG
        </button>
        <div className="venues-note relative z-10 text-[11px] text-white/65 mt-1.5 font-semibold" style={{ textShadow: '0 1px 4px #000' }}>Menangkan semua trofi untuk mendapatkan cincin juara 💍</div>
      </div>
      </div>
      {matching && (
        <MatchmakingOverlay
          venueName={`${venue.name} • ${venue.sub}`}
          reward={venue.reward}
          entry={venue.entry}
          baseLevel={Math.max(1, player.level + sel)}
          onCancel={() => setMatching(false)}
          onReady={(bot) => {
            setMatching(false);
            startGame({ mode: 'vsAI', venueId: venue.id, botName: bot.name, botAvatar: bot.avatar, botSkill: Math.min(0.9, botSkill), botLevel: bot.level, botCueId: bot.cueId, entry: venue.entry, reward: venue.reward, xpReward: 50 + sel * 25 });
          }}
        />
      )}
    </div>
  );
}

// ================= MEMILIH LAWAN (komputer) =================
const BOT_POOL: { name: string; avatar: string; country: string }[] = [
  { name: 'Bima Sakti', avatar: '🦁', country: 'ID' },
  { name: 'Sinta Dewi', avatar: '🦊', country: 'ID' },
  { name: 'Gatot Kaca', avatar: '🐯', country: 'ID' },
  { name: 'Raja Tega', avatar: '🤴', country: 'ID' },
  { name: 'Dewi Lestari', avatar: '🦋', country: 'ID' },
  { name: 'Arjuna Wira', avatar: '🦅', country: 'ID' },
  { name: 'Putri Ayu', avatar: '🐰', country: 'ID' },
  { name: 'Rangga Saputra', avatar: '🐺', country: 'ID' },
  { name: 'Nadia Putri', avatar: '🐱', country: 'MY' },
  { name: 'Fajar Nugroho', avatar: '🦉', country: 'ID' },
  { name: 'Laras Wulandari', avatar: '🦢', country: 'ID' },
  { name: 'Bagas Pratama', avatar: '🐻', country: 'SG' },
  { name: 'Ratu Bilqis', avatar: '👸', country: 'ID' },
  { name: 'Yusuf Hamka', avatar: '🦌', country: 'ID' },
  { name: 'Intan Permata', avatar: '💎', country: 'ID' },
  { name: 'Dimas Aditya', avatar: '🐲', country: 'ID' },
];

function MatchmakingOverlay({ venueName, reward, entry, baseLevel, onCancel, onReady }: {
  venueName: string; reward: number; entry: number; baseLevel: number;
  onCancel: () => void; onReady: (bot: { name: string; avatar: string; level: number; cueId: string }) => void;
}) {
  const { player } = useGame();
  const [phase, setPhase] = useState<'search' | 'locked' | 'pot' | 'count'>('search');
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * BOT_POOL.length));
  const [count, setCount] = useState(3);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const doneRef = useRef(false);
  const idxRef = useRef(idx);
  idxRef.current = idx;
  const bot = BOT_POOL[idx];
  const botLevel = Math.max(1, baseLevel + ((idx * 7) % 5) - 2);
  const myCue = CUES.find(c => c.id === player.selectedCue) || CUES[0];
  const candidateCues = useMemo(() => {
    let last = '';
    try { last = localStorage.getItem('istana-billiard-last-bot-cue') || ''; } catch {}
    return BOT_POOL.map((_, i) => pickBotCue(Math.max(1, baseLevel + ((i * 7) % 5) - 2), player.selectedCue, last));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const botCue = candidateCues[idx];
  const myCountry = COUNTRIES.find(c => c.code === player.country) || COUNTRIES[0];
  const botCountry = COUNTRIES.find(c => c.code === bot.country) || COUNTRIES[0];

  useEffect(() => {
    // kandidat berganti cepat lalu melambat, terkunci, hitung mundur, masuk meja
    let delay = 80;
    let elapsed = 0;
    const step = () => {
      if (doneRef.current) return;
      elapsed += delay;
      if (elapsed >= 2300) {
        setPhase('locked');
        onLockedSound();
        timers.current.push(setTimeout(() => {
          if (doneRef.current) return;
          // koin taruhan mengalir dari kedua pemain ke pot tengah
          setPhase('pot');
          [0, 130, 260, 390, 520].forEach((d, i) => timers.current.push(setTimeout(() => { if (!doneRef.current) onCoinSound(i); }, d)));
          timers.current.push(setTimeout(() => {
          if (doneRef.current) return;
          setPhase('count');
          onCountdownSound(false);
          let c = 3;
          setCount(c);
          const tick = () => {
            if (doneRef.current) return;
            c -= 1;
            if (c <= 0) {
              onCountdownSound(true); onCueSound(0.45);
              doneRef.current = true;
              const lockedIdx = idxRef.current;
              try { localStorage.setItem('istana-billiard-last-bot-cue', candidateCues[lockedIdx].id); } catch {}
              onReady({ name: BOT_POOL[lockedIdx].name, avatar: BOT_POOL[lockedIdx].avatar, level: Math.max(1, baseLevel + ((lockedIdx * 7) % 5) - 2), cueId: candidateCues[lockedIdx].id });
              return;
            }
            setCount(c);
            onCountdownSound(false);
            timers.current.push(setTimeout(tick, 650));
          };
          timers.current.push(setTimeout(tick, 650));
          }, 1150));
        }, 850));
        return;
      }
      onSearchTickSound(Math.min(1, elapsed / 2300));
      setIdx(i => {
        let n = Math.floor(Math.random() * BOT_POOL.length);
        if (n === i) n = (n + 1) % BOT_POOL.length;
        idxRef.current = n;
        return n;
      });
      delay = Math.min(340, delay * 1.16);
      timers.current.push(setTimeout(step, delay));
    };
    timers.current.push(setTimeout(step, delay));
    const saved = timers.current;
    return () => { doneRef.current = true; saved.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancel = () => { doneRef.current = true; timers.current.forEach(clearTimeout); onCancel(); };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-3 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 50% 30%, #1e3a8a 0%, #0a1440 55%, #04081f 100%)' }}>
      {/* sinar berputar */}
      <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none match-rays" style={{ width: '160vmax', height: '160vmax', background: 'repeating-conic-gradient(from 0deg, rgba(245,197,24,.07) 0deg 6deg, transparent 6deg 14deg)', maskImage: 'radial-gradient(circle, #000 0%, transparent 55%)', WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 55%)' }} />
      <div className="relative text-center">
        <div className="font-cinzel font-black text-2xl sm:text-3xl text-gold-grad">
          {phase === 'search' ? 'Mencari Lawan...' : phase === 'locked' ? 'Lawan Ditemukan!' : phase === 'pot' ? 'Taruhan Masuk Pot!' : 'Bersiap!'}
        </div>
        <div className="text-xs sm:text-sm font-bold text-white/70 mt-1">{venueName} • Hadiah {formatCoins(reward)} 🪙 • Biaya masuk {formatCoins(entry)} 🪙</div>
        <div className="text-[10px] font-bold text-cyan-300/90 mt-0.5">🤖 Lawan komputer</div>
      </div>

      <div className="relative flex items-stretch justify-center gap-2 sm:gap-4 mt-4 w-full max-w-2xl">
        {/* pemain */}
        <div className="flex-1 max-w-[240px] rounded-3xl border-[3px] border-cyan-400 p-3 text-center" style={{ background: 'linear-gradient(180deg, rgba(14,60,110,.9), rgba(5,15,45,.95))', boxShadow: '0 0 30px rgba(34,211,238,.35)' }}>
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-2xl overflow-hidden border-[3px] border-yellow-400 flex items-center justify-center text-5xl" style={{ background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)' }}>
            {player.avatar ? <img src={player.avatar} alt="" className="w-full h-full object-cover" /> : <span>{player.profileEmoji || '🤴'}</span>}
          </div>
          <div className="font-black text-base sm:text-lg mt-2 truncate">{player.name}</div>
          <div className="flex items-center justify-center gap-1.5 mt-1">
            <span className="text-[11px] font-black bg-yellow-500 text-black rounded-full px-2 py-0.5">⭐ Lv.{player.level}</span>
            <span className="text-[11px] font-bold text-white/80">{myCountry.flag} {myCountry.name}</span>
          </div>
          <div className="mt-2 px-1"><CueStickVisual gradient={myCue.gradient} shaft={myCue.shaft} height={13} /></div>
          <div className="text-[10px] font-bold text-cyan-200 truncate mt-0.5">🥢 {myCue.name}</div>
        </div>

        {/* VS / hitung mundur */}
        <div className="flex flex-col items-center justify-center shrink-0 w-16 sm:w-24">
          {phase === 'count' ? (
            <div key={count} className="match-count font-cinzel font-black text-6xl sm:text-7xl text-gold-grad">{count}</div>
          ) : phase === 'pot' ? (
            <div className="relative flex flex-col items-center">
              {/* koin mengalir dari kiri dan kanan ke pot tengah */}
              {[0, 1, 2, 3].map(i => (
                <span key={`l${i}`} className="match-coin-left absolute text-xl sm:text-2xl" style={{ animationDelay: `${i * 0.13}s`, top: -6 + (i % 2) * 14 }}>🪙</span>
              ))}
              {[0, 1, 2, 3].map(i => (
                <span key={`r${i}`} className="match-coin-right absolute text-xl sm:text-2xl" style={{ animationDelay: `${0.06 + i * 0.13}s`, top: -6 + (i % 2) * 14 }}>🪙</span>
              ))}
              <div className="match-pot-pop rounded-2xl border-2 border-yellow-400 px-3 py-1.5 text-center" style={{ background: 'linear-gradient(180deg,#3a2a05,#14102a)', boxShadow: '0 0 26px rgba(245,197,24,.55)' }}>
                <div className="text-[9px] font-black tracking-[.25em] text-yellow-200">POT</div>
                <div className="font-black text-yellow-300 text-lg sm:text-2xl leading-none whitespace-nowrap">🪙 {formatCoins(reward)}</div>
                <div className="text-[10px] font-bold text-white/70 mt-0.5 whitespace-nowrap">-{formatCoins(entry)} + -{formatCoins(entry)}</div>
              </div>
            </div>
          ) : (
            <div className={`font-cinzel font-black italic text-4xl sm:text-6xl ${phase === 'locked' ? 'match-vs-pop' : ''}`} style={{ color: '#fff', textShadow: '0 0 18px rgba(245,197,24,.9), 0 3px 0 #7a5200' }}>VS</div>
          )}
          {phase === 'search' && (
            <div className="flex gap-1 mt-3">
              {[0, 1, 2].map(i => <span key={i} className="match-dot w-2.5 h-2.5 rounded-full bg-yellow-400" style={{ animationDelay: `${i * 0.18}s` }} />)}
            </div>
          )}
          {phase === 'locked' && <div className="text-2xl mt-2">🔒</div>}
        </div>

        {/* lawan berganti-ganti */}
        <div key={phase === 'search' ? idx : 'locked'} className={`flex-1 max-w-[240px] rounded-3xl border-[3px] p-3 text-center ${phase === 'search' ? 'match-card-in' : 'match-locked'}`} style={{ borderColor: phase === 'search' ? 'rgba(255,255,255,.35)' : '#f5c518', background: 'linear-gradient(180deg, rgba(110,25,25,.9), rgba(45,5,15,.95))', boxShadow: phase === 'search' ? 'none' : '0 0 34px rgba(245,197,24,.5)' }}>
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-2xl overflow-hidden border-[3px] flex items-center justify-center text-5xl" style={{ borderColor: phase === 'search' ? 'rgba(255,255,255,.4)' : '#f5c518', background: 'linear-gradient(180deg,#5e1a1a,#2a0505)' }}>
            <span style={{ filter: phase === 'search' ? 'saturate(.9)' : 'none' }}>{bot.avatar}</span>
          </div>
          <div className="font-black text-base sm:text-lg mt-2 truncate">{phase === 'search' ? bot.name : bot.name}</div>
          <div className="flex items-center justify-center gap-1.5 mt-1">
            <span className="text-[11px] font-black bg-yellow-500 text-black rounded-full px-2 py-0.5">⭐ Lv.{botLevel}</span>
            <span className="text-[11px] font-bold text-white/80">{botCountry.flag} {botCountry.name}</span>
          </div>
          <div className="mt-2 px-1"><CueStickVisual gradient={botCue.gradient} shaft={botCue.shaft} height={13} /></div>
          <div className="text-[10px] font-bold text-yellow-200 truncate mt-0.5">🥢 {botCue.name}</div>
        </div>
      </div>

      <button onClick={cancel} className="btn-glossy relative mt-5 rounded-2xl px-8 py-3 font-black text-base border-2 border-red-300 flex items-center gap-2" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)', boxShadow: '0 4px 0 rgba(0,0,0,.45)' }}>
        <X size={18} strokeWidth={3} /> BATAL
      </button>
      <div className="relative text-[11px] text-white/50 font-semibold mt-2">Biaya masuk baru dipotong saat pertandingan dimulai</div>
    </div>
  );
}

// ================= EVENT LEVELS 1-50 =================
export function EventScreen() {
  const { player, setScreen, startGame, showToast } = useGame();
  const progress = Math.round((player.unlockedLevel - 1) / 50 * 100);

  return (
    <div className="w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #4c1d95 0%, #0a1440 50%, #04081f 100%)' }}>
      <TopBar compact />
      <div className="flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg">🏆 Main Acara — Tantangan 1–50</h2>
      </div>
      <div className="px-3 mt-2">
        <div className="rounded-xl p-2.5 border border-purple-400/40" style={{ background: 'rgba(0,0,0,.35)' }}>
          <div className="flex justify-between text-xs font-bold mb-1"><span>Progres Tantangan</span><span>{player.unlockedLevel - 1}/50 • {progress}%</span></div>
          <div className="h-3 rounded-full bg-black/60 border border-white/20 overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#c084fc,#7c3aed,#f5c518)', boxShadow: '0 0 8px #a855f7' }} />
          </div>
        </div>
      </div>
      <div className="nice-scroll flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 max-w-5xl mx-auto pb-8">
          {LEVELS.map(lv => {
            const unlocked = lv.level <= player.unlockedLevel;
            const done = lv.level < player.unlockedLevel;
            const afford = player.coins >= lv.entry;
            return (
              <button
                key={lv.level}
                disabled={!unlocked}
                onClick={() => {
                  if (!afford) { showToast('Koin tidak cukup untuk level ini!'); return; }
                  const lastBotCue = (() => { try { return localStorage.getItem('istana-billiard-last-bot-cue') || ''; } catch { return ''; } })();
                  const botCue = pickBotCue(lv.level, player.selectedCue, lastBotCue);
                  try { localStorage.setItem('istana-billiard-last-bot-cue', botCue.id); } catch {}
                  startGame({ mode: 'event', level: lv.level, botName: lv.botName, botAvatar: lv.botAvatar, botSkill: lv.skill, botLevel: lv.level, botCueId: botCue.id, entry: lv.entry, reward: lv.reward, xpReward: lv.xp });
                }}
                className={`relative rounded-2xl p-2.5 border-2 text-left transition-transform ${unlocked ? 'hover:scale-[1.03]' : 'opacity-70'}`}
                style={{
                  background: done ? 'linear-gradient(180deg, rgba(34,197,94,.25), rgba(5,20,10,.8))' : unlocked ? 'linear-gradient(180deg,#2a1a5e,#12083a)' : 'rgba(255,255,255,.04)',
                  borderColor: done ? '#4ade80' : unlocked ? '#a855f7' : 'rgba(255,255,255,.12)',
                }}
              >
                {!unlocked && <div className="absolute inset-0 rounded-2xl flex items-center justify-center" style={{ background: 'rgba(0,0,0,.55)' }}><Lock size={22} className="text-white/60" /></div>}
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm px-2 py-0.5 rounded-lg" style={{ background: done ? '#16a34a' : '#7c3aed' }}>Lv.{lv.level}</span>
                  {done && <Check size={16} className="text-green-400" />}
                </div>
                <div className="text-2xl my-1 text-center">{unlocked ? lv.botAvatar : '❓'}</div>
                <div className="text-xs font-bold text-center truncate">{unlocked ? lv.botName : 'Terkunci'}</div>
                <div className="flex justify-between text-[10px] font-bold mt-1.5 text-white/70">
                  <span>🎟️ {formatCoins(lv.entry)}</span>
                  <span className="text-yellow-300">🏆 {formatCoins(lv.reward)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${lv.skill * 100}%`, background: lv.skill > 0.7 ? '#ef4444' : lv.skill > 0.45 ? '#f59e0b' : '#22c55e' }} />
                </div>
                <div className="text-[9px] text-white/50 font-bold mt-0.5 text-center">Kesulitan {Math.round(lv.skill * 100)}%</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ================= MINIGAMES =================
export function MinigameScreen() {
  const { setScreen } = useGame();
  const [tab, setTab] = useState<'spin' | 'dice'>('spin');
  return (
    <div className="w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #0a8a76 0%, #0a1440 50%, #04081f 100%)' }}>
      <TopBar compact />
      <div className="flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg">🎲 Main Minigame</h2>
      </div>
      <div className="flex gap-2 px-3 mt-2 max-w-lg mx-auto w-full">
        <button onClick={() => setTab('spin')} className={`btn-glossy flex-1 rounded-xl py-2.5 font-black border-2 text-sm ${tab === 'spin' ? 'border-yellow-300' : 'border-white/15 opacity-60'}`} style={{ background: tab === 'spin' ? 'linear-gradient(180deg,#f59e0b,#b45309)' : 'rgba(255,255,255,.05)' }}>🎡 Roda Keberuntungan</button>
        <button onClick={() => setTab('dice')} className={`btn-glossy flex-1 rounded-xl py-2.5 font-black border-2 text-sm ${tab === 'dice' ? 'border-yellow-300' : 'border-white/15 opacity-60'}`} style={{ background: tab === 'dice' ? 'linear-gradient(180deg,#0ea5e9,#0369a1)' : 'rgba(255,255,255,.05)' }}>🎲 Tebak Dadu</button>
      </div>
      <div className="flex-1 flex items-start justify-center p-3">
        {tab === 'spin' ? <LuckySpin /> : <DiceGame />}
      </div>
    </div>
  );
}

function LuckySpin() {
  const { player, addCoins, showToast } = useGame();
  const prizes = [100, 250, 50, 500, 150, 1000, 200, 750];
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spins, setSpins] = useState(0);

  function spin() {
    if (spinning) return;
    const cost = spins === 0 ? 0 : 100;
    if (player.coins < cost) { showToast('Koin tidak cukup (100 🪙)!'); return; }
    if (cost) addCoins(-cost);
    setSpins(s => s + 1);
    setSpinning(true);
    const idx = Math.floor(Math.random() * prizes.length);
    const target = 360 * 6 + (360 - (idx * 45 + 22.5));
    setAngle(a => a + target + (Math.random() * 20 - 10));
    setTimeout(() => {
      setSpinning(false);
      // compute winner from final angle
      const final = (angle + target) % 360;
      const winIdx = Math.floor(((360 - final) % 360) / 45) % prizes.length;
      const prize = prizes[winIdx];
      addCoins(prize);
      showToast(`🎉 Menang ${prize} koin!`);
    }, 3200);
  }

  return (
    <div className="w-full max-w-sm rounded-3xl p-5 border-2 border-yellow-500 text-center" style={{ background: 'linear-gradient(180deg,#1c2658,#080d2a)', boxShadow: '0 10px 40px rgba(0,0,0,.6)' }}>
      <div className="font-black text-lg mb-1">🎡 Roda Keberuntungan</div>
      <div className="text-xs text-white/60 mb-3">{spins === 0 ? 'Putaran pertama GRATIS! 🎉' : 'Biaya putar: 100 🪙'}</div>
      <div className="relative w-56 h-56 mx-auto">
        <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 text-3xl">🔻</div>
        <div className="w-full h-full rounded-full border-4 border-yellow-400 overflow-hidden transition-transform" style={{ transform: `rotate(${angle}deg)`, transitionDuration: spinning ? '3s' : '0s', transitionTimingFunction: 'cubic-bezier(.15,.8,.25,1)', background: 'conic-gradient(#ef4444 0 45deg, #f59e0b 45deg 90deg, #22c55e 90deg 135deg, #3b82f6 135deg 180deg, #a855f7 180deg 225deg, #ec4899 225deg 270deg, #14b8a6 270deg 315deg, #eab308 315deg 360deg)', boxShadow: '0 0 30px rgba(245,197,24,.4)' }}>
          {prizes.map((p, i) => (
            <div key={i} className="absolute font-black text-white text-xs" style={{ left: '50%', top: '50%', transform: `rotate(${i * 45 + 22.5}deg) translateY(-88px)`, textShadow: '0 1px 2px #000' }}>{p}</div>
          ))}
        </div>
        <button onClick={spin} disabled={spinning} className="btn-glossy absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full font-black text-sm border-4 border-white" style={{ background: 'linear-gradient(180deg,#f5c518,#b8860b)', color: '#000' }}>
          {spinning ? '...' : 'PUTAR'}
        </button>
      </div>
      <div className="text-xs text-white/50 mt-3">Koin Anda: <b className="text-yellow-300">{formatCoins(player.coins)} 🪙</b></div>
    </div>
  );
}

function DiceGame() {
  const { player, addCoins, showToast } = useGame();
  const [bet, setBet] = useState(50);
  const [guess, setGuess] = useState<'ganjil' | 'genap'>('ganjil');
  const [dice, setDice] = useState<[number, number]>([3, 4]);
  const [rolling, setRolling] = useState(false);
  const [lastWin, setLastWin] = useState<boolean | null>(null);

  function roll() {
    if (rolling) return;
    if (player.coins < bet) { showToast('Koin tidak cukup!'); return; }
    addCoins(-bet);
    setRolling(true);
    setLastWin(null);
    let ticks = 0;
    const iv = setInterval(() => {
      setDice([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
      if (++ticks > 10) {
        clearInterval(iv);
        const d1 = 1 + Math.floor(Math.random() * 6);
        const d2 = 1 + Math.floor(Math.random() * 6);
        setDice([d1, d2]);
        setRolling(false);
        const sum = d1 + d2;
        const isOdd = sum % 2 === 1;
        const win = (guess === 'ganjil') === isOdd;
        setLastWin(win);
        if (win) { addCoins(bet * 2); showToast(`🎉 Total ${sum} — Menang ${bet * 2} koin!`); }
        else showToast(`😞 Total ${sum} — Coba lagi!`);
      }
    }, 90);
  }

  const faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  return (
    <div className="w-full max-w-sm rounded-3xl p-5 border-2 border-cyan-400 text-center" style={{ background: 'linear-gradient(180deg,#0c2a4a,#060d20)', boxShadow: '0 10px 40px rgba(0,0,0,.6)' }}>
      <div className="font-black text-lg mb-1 flex items-center justify-center gap-2"><Dices size={20} /> Tebak Ganjil / Genap</div>
      <div className="text-xs text-white/60 mb-3">Tebak total 2 dadu. Menang = 2x lipat!</div>
      <div className="flex justify-center gap-3 my-4">
        {dice.map((d, i) => (
          <div key={i} className={`w-20 h-20 rounded-2xl flex items-center justify-center text-5xl border-2 ${rolling ? 'animate-bounce' : ''}`} style={{ background: 'linear-gradient(180deg,#fff,#cbd5e1)', borderColor: lastWin === null ? '#fff' : lastWin ? '#4ade80' : '#ef4444', boxShadow: '0 6px 18px rgba(0,0,0,.5)' }}>
            {faces[d - 1]}
          </div>
        ))}
      </div>
      <div className="text-sm font-bold mb-2">Total: <span className="text-yellow-300 text-lg">{dice[0] + dice[1]}</span> ({(dice[0] + dice[1]) % 2 === 1 ? 'Ganjil' : 'Genap'})</div>
      <div className="flex gap-2 mb-2">
        {(['ganjil', 'genap'] as const).map(g => (
          <button key={g} onClick={() => setGuess(g)} className={`btn-glossy flex-1 rounded-xl py-2.5 font-black border-2 capitalize ${guess === g ? 'border-yellow-300' : 'border-white/15 opacity-60'}`} style={{ background: guess === g ? 'linear-gradient(180deg,#f59e0b,#b45309)' : 'rgba(255,255,255,.05)' }}>
            {g === 'ganjil' ? '🔴 Ganjil' : '🔵 Genap'}
          </button>
        ))}
      </div>
      <div className="flex gap-2 mb-3">
        {[50, 100, 250, 500].map(b => (
          <button key={b} onClick={() => setBet(b)} className={`flex-1 rounded-lg py-1.5 text-xs font-black border ${bet === b ? 'border-cyan-300 text-cyan-200' : 'border-white/15 text-white/50'}`} style={{ background: bet === b ? 'rgba(34,211,238,.15)' : 'transparent' }}>{b}</button>
        ))}
      </div>
      <button onClick={roll} disabled={rolling} className="btn-glossy w-full rounded-xl py-3 font-black text-lg border-2 border-cyan-300 disabled:opacity-50" style={{ background: 'linear-gradient(180deg,#22d3ee,#0369a1)' }}>
        {rolling ? 'Mengocok...' : `🎲 KOCOK (${bet} 🪙)`}
      </button>
      <div className="text-xs text-white/50 mt-2">Koin: <b className="text-yellow-300">{formatCoins(player.coins)} 🪙</b></div>
    </div>
  );
}

// ================= LEADERBOARD =================
export function LeaderboardScreen() {
  const { setScreen } = useGame();
  const [time, setTime] = useState('Minggu Ini');
  return (
    <div className="w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #1e3a8a 0%, #0a1440 45%, #04081f 100%)' }}>
      <TopBar compact />
      <div className="flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg">🏆 Papan Peringkat</h2>
      </div>
      <div className="flex gap-2 px-3 mt-2">
        {['Hari Ini', 'Minggu Ini', 'Sepanjang Masa'].map(t => (
          <button key={t} onClick={() => setTime(t)} className={`flex-1 rounded-xl py-2 text-xs font-black border ${time === t ? 'border-yellow-300 text-yellow-200' : 'border-white/15 text-white/50'}`} style={{ background: time === t ? 'rgba(245,197,24,.15)' : 'transparent' }}>{t}</button>
        ))}
      </div>
      <div className="nice-scroll flex-1 overflow-y-auto p-3 space-y-2 max-w-xl mx-auto w-full pb-8">
        {LEADERBOARD.map(p => (
          <div key={p.rank} className="flex items-center gap-2.5 rounded-2xl p-2.5 border-2" style={{ background: p.you ? 'linear-gradient(180deg, rgba(245,197,24,.2), rgba(60,40,0,.4))' : 'linear-gradient(180deg, rgba(40,50,100,.5), rgba(12,16,40,.7))', borderColor: p.you ? '#f5c518' : p.rank <= 3 ? ['#f5c518', '#cbd5e1', '#d97706'][p.rank - 1] : 'rgba(255,255,255,.1)' }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black" style={{ background: p.rank === 1 ? 'linear-gradient(180deg,#f5c518,#8a6100)' : p.rank === 2 ? 'linear-gradient(180deg,#e2e8f0,#64748b)' : p.rank === 3 ? 'linear-gradient(180deg,#d97706,#78350f)' : 'rgba(255,255,255,.08)', color: p.rank <= 3 ? '#000' : '#fff' }}>
              {p.rank}
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl border border-white/20" style={{ background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)' }}>{p.avatar}</div>
            <div className="flex-1 min-w-0">
              <div className="font-black text-sm truncate">{p.name} {p.you && <span className="text-[10px] bg-yellow-500 text-black px-1.5 py-0.5 rounded-md ml-1">ANDA</span>}</div>
              <div className="text-[11px] text-cyan-300 font-bold">Level {p.level}</div>
            </div>
            <div className="text-right">
              <div className="font-black text-yellow-300 text-sm flex items-center gap-1"><Trophy size={13} /> {p.trophy.toLocaleString('id-ID')}</div>
              <div className="text-[10px] text-white/50">trofi • {time}</div>
            </div>
          </div>
        ))}
        <div className="text-center text-[11px] text-white/40">⏳ Berakhir dalam 2h 4j 25mnt • Menangkan trofi di 1 lawan 1!</div>
      </div>
    </div>
  );
}

// ================= REWARDS =================
export function RewardsScreen() {
  const { player, setScreen, claimDaily, addCoins, showToast } = useGame();
  const [claimed, setClaimed] = useState<string[]>([]);
  const dailyDone = player.lastDaily === new Date().toDateString();

  const missions = [
    { id: 'm1', icon: '🎱', title: 'Main 1 Pertandingan', desc: `Menang: ${player.wins} • Main terus!`, reward: 150, can: player.wins >= 1 },
    { id: 'm2', icon: '🏆', title: 'Kumpulkan 5 Trofi', desc: `Trofi: ${player.trophies}/5`, reward: 300, can: player.trophies >= 5 },
    { id: 'm3', icon: '🥢', title: 'Kolektor Cue', desc: `Cue dimiliki: ${player.ownedCues.length}`, reward: 200, can: player.ownedCues.length >= 2 },
    { id: 'm4', icon: '⭐', title: 'Naik Level 3', desc: `Level: ${player.level}`, reward: 400, can: player.level >= 3 },
  ];

  return (
    <div className="w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #7c3aed 0%, #0a1440 50%, #04081f 100%)' }}>
      <TopBar compact />
      <div className="flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg">🎁 Imbalan Gratis</h2>
        <span className="text-[10px] font-black bg-green-500 px-2 py-0.5 rounded-full">Misi Baru!</span>
      </div>
      <div className="nice-scroll flex-1 overflow-y-auto p-3 space-y-2.5 max-w-xl mx-auto w-full pb-8">
        {/* daily */}
        <div className="rounded-2xl p-4 border-2 border-yellow-400 text-center" style={{ background: 'linear-gradient(180deg, rgba(120,85,0,.4), rgba(20,15,0,.6))', boxShadow: '0 0 24px rgba(245,197,24,.25)' }}>
          <div className="text-4xl">🎁</div>
          <div className="font-black">Hadiah Harian</div>
          <div className="text-sm text-white/70 font-semibold">+500 🪙 & +1 💵 setiap hari!</div>
          <button
            onClick={() => { if (claimDaily()) showToast('🎁 +500 Koin & +1 Uang diklaim!'); else showToast('Sudah diklaim hari ini!'); }}
            disabled={dailyDone}
            className="btn-glossy mt-2 rounded-xl px-8 py-2.5 font-black border-2 border-green-300 disabled:opacity-50"
            style={{ background: dailyDone ? 'rgba(255,255,255,.08)' : 'linear-gradient(180deg,#4ade80,#15803d)' }}
          >
            {dailyDone ? '✓ Sudah Diklaim' : 'KLAIM SEKARANG'}
          </button>
        </div>
        {/* missions */}
        <div className="font-black text-sm flex items-center gap-1.5"><Star size={14} className="text-yellow-400" /> Misi Harian</div>
        {missions.map(m => {
          const done = claimed.includes(m.id);
          return (
            <div key={m.id} className="flex items-center gap-3 rounded-2xl p-3 border border-white/15" style={{ background: 'linear-gradient(180deg, rgba(40,50,100,.5), rgba(12,16,40,.7))' }}>
              <div className="text-3xl">{m.icon}</div>
              <div className="flex-1 min-w-0">
                <div className="font-black text-sm">{m.title}</div>
                <div className="text-[11px] text-white/55">{m.desc}</div>
                <div className="text-xs font-bold text-yellow-300">+{m.reward} 🪙</div>
              </div>
              <button
                disabled={done || !m.can}
                onClick={() => { addCoins(m.reward); setClaimed([...claimed, m.id]); showToast(`🎉 +${m.reward} koin!`); }}
                className="btn-glossy rounded-xl px-4 py-2 font-black text-sm border-2 disabled:opacity-40 shrink-0"
                style={{ background: done ? 'rgba(255,255,255,.08)' : m.can ? 'linear-gradient(180deg,#4ade80,#15803d)' : 'rgba(255,255,255,.05)', borderColor: m.can && !done ? '#86efac' : 'rgba(255,255,255,.15)' }}
              >
                {done ? '✓' : m.can ? 'Klaim' : '🔒'}
              </button>
            </div>
          );
        })}
        {/* invite */}
        <div className="rounded-2xl p-3 border border-cyan-400/40 flex items-center gap-3" style={{ background: 'rgba(8,80,120,.25)' }}>
          <div className="text-3xl">👥</div>
          <div className="flex-1">
            <div className="font-black text-sm">Undang Teman</div>
            <div className="text-[11px] text-white/60">Dapatkan 200 🪙 per teman yang bergabung!</div>
          </div>
          <button onClick={() => { addCoins(200); showToast('👥 Teman bergabung! +200 koin'); }} className="btn-glossy rounded-xl px-4 py-2 font-black text-sm border-2 border-cyan-300" style={{ background: 'linear-gradient(180deg,#22d3ee,#0369a1)' }}>Undang</button>
        </div>
      </div>
    </div>
  );
}
