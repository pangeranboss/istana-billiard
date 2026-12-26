import React, { useEffect, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { BALL_COLORS } from '../data/gameData';

// ---------- Mini ball icon ----------
export function BallIcon({ n, size = 26 }: { n: number; size?: number }) {
  const c = BALL_COLORS[n] || BALL_COLORS[0];
  return (
    <div className="relative rounded-full shrink-0" style={{ width: size, height: size, background: c.stripe ? `radial-gradient(circle at 32% 28%, #fff 0%, #e2e8f0 22%, ${c.base} 44%, ${c.dark} 78%)` : `radial-gradient(circle at 32% 28%, ${c.light} 0%, ${c.base} 38%, ${c.dark} 78%, #000 100%)`, boxShadow: '0 2px 5px rgba(0,0,0,.6), inset -2px -3px 5px rgba(0,0,0,.4)' }}>
      <div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 30% 22%, rgba(255,255,255,.9) 0%, rgba(255,255,255,.25) 14%, transparent 32%)' }} />
      {n !== 0 && (
        <div className="absolute rounded-full bg-white flex items-center justify-center font-black text-black" style={{ width: size * 0.52, height: size * 0.52, left: size * 0.24, top: size * 0.24, fontSize: size * (n > 9 ? 0.24 : 0.32), boxShadow: 'inset 0 1px 2px rgba(0,0,0,.3)' }}>
          {c.label}
        </div>
      )}
      {n === 0 && <div className="absolute rounded-full bg-red-500" style={{ width: size * 0.12, height: size * 0.12, left: size * 0.44, top: size * 0.44 }} />}
    </div>
  );
}

// ---------- Cue stick visual ----------
export function CueStickVisual({ gradient, height = 14, className = '' }: { gradient: string[]; height?: number; className?: string }) {
  return (
    <div className={`relative w-full rounded-full ${className}`} style={{ height, background: `linear-gradient(180deg, #f5e6c8 0%, #d9b382 8%, ${gradient[0]} 30%, ${gradient[1]} 55%, #1a0e02 88%, #000 100%)`, boxShadow: '0 3px 8px rgba(0,0,0,.6), inset 0 1px 2px rgba(255,255,255,.5)' }}>
      <div className="absolute top-0 bottom-0 rounded-full" style={{ left: 0, width: '6%', background: 'linear-gradient(180deg,#fef3c7,#b45309)', borderRight: '2px solid #451a03' }} />
      <div className="absolute top-[1px] left-[7%] right-[30%] rounded-full" style={{ height: '38%', background: 'linear-gradient(180deg, rgba(255,255,255,.65), transparent)' }} />
      {/* rings */}
      {[22, 38, 55, 72].map(p => (
        <div key={p} className="absolute top-0 bottom-0" style={{ left: `${p}%`, width: 5, background: 'linear-gradient(180deg,#ffe27a,#8a6100)', boxShadow: '0 0 4px rgba(245,197,24,.8)' }} />
      ))}
      <div className="absolute top-0 bottom-0 rounded-r-full" style={{ right: 0, width: '5%', background: 'linear-gradient(180deg,#444,#000)' }} />
    </div>
  );
}

// ---------- Stat bars (Kekuatan/Membidik/Putar/Waktu) ----------
export function StatBars({ label, value, max = 10 }: { label: string; value: number; max?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] sm:text-[11px] font-bold text-white/85 w-[62px] sm:w-[72px] text-right">{label}</span>
      <div className="flex gap-[2px]">
        {Array.from({ length: max }).map((_, i) => (
          <div key={i} className="w-[7px] sm:w-[9px] h-[10px] sm:h-[12px] rounded-[2px]" style={{ background: i < value ? 'linear-gradient(180deg,#4ade80,#16a34a)' : 'rgba(255,255,255,.15)', boxShadow: i < value ? '0 0 4px rgba(34,197,94,.7)' : 'none' }} />
        ))}
      </div>
    </div>
  );
}

// ---------- Currency pill ----------
export function CurrencyPill({ icon, value, color = '#f5c518', onPlus }: { icon: React.ReactNode; value: string; color?: string; onPlus?: () => void }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full pl-1 pr-1 py-[3px] border border-yellow-500/60" style={{ background: 'linear-gradient(180deg, rgba(20,28,60,.95), rgba(5,10,35,.95))', boxShadow: '0 2px 8px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.15)' }}>
      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-sm sm:text-base shrink-0" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, transparent 40%), ${color}`, boxShadow: '0 1px 4px rgba(0,0,0,.5)' }}>{icon}</div>
      <span className="text-xs sm:text-sm font-black text-white tabular-nums min-w-[52px] sm:min-w-[64px] text-right">{value}</span>
      <button onClick={onPlus} className="btn-glossy w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-white font-black text-base leading-none" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 2px 6px rgba(0,0,0,.5)' }}>+</button>
    </div>
  );
}

// ---------- Avatar frame ----------
export function AvatarFrame({ emoji, level, size = 56, ring = '#f5c518', image }: { emoji: string; level: number; size?: number; ring?: string; image?: string }) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-xl rotate-45" style={{ background: `linear-gradient(135deg, ${ring}, #5a3d00 60%, ${ring})`, boxShadow: '0 3px 10px rgba(0,0,0,.6)' }} />
      <div className="absolute rounded-lg overflow-hidden flex items-center justify-center" style={{ inset: 5, background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)' }}>
        {image ? <img src={image} alt="" className="w-full h-full object-cover" /> : <span style={{ fontSize: size * 0.5 }}>{emoji}</span>}
      </div>
      <div className="absolute -bottom-1 -left-1 w-6 h-6 rounded-md flex items-center justify-center text-[12px] font-black text-white border border-yellow-300" style={{ background: 'linear-gradient(180deg,#3b82f6,#1e3a8a)', boxShadow: '0 2px 5px rgba(0,0,0,.6)' }}>{level}</div>
    </div>
  );
}

// ---------- Glossy menu button (right side big) ----------
export function BigMenuButton({ color1, color2, border, icon, title, subtitle, onClick, small }: { color1: string; color2: string; border: string; icon: React.ReactNode; title: string; subtitle?: string; onClick: () => void; small?: boolean }) {
  return (
    <button onClick={onClick} className="btn-glossy group relative w-full rounded-2xl border-2 text-left overflow-hidden" style={{ background: `linear-gradient(180deg, ${color1} 0%, ${color2} 55%, ${color2} 100%)`, borderColor: border, boxShadow: `0 4px 0 rgba(0,0,0,.45), 0 8px 22px ${color2}66, inset 0 1px 0 rgba(255,255,255,.5)` }}>
      <div className="flex items-center gap-2 sm:gap-3 px-2 sm:px-3" style={{ paddingTop: small ? 5 : 8, paddingBottom: small ? 5 : 8 }}>
        <div className="rounded-xl flex items-center justify-center shrink-0 border border-white/40" style={{ width: small ? 40 : 52, height: small ? 40 : 52, background: 'rgba(0,0,0,.28)', boxShadow: 'inset 0 2px 6px rgba(0,0,0,.5), 0 1px 0 rgba(255,255,255,.3)' }}>
          <span style={{ fontSize: small ? 22 : 30 }}>{icon}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className={`font-black text-white leading-none text-stroke drop-shadow-[0_2px_2px_rgba(0,0,0,.6)] ${small ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl lg:text-[26px]'}`} style={{ textShadow: '0 2px 0 rgba(0,0,0,.4)' }}>{title}</div>
          {subtitle && <div className="text-white/95 font-bold text-sm sm:text-base leading-tight" style={{ textShadow: '0 1px 0 rgba(0,0,0,.5)' }}>{subtitle}</div>}
        </div>
        <div className="text-white/90 font-black text-2xl sm:text-3xl pr-1 group-hover:translate-x-1 transition-transform" style={{ textShadow: '0 2px 0 rgba(0,0,0,.4)' }}>›</div>
      </div>
      <div className="absolute top-0 bottom-0 w-10 pointer-events-none" style={{ background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent)', animation: 'shine-slide 3.5s ease-in-out infinite' }} />
    </button>
  );
}

// ---------- Modal shell ----------
export function ModalShell({ children, onClose, maxWidth = 560 }: { children: React.ReactNode; onClose?: () => void; maxWidth?: number }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4" style={{ background: 'rgba(2,6,24,.78)', backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div className="relative w-full rounded-2xl overflow-hidden" style={{ maxWidth, background: 'linear-gradient(180deg,#16215c 0%,#0a1138 60%,#060a28 100%)', border: '2px solid #f5c518', boxShadow: '0 20px 60px rgba(0,0,0,.7), 0 0 40px rgba(245,197,24,.25)' }} onClick={e => e.stopPropagation()}>
        <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: 'linear-gradient(90deg,transparent,#f5c518,transparent)' }} />
        {children}
      </div>
    </div>
  );
}

// ---------- Tombol toggle Landscape/Portrait ----------
export function OrientationToggle({ showToast, className = '' }: { showToast?: (m: string) => void; className?: string }) {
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
  const toggle = async () => {
    const orientation = screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void };
    if (isLandscape) {
      try { orientation?.unlock?.(); } catch { /* abaikan */ }
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* abaikan */ }
      try { orientation?.unlock?.(); } catch { /* abaikan */ }
      setIsLandscape(window.innerWidth > window.innerHeight);
      showToast?.(window.innerWidth > window.innerHeight ? '📱 Putar HP ke portrait ya!' : '📱 Mode portrait aktif!');
      return;
    }
    try { await document.documentElement.requestFullscreen?.(); } catch { /* browser menolak fullscreen */ }
    try {
      await orientation?.lock?.('landscape');
      showToast?.('📱 Mode landscape aktif, selamat bermain!');
    } catch {
      showToast?.('📱 Putar HP ke landscape ya, biar meja membesar!');
    }
  };
  return (
    <button onClick={toggle} className={`btn-glossy flex items-center gap-1.5 rounded-full px-2.5 py-1.5 border border-cyan-300/60 text-cyan-100 text-xs font-black shrink-0 ${className}`} style={{ background: 'linear-gradient(180deg,#0e7490,#083344)' }}>
      <Smartphone size={14} className={isLandscape ? '' : 'rotate-90'} /> {isLandscape ? 'Portrait' : 'Landscape'}
    </button>
  );
}
