import { useState } from 'react';
import { ArrowLeft, Lock, Trophy, Users, Play, Star, Dices, Check } from 'lucide-react';
import { useGame } from '../store/GameContext';
import { VENUES, LEVELS, LEADERBOARD, formatCoins } from '../data/gameData';
import { TopBar } from './MainMenu';
import { CurrencyPill } from './shared';

// ================= 1v1 VENUES =================
export function VenuesScreen() {
  const { player, setScreen, startGame, showToast } = useGame();
  const [sel, setSel] = useState(0);
  const venue = VENUES[sel];
  const locked = player.trophies < venue.trophyReq;
  const afford = player.coins >= venue.entry;

  const botSkill = 0.25 + sel * 0.14;

  return (
    <div className="venues-root w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #1e3a8a 0%, #0a1440 45%, #04081f 100%)' }}>
      <TopBar compact />
      <div className="venues-title flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg">⚔️ Main 1 lawan 1</h2>
        <div className="flex-1" />
        <CurrencyPill icon={<span>🪙</span>} value={formatCoins(player.coins)} color="#f5c518" />
      </div>

      {/* venue carousel */}
      <div className="venues-body flex-1 flex flex-col items-center justify-center px-3 py-2 max-w-3xl mx-auto w-full">
        <div className="venues-cardwrap flex items-center gap-2 w-full justify-center">
          <button onClick={() => setSel((sel + VENUES.length - 1) % VENUES.length)} className="venues-arrow btn-glossy w-10 h-16 rounded-xl border border-white/25 text-2xl font-black" style={{ background: 'rgba(255,255,255,.08)' }}>‹</button>
          <div className="venues-card flex-1 max-w-md rounded-2xl overflow-hidden border-2 border-yellow-500/70" style={{ background: `linear-gradient(180deg, ${venue.color}33, rgba(5,8,25,.9)), linear-gradient(180deg,#16215c,#080d2a)`, boxShadow: `0 10px 40px ${venue.color}44` }}>
            <div className="venues-cardpad p-4 text-center relative">
              {locked && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1" style={{ background: 'rgba(0,0,0,.72)' }}>
                  <Lock size={36} className="text-white/80" />
                  <div className="font-black text-sm">Membuka di {venue.trophyReq} 🏆</div>
                  <div className="text-xs text-white/60">Trofi Anda: {player.trophies}</div>
                </div>
              )}
              <div className="text-xs font-bold tracking-[.3em] text-white/60">DOWNTOWN</div>
              <div className="venue-name font-cinzel font-black text-3xl sm:text-4xl" style={{ color: venue.color === '#dc2626' ? '#fca5a5' : '#fff', textShadow: `0 2px 0 #000, 0 0 20px ${venue.color}` }}>
                {venue.name}
              </div>
              <div className="venue-sub font-black text-lg text-yellow-300">{venue.sub}</div>
              <div className="venue-stats flex items-center justify-center gap-4 mt-2 text-xs font-bold">
                <span className="bg-black/50 rounded-lg px-2 py-1">Menang: {player.wins} 🏆</span>
                <span className="bg-yellow-500 text-black rounded-lg px-2 py-1">{player.trophies}/100 🏆</span>
                <span className="bg-black/50 rounded-lg px-2 py-1">Kalah: {player.losses}</span>
              </div>
              <div className="venue-info mt-3 rounded-xl p-3 border border-white/15" style={{ background: 'rgba(0,0,0,.4)' }}>
                <div className="venue-reward font-black text-xl">Hadiah: {formatCoins(venue.reward)} 🪙</div>
                <div className="text-sm text-white/70 font-semibold mt-1 flex items-center justify-center gap-1"><Users size={14} /> Pemain Online: {venue.online.toLocaleString('id-ID')}</div>
                <div className="font-black mt-1">Biaya masuk: {formatCoins(venue.entry)} 🪙</div>
                <div className="text-xs text-white/50">{venue.desc}</div>
              </div>
            </div>
          </div>
          <button onClick={() => setSel((sel + 1) % VENUES.length)} className="venues-arrow btn-glossy w-10 h-16 rounded-xl border border-white/25 text-2xl font-black" style={{ background: 'rgba(255,255,255,.08)' }}>›</button>
        </div>

        {/* dots */}
        <div className="venues-dots flex gap-1.5 mt-2">
          {VENUES.map((_, i) => (
            <button key={i} onClick={() => setSel(i)} className="rounded-full transition-all" style={{ width: i === sel ? 22 : 9, height: 9, background: i === sel ? '#f5c518' : 'rgba(255,255,255,.25)' }} />
          ))}
        </div>

        <button
          onClick={() => {
            if (locked) { showToast(`Butuh ${venue.trophyReq} trofi untuk membuka!`); return; }
            if (!afford) { showToast('Koin tidak cukup! Klaim imbalan gratis dulu.'); setScreen('rewards'); return; }
            const bots = ['Komputer', 'Bima Sakti', 'Sinta Dewi', 'Gatot Kaca', 'Raja Tega'];
            const avs = ['🤖', '🦁', '🦊', '🐯', '🤴'];
            const bi = Math.floor(Math.random() * bots.length);
            startGame({ mode: 'vsAI', venueId: venue.id, botName: bots[bi], botAvatar: avs[bi], botSkill: Math.min(0.9, botSkill), entry: venue.entry, reward: venue.reward, xpReward: 50 + sel * 25 });
          }}
          disabled={locked}
          className="venues-play btn-glossy mt-3 rounded-2xl px-10 py-3.5 font-black text-xl border-2 border-green-300 flex items-center gap-2 disabled:opacity-40"
          style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 4px 0 rgba(0,0,0,.45), 0 8px 28px rgba(34,197,94,.45)' }}
        >
          <Play size={22} /> MAIN SEKARANG
        </button>
        <div className="venues-note text-[11px] text-white/50 mt-1.5">Menangkan semua trofi untuk mendapatkan cincin juara 💍</div>
      </div>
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
                  startGame({ mode: 'event', level: lv.level, botName: lv.botName, botAvatar: lv.botAvatar, botSkill: lv.skill, entry: lv.entry, reward: lv.reward, xpReward: lv.xp });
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
