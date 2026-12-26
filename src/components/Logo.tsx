export default function IstanaLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="relative flex flex-col items-center select-none">
      {/* 8 ball with crown + flames */}
      <div className={`relative ${compact ? 'w-20 h-20' : 'w-28 h-28 sm:w-36 sm:h-36'}`}>
        {/* flames behind */}
        <div className="absolute inset-0 animate-flicker" style={{ transform: 'scale(1.55)' }}>
          <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_18px_rgba(255,140,0,.9)]">
            <path d="M50 5 C60 20 78 26 82 44 C86 60 74 72 66 66 C70 58 66 50 58 52 C60 60 54 68 48 66 C50 58 44 54 38 56 C40 62 34 68 30 64 C24 58 26 44 34 38 C30 34 32 24 40 28 C42 20 46 12 50 5 Z" fill="url(#flame1)" opacity=".95" />
            <path d="M50 22 C56 32 66 36 68 48 C70 58 62 66 56 62 C59 56 55 50 50 52 C51 57 47 62 44 60 C45 55 41 52 37 54 C39 58 35 62 33 59 C29 54 31 44 37 40 C34 37 36 29 41 32 C43 28 47 24 50 22 Z" fill="url(#flame2)" />
            <defs>
              <linearGradient id="flame1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff7ad" /><stop offset="35%" stopColor="#ffd23e" /><stop offset="65%" stopColor="#ff7b00" /><stop offset="100%" stopColor="#e11d00" />
              </linearGradient>
              <linearGradient id="flame2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" /><stop offset="50%" stopColor="#ffd23e" /><stop offset="100%" stopColor="#ff5e00" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        {/* 8 ball */}
        <div className="absolute rounded-full overflow-hidden" style={{ inset: '22%', background: 'radial-gradient(circle at 34% 28%, #6b7280 0%, #222 30%, #000 70%)', boxShadow: '0 6px 20px rgba(0,0,0,.8), inset -4px -6px 12px rgba(0,0,0,.8)' }}>
          <div className="absolute rounded-full bg-white flex items-center justify-center font-black" style={{ inset: '24%', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.3)' }}>
            <span className={compact ? 'text-lg' : 'text-2xl sm:text-3xl'} style={{ color: '#111' }}>8</span>
          </div>
          <div className="absolute rounded-full" style={{ width: '34%', height: '22%', left: '14%', top: '8%', background: 'radial-gradient(ellipse, rgba(255,255,255,.85), transparent)', transform: 'rotate(-20deg)' }} />
        </div>
        {/* crown */}
        <div className={`absolute left-1/2 -translate-x-1/2 ${compact ? '-top-3 text-3xl' : '-top-4 sm:-top-6 text-4xl sm:text-6xl'} drop-shadow-[0_3px_6px_rgba(0,0,0,.7)]`}>👑</div>
      </div>
      {/* Text */}
      <div className="relative text-center leading-none -mt-1">
        <div className={`font-cinzel font-black tracking-wide text-gold-grad ${compact ? 'text-3xl' : 'text-5xl sm:text-6xl lg:text-7xl'}`} style={{ WebkitTextStroke: '1px #5a3d00' }}>ISTANA</div>
        <div className={`font-cinzel font-black tracking-[.25em] text-silver-grad ${compact ? 'text-xl pl-1' : 'text-2xl sm:text-4xl pl-2'}`}>VIRTUAL</div>
        <div className={`mt-1 flex items-center justify-center gap-2 text-yellow-200/90 font-bold tracking-[.3em] ${compact ? 'text-[8px]' : 'text-[10px] sm:text-xs'}`}>
          <span className="h-px w-6 sm:w-10 bg-gradient-to-r from-transparent to-yellow-400" />
          BILLIARD • POOL • CHAMPION
          <span className="h-px w-6 sm:w-10 bg-gradient-to-l from-transparent to-yellow-400" />
        </div>
      </div>
    </div>
  );
}
