import { useState } from 'react';
import { ArrowLeft, Lock, Check, Coins } from 'lucide-react';
import { useGame } from '../store/GameContext';
import { CUES, TABLES, formatCoins } from '../data/gameData';
import { TopBar } from './MainMenu';
import { CueStickVisual, StatBars, CurrencyPill } from './shared';
import { Star } from 'lucide-react';

export default function Shops() {
  const { player, setScreen } = useGame();
  const [tab, setTab] = useState<'cue' | 'table'>('cue');

  return (
    <div className="w-full min-h-full flex flex-col" style={{ background: 'radial-gradient(ellipse at 50% -10%, #1e3a8a 0%, #0a1440 45%, #04081f 100%)' }}>
      <TopBar compact />
      {/* header */}
      <div className="flex items-center gap-2 px-3 mt-2">
        <button onClick={() => setScreen('menu')} className="btn-glossy w-10 h-10 rounded-xl flex items-center justify-center border border-white/25 shrink-0" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ArrowLeft size={20} strokeWidth={3} />
        </button>
        <h2 className="font-black text-lg sm:text-xl">🛒 Toko Cue & Meja</h2>
        <div className="flex-1" />
        <CurrencyPill icon={<Star size={14} className="text-yellow-900" fill="currentColor" />} value={formatCoins(player.coins)} color="#f5c518" />
      </div>
      {/* tabs */}
      <div className="flex gap-2 px-3 mt-2">
        <button onClick={() => setTab('cue')} className={`btn-glossy flex-1 rounded-xl py-2.5 font-black border-2 ${tab === 'cue' ? 'border-yellow-300' : 'border-white/15 opacity-60'}`} style={{ background: tab === 'cue' ? 'linear-gradient(180deg,#b8860b,#6b4a00)' : 'rgba(255,255,255,.05)' }}>
          🥢 Toko Stick ({CUES.length})
        </button>
        <button onClick={() => setTab('table')} className={`btn-glossy flex-1 rounded-xl py-2.5 font-black border-2 ${tab === 'table' ? 'border-yellow-300' : 'border-white/15 opacity-60'}`} style={{ background: tab === 'table' ? 'linear-gradient(180deg,#0d55d6,#082e86)' : 'rgba(255,255,255,.05)' }}>
          🎱 Toko Meja ({TABLES.length})
        </button>
      </div>

      <div className="nice-scroll flex-1 overflow-y-auto px-3 py-3 space-y-2.5 pb-8">
        {tab === 'cue' ? <CueList /> : <TableList />}
      </div>
    </div>
  );
}

const CUE_TABS = [
  { id: 'standar', label: 'Standar' },
  { id: 'kemenangan', label: 'Kemenangan' },
  { id: 'kejutan', label: 'Kejutan' },
  { id: 'negara', label: 'Negara' },
  { id: 'dimiliki', label: 'Dimiliki' },
] as const;

function CueList() {
  const { player, buyCue, selectCue, showToast } = useGame();
  const [cat, setCat] = useState<(typeof CUE_TABS)[number]['id']>('standar');
  const list = CUES.filter(cue => cat === 'dimiliki' ? player.ownedCues.includes(cue.id) : cue.cat === cat);
  return (
    <>
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-0.5 px-0.5">
        {CUE_TABS.map(t => (
          <button key={t.id} onClick={() => setCat(t.id)} className={`btn-glossy shrink-0 flex-1 rounded-lg px-3 py-2 text-xs sm:text-sm font-black border ${cat === t.id ? 'border-yellow-300 text-white' : 'border-white/15 text-white/60'}`} style={{ background: cat === t.id ? 'linear-gradient(180deg,#334155,#0f172a)' : 'rgba(255,255,255,.05)' }}>
            {t.label}
          </button>
        ))}
      </div>
      {list.length === 0 && <div className="text-center text-sm text-white/60 font-semibold py-8">Belum ada cue di kategori ini.</div>}
      {list.map(cue => {
        const owned = player.ownedCues.includes(cue.id);
        const selected = player.selectedCue === cue.id;
        const locked = player.level < cue.levelReq;
        const afford = player.coins >= cue.price;
        return (
          <div key={cue.id} className={`rounded-2xl p-3 border-2 ${selected ? 'border-yellow-400' : 'border-white/10'}`} style={{ background: selected ? 'linear-gradient(180deg, rgba(120,85,0,.35), rgba(20,15,0,.6))' : 'linear-gradient(180deg, rgba(40,50,100,.5), rgba(12,16,40,.7))', boxShadow: selected ? '0 0 20px rgba(245,197,24,.25)' : 'none' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="font-black text-sm sm:text-base">{cue.name} {selected && <span className="text-yellow-300 text-xs">✓ dipakai</span>}</div>
              <div className="text-yellow-300 text-xs sm:text-sm font-bold shrink-0">{cue.tier}</div>
            </div>
            <div className="text-[11px] text-white/50 mb-2">Lv.{cue.levelReq}+ • {cue.desc}</div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex-1 min-w-0 py-1">
                <CueStickVisual gradient={cue.gradient} shaft={cue.shaft} height={26} />
              </div>
              <div className="flex sm:flex-col gap-x-3 gap-y-1 flex-wrap">
                <StatBars label="Kekuatan" value={cue.stats.kekuatan} />
                <StatBars label="Membidik" value={cue.stats.membidik} />
                <StatBars label="Putar" value={cue.stats.putar} />
                <StatBars label="Waktu" value={cue.stats.waktu} />
              </div>
              <div className="shrink-0 sm:w-32">
                {owned ? (
                  selected ? (
                    <div className="rounded-xl py-2.5 px-4 text-center font-black text-sm border-2 border-green-400 text-green-300 flex items-center justify-center gap-1" style={{ background: 'rgba(34,197,94,.12)' }}>
                      <Check size={16} /> Dipakai
                    </div>
                  ) : (
                    <button onClick={() => { selectCue(cue.id); showToast(`Berhasil memakai ${cue.name}`); }} className="btn-glossy w-full rounded-xl py-2.5 font-black text-sm border-2 border-blue-300" style={{ background: 'linear-gradient(180deg,#60a5fa,#1d4ed8)' }}>
                      Pakai
                    </button>
                  )
                ) : locked ? (
                  <div className="rounded-xl py-2 px-3 text-center border-2 border-white/15 bg-white/5">
                    <div className="flex items-center justify-center gap-1 text-xs font-bold text-white/50"><Lock size={13} /> Lv.{cue.levelReq}</div>
                    <div className="text-yellow-300 font-black text-sm flex items-center justify-center gap-1"><Coins size={13} /> {cue.priceLabel}</div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      if (owned) { selectCue(cue.id); showToast(`Berhasil memakai ${cue.name}`); return; }
                      if (!afford) { showToast('Koin tidak cukup! Menangkan pertandingan dulu.'); return; }
                      if (buyCue(cue.id)) showToast(`🎉 ${cue.name} dibeli!`);
                      else showToast('Gagal membeli.');
                    }}
                    className={`btn-glossy w-full rounded-xl py-2 font-black border-2 ${afford ? 'border-green-300' : 'border-white/15 opacity-70'}`}
                    style={afford ? { background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 3px 0 rgba(0,0,0,.4)' } : { background: 'rgba(255,255,255,.06)' }}
                  >
                    <div className="text-base leading-tight">Beli</div>
                    <div className="text-sm leading-tight flex items-center justify-center gap-1">🪙 {cue.priceLabel}</div>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

function TableList() {
  const { player, buyTable, selectTable, showToast } = useGame();
  return (
    <>
      <div className="text-center text-xs text-white/60 font-semibold">Semua meja bertuliskan <span className="text-yellow-300 font-black">ISTANA VIRTUAL</span> 👑</div>
      {TABLES.map(t => {
        const owned = player.ownedTables.includes(t.id);
        const selected = player.selectedTable === t.id;
        const afford = player.coins >= t.price;
        return (
          <div key={t.id} className={`rounded-2xl p-3 border-2 ${selected ? 'border-yellow-400' : 'border-white/10'}`} style={{ background: 'linear-gradient(180deg, rgba(40,50,100,.5), rgba(12,16,40,.7))' }}>
            <div className="flex flex-col sm:flex-row gap-3 items-center">
              {/* mini table preview */}
              <div className="w-full sm:w-64 shrink-0 rounded-xl p-2 border-2 border-red-900" style={{ background: 'linear-gradient(180deg,#7a2413,#4a130a)' }}>
                <div className="rounded-md py-4 px-2 text-center relative overflow-hidden" style={{ background: `radial-gradient(ellipse at 50% 40%, ${t.feltLight}, ${t.felt} 55%, ${t.feltDark})` }}>
                  <div className="font-cinzel font-black text-white/80 text-lg leading-none">♛</div>
                  <div className="font-cinzel font-black text-white/90 leading-none">ISTANA</div>
                  <div className="text-[9px] tracking-[.3em] text-white/70 font-bold">VIRTUAL</div>
                  {/* mini balls */}
                  <div className="flex justify-center gap-1 mt-1.5">
                    {[1, 8, 9].map(n => (
                      <div key={n} className="w-3.5 h-3.5 rounded-full border border-black/40" style={{ background: n === 8 ? '#111' : n === 1 ? '#facc15' : '#facc15' }} />
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex-1 min-w-0 text-center sm:text-left">
                <div className="font-black">{t.name} {selected && <span className="text-yellow-300 text-xs">✓ dipakai</span>}</div>
                <div className="text-[11px] text-white/50 mb-2">{t.desc}</div>
                {owned ? (
                  selected ? (
                    <div className="inline-flex items-center gap-1 rounded-xl py-2 px-5 font-black text-sm border-2 border-green-400 text-green-300" style={{ background: 'rgba(34,197,94,.12)' }}>
                      <Check size={16} /> Dipakai
                    </div>
                  ) : (
                    <button onClick={() => { selectTable(t.id); showToast(`Berhasil memakai meja ${t.name}`); }} className="btn-glossy rounded-xl py-2 px-6 font-black text-sm border-2 border-blue-300" style={{ background: 'linear-gradient(180deg,#60a5fa,#1d4ed8)' }}>Pakai</button>
                  )
                ) : (
                  <button
                    onClick={() => {
                      if (owned) { selectTable(t.id); showToast(`Berhasil memakai meja ${t.name}`); return; }
                      if (!afford) { showToast('Koin tidak cukup!'); return; }
                      if (buyTable(t.id)) showToast(`🎉 ${t.name} dibeli!`);
                      else showToast('Gagal membeli.');
                    }}
                    className="btn-glossy rounded-xl py-2 px-6 font-black border-2 border-green-300"
                    style={{ background: afford ? 'linear-gradient(180deg,#4ade80,#15803d)' : 'rgba(255,255,255,.06)', opacity: afford ? 1 : 0.7 }}
                  >
                    Beli 🪙 {t.priceLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
