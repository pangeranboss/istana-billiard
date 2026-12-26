import { useEffect, useState } from 'react';
import { Crown, Gift, Star, Plus, Sparkles, Smartphone } from 'lucide-react';
import IstanaLogo from './Logo';
import { BigMenuButton, CurrencyPill, AvatarFrame, BallIcon } from './shared';
import { useGame } from '../store/GameContext';
import { formatCoins } from '../data/gameData';
import { MusicButton } from './MusicPanel';

export function TopBar({ compact = false }: { compact?: boolean }) {
  const { player, setScreen, showToast } = useGame();
  const xpPct = Math.min(100, (player.xp / player.xpNext) * 100);

  const iconBtn = 'btn-glossy relative rounded-xl border border-blue-400/40 flex flex-col items-center justify-center gap-0.5 text-white font-bold';
  return (
    <div className="menu-topbar w-full flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 pt-2">
      {/* profile */}
      <button onClick={() => setScreen('profile')} aria-label="Buka profil" className="btn-glossy flex items-center gap-1.5 rounded-xl border border-yellow-500/50 pl-1 pr-1.5 sm:pr-3 py-1 shrink-0 text-left" style={{ background: 'linear-gradient(180deg, rgba(25,35,80,.95), rgba(8,12,40,.95))', boxShadow: '0 3px 10px rgba(0,0,0,.5)' }}>
        <AvatarFrame emoji={player.profileEmoji || '🤴'} image={player.avatar || undefined} level={player.level} size={compact ? 34 : 44} />
        <div className="min-w-0 hidden min-[400px]:block">
          <div className="flex items-center gap-1">
            <Crown size={12} className="text-yellow-400 shrink-0" />
            <span className="font-black text-white text-xs sm:text-base truncate max-w-[70px] sm:max-w-[120px]">{player.name}</span>
          </div>
          <div className="text-[10px] sm:text-xs text-cyan-300 font-bold">Level {player.level}</div>
          <div className="menu-xpbar hidden sm:block w-24 h-2 rounded-full bg-black/60 border border-white/20 overflow-hidden mt-0.5">
            <div className="h-full rounded-full transition-all" style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg,#22d3ee,#2563eb)', boxShadow: '0 0 6px #22d3ee' }} />
          </div>
        </div>
      </button>

      {/* icon buttons */}
      <div className="grid grid-cols-4 gap-1 sm:gap-2">
        {[
          { icon: '🎱', label: 'Cue', dot: true, act: () => setScreen('shop') },
          { icon: '🎁', label: 'Imbalan', dot: true, act: () => setScreen('rewards') },
          { icon: '🏆', label: 'Papan', dot: false, act: () => setScreen('leaderboard') },
          { icon: '🛒', label: 'Toko', dot: false, act: () => setScreen('shop') },
        ].map((b, i) => (
          <button key={i} onClick={b.act} className={`${iconBtn} px-1.5 sm:px-3 py-1.5 sm:py-2 text-[8px] sm:text-[11px]`} style={{ background: 'linear-gradient(180deg, rgba(30,45,110,.9), rgba(10,16,50,.9))' }}>
            {b.dot && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 border border-white text-[10px] font-black flex items-center justify-center">!</span>}
            <span className="text-base sm:text-2xl">{b.icon}</span>
            <span className="leading-none text-center hidden min-[400px]:block">{b.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1" />

      {/* currencies */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div className="hidden min-[500px]:block">
          <CurrencyPill icon={<span>💵</span>} value={formatCoins(player.cash * 25080)} onPlus={() => showToast('Top up Uang segera hadir di istana!')} />
        </div>
        <CurrencyPill icon={<Star size={14} className="text-yellow-900" fill="currentColor" />} value={formatCoins(player.coins)} color="#f5c518" onPlus={() => setScreen('rewards')} />
      </div>
    </div>
  );
}

export default function MainMenu() {
  const { player, startGame, setScreen, showToast, claimDaily } = useGame();

  const dailyClaimed = player.lastDaily === new Date().toDateString();

  const goPractice = () => startGame({ mode: 'practice', botName: 'Latihan', botAvatar: '🎯', botSkill: 0, entry: 0, reward: 0, xpReward: 20 });
  const [isLandscape, setIsLandscape] = useState(() => window.innerWidth > window.innerHeight || !!document.fullscreenElement);
  useEffect(() => {
    const update = () => setIsLandscape(window.innerWidth > window.innerHeight || !!document.fullscreenElement);
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    document.addEventListener('fullscreenchange', update);
    screen.orientation?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      document.removeEventListener('fullscreenchange', update);
      screen.orientation?.removeEventListener?.('change', update);
    };
  }, []);
  const toggleOrientation = async () => {
    const orientation = screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void };
    if (isLandscape) {
      try { orientation?.unlock?.(); } catch { /* abaikan */ }
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* abaikan */ }
      try { orientation?.unlock?.(); } catch { /* abaikan */ }
      setIsLandscape(window.innerWidth > window.innerHeight);
      showToast(window.innerWidth > window.innerHeight ? '📱 Putar HP ke portrait ya!' : '📱 Mode portrait aktif!');
      return;
    }
    try { await document.documentElement.requestFullscreen?.(); } catch { /* browser menolak fullscreen */ }
    try {
      await orientation?.lock?.('landscape');
      showToast('📱 Mode landscape aktif, selamat bermain!');
    } catch {
      showToast('📱 Putar HP ke landscape ya, biar meja membesar!');
    }
  };
  const go1v1 = () => setScreen('venues');

  return (
    <div className="menu-root relative w-full min-h-full flex flex-col overflow-hidden" style={{ backgroundImage: "linear-gradient(180deg, rgba(2,6,30,.28), rgba(2,6,30,.08) 45%, rgba(2,6,30,.32)), url('/menu-bg.webp')", backgroundSize: 'cover', backgroundPosition: 'center' }}>
      {/* starry + table glow bg */}
      <div className="absolute inset-0 pointer-events-none">
        {Array.from({ length: 40 }).map((_, i) => (
          <div key={i} className="absolute rounded-full bg-white animate-sparkle" style={{ width: 2 + (i % 3), height: 2 + (i % 3), left: `${(i * 37) % 100}%`, top: `${(i * 23) % 60}%`, animationDelay: `${(i % 10) * 0.3}s`, opacity: 0.6 }} />
        ))}
        {/* table felt hint bottom */}
      </div>

      <TopBar />

      <div className="menu-middle relative flex-1 flex flex-col min-[720px]:flex-row items-center justify-center gap-3 sm:gap-6 px-3 sm:px-6 py-3 min-[720px]:py-2 w-full max-w-6xl mx-auto">
        {/* Left: logo */}
        <div className="menu-logo-col flex flex-col items-center min-[720px]:w-[46%] shrink-0">
          <div className="animate-floaty"><IstanaLogo /></div>
          {/* decorative balls */}
          <div className="menu-balls flex items-end gap-3 mt-1 sm:mt-2">
            <div className="rotate-[-12deg]"><BallIcon n={1} size={34} /></div>
            <div className="mb-1 opacity-90"><BallIcon n={0} size={30} /></div>
            <div><BallIcon n={8} size={42} /></div>
            <div className="mb-1 opacity-90"><BallIcon n={15} size={30} /></div>
            <div className="rotate-[12deg]"><BallIcon n={9} size={34} /></div>
          </div>
          {/* gift & friends bottom-left on desktop */}
          <div className="menu-giftrow hidden min-[720px]:flex items-center gap-4 mt-4 self-start">
            <GiftFriendButtons />
          </div>
        </div>

        {/* Right: big buttons */}
        <div className="menu-buttons w-full min-[720px]:w-[54%] max-w-[520px] flex flex-col gap-2 sm:gap-2.5">
          <BigMenuButton color1="#7ddf3a" color2="#1d8a00" border="#b8ff7a" icon="⚔️" title="Main" subtitle="1 lawan 1" onClick={go1v1} />
          <a href="https://chat.whatsapp.com/BAZ4cYp2mR79bHlhNWrnDJ?s=cl&p=a&iam=2" target="_blank" rel="noopener noreferrer" className="menu-wa btn-glossy self-center -my-0.5 flex items-center gap-1.5 rounded-full border border-[#8ff5b1] px-3.5 py-1.5 text-white text-[13px] sm:text-sm font-black leading-none" style={{ background: 'linear-gradient(180deg,#3ee06f,#128c4a)', boxShadow: '0 3px 10px rgba(0,0,0,.45), 0 0 12px rgba(37,211,102,.35)', textShadow: '0 1px 2px rgba(0,0,0,.35)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21c5.46 0 9.9-4.45 9.9-9.91C21.94 6.45 17.5 2 12.04 2zm0 18.03a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.07.81.82-3-.2-.31a8.08 8.08 0 0 1-1.24-4.31c0-4.47 3.64-8.11 8.12-8.11 4.47 0 8.11 3.64 8.11 8.11s-3.64 8.12-8.11 8.12zm4.45-6.07c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.25-.63.79-.77.95-.14.16-.29.18-.53.06-.24-.12-1.03-.38-1.96-1.21-.72-.65-1.21-1.44-1.35-1.68-.14-.25-.02-.38.11-.51.11-.11.24-.29.37-.43.12-.15.16-.25.24-.41.08-.17.04-.31-.02-.43-.06-.12-.55-1.32-.75-1.8-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.22.24-.86.84-.86 2.05 0 1.21.88 2.37 1 2.53.12.16 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.52.59.19 1.12.16 1.54.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.05.14-1.16-.06-.1-.22-.16-.47-.28z"/></svg>
            Gabung Grup WA
          </a>
          <BigMenuButton color1="#c084fc" color2="#6d0bc4" border="#e9b8ff" icon="🏆" title="Main Acara" onClick={() => setScreen('event')} />
          <BigMenuButton color1="#4aa8ff" color2="#0a3fd6" border="#a8d4ff" icon="🎯" title="Latihan Bebas" onClick={goPractice} />
          <BigMenuButton color1="#3ee6c8" color2="#0a8a76" border="#a8fff0" icon="🎲" title="Main Minigame" onClick={() => setScreen('minigame')} />
          <BigMenuButton color1="#ffb03a" color2="#e05e00" border="#ffd9a0" icon="🎱" title="Toko Cue" subtitle="dan Meja" onClick={() => setScreen('shop')} />
          {/* mobile gift/friends */}
          <div className="flex min-[720px]:hidden items-center justify-center gap-4 mt-1">
            <GiftFriendButtons small />
          </div>
        </div>
      </div>

      {/* bottom bar */}
      <div className="menu-bottombar relative flex items-center justify-between px-3 pb-2 text-[10px] sm:text-xs text-white/50 font-semibold">
        <span>v1.0.2</span>
        <div className="flex items-center gap-2">
        <MusicButton />
        <button onClick={toggleOrientation} className="menu-landscape-btn btn-glossy flex items-center gap-1.5 rounded-full px-2.5 py-1.5 border border-cyan-300/60 text-cyan-100 text-xs font-black" style={{ background: 'linear-gradient(180deg,#0e7490,#083344)' }}>
          <Smartphone size={14} className={isLandscape ? '' : 'rotate-90'} /> {isLandscape ? 'Portrait' : 'Landscape'}
        </button>
        <button onClick={() => { if (claimDaily()) showToast('🎁 Hadiah harian: +500 Koin & +1 Uang!'); else showToast('Hadiah harian sudah diklaim. Kembali besok!'); }} className="btn-glossy flex items-center gap-1.5 rounded-full px-3 py-1.5 border border-yellow-400/60 text-yellow-200 text-xs font-bold" style={{ background: dailyClaimed ? 'rgba(255,255,255,.08)' : 'linear-gradient(180deg,#b8860b,#6b4a00)', opacity: dailyClaimed ? 0.6 : 1 }}>
          <Gift size={14} /> {dailyClaimed ? 'Hadiah Diklaim ✓' : 'Klaim Hadiah Harian!'}
          {!dailyClaimed && <Sparkles size={14} className="animate-sparkle" />}
        </button>
        </div>
        <span className="hidden min-[720px]:block">ISTANA VIRTUAL • MAIN MENU</span>
      </div>
    </div>
  );
}

function GiftFriendButtons({ small = false }: { small?: boolean }) {
  const { setScreen, showToast } = useGame();
  const sz = small ? 52 : 64;
  return (
    <>
      <button onClick={() => setScreen('rewards')} className="flex flex-col items-center gap-1 group">
        <div className="btn-glossy relative rounded-full border-2 border-yellow-400 flex items-center justify-center" style={{ width: sz, height: sz, background: 'linear-gradient(180deg,#27408b,#0b1440)', boxShadow: '0 4px 14px rgba(0,0,0,.6), 0 0 16px rgba(245,197,24,.3)' }}>
          <span style={{ fontSize: sz * 0.5 }}>🎁</span>
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 border-2 border-white text-[11px] font-black flex items-center justify-center">!</span>
        </div>
        <span className="text-xs sm:text-sm font-black text-white bg-black/60 px-2 rounded-md border border-white/20">Hadiah</span>
      </button>
      <button onClick={() => showToast('👥 Fitur Teman: undang teman & dapatkan 200 koin per teman!')} className="flex flex-col items-center gap-1 group">
        <div className="btn-glossy relative rounded-full border-2 border-yellow-400 flex items-center justify-center overflow-hidden" style={{ width: sz, height: sz, background: 'linear-gradient(180deg,#27408b,#0b1440)', boxShadow: '0 4px 14px rgba(0,0,0,.6)' }}>
          <span style={{ fontSize: sz * 0.45 }}>👨‍👩‍👧</span>
          <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-green-500 border-2 border-white flex items-center justify-center"><Plus size={12} strokeWidth={3} /></span>
        </div>
        <span className="text-xs sm:text-sm font-black text-white bg-black/60 px-2 rounded-md border border-white/20">Teman</span>
      </button>
      <button onClick={() => showToast('💬 Obrolan: sapa lawanmu dengan sportif!')} className="hidden sm:flex flex-col items-center gap-1">
        <div className="btn-glossy rounded-full border-2 border-cyan-300/70 flex items-center justify-center" style={{ width: sz, height: sz, background: 'linear-gradient(180deg,#0e7490,#083344)' }}>
          <span style={{ fontSize: sz * 0.45 }}>💬</span>
        </div>
        <span className="text-xs sm:text-sm font-black text-white bg-black/60 px-2 rounded-md border border-white/20">Obrolan</span>
      </button>
    </>
  );
}
