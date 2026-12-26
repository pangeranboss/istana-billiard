import { useRef, useState } from 'react';
import { ChevronLeft, Pencil, Copy, Trophy, Settings, Lock, Check, Camera, Trash2, Search } from 'lucide-react';
import { useGame } from '../store/GameContext';
import { CUES, VENUES, formatCoins } from '../data/gameData';
import { CueStickVisual, StatBars } from './shared';

export const COUNTRIES = [
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'SG', name: 'Singapura', flag: '🇸🇬' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'PH', name: 'Filipina', flag: '🇵🇭' },
  { code: 'JP', name: 'Jepang', flag: '🇯🇵' },
  { code: 'KR', name: 'Korea Selatan', flag: '🇰🇷' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'NL', name: 'Belanda', flag: '🇳🇱' },
  { code: 'DE', name: 'Jerman', flag: '🇩🇪' },
  { code: 'CA', name: 'Kanada', flag: '🇨🇦' },
  { code: 'BR', name: 'Brasil', flag: '🇧🇷' },
  { code: 'GB', name: 'Inggris', flag: '🇬🇧' },
  { code: 'US', name: 'Amerika Serikat', flag: '🇺🇸' },
  { code: 'FR', name: 'Prancis', flag: '🇫🇷' },
  { code: 'ES', name: 'Spanyol', flag: '🇪🇸' },
  { code: 'IT', name: 'Italia', flag: '🇮🇹' },
  { code: 'CN', name: 'Tiongkok', flag: '🇨🇳' },
  { code: 'SA', name: 'Arab Saudi', flag: '🇸🇦' },
  { code: 'TR', name: 'Turki', flag: '🇹🇷' },
];

const TROPHY_ROAD = [
  { milestone: 5, reward: 500 },
  { milestone: 10, reward: 1000 },
  { milestone: 20, reward: 2500 },
  { milestone: 40, reward: 6000 },
  { milestone: 80, reward: 15000 },
  { milestone: 150, reward: 40000 },
  { milestone: 300, reward: 100000 },
];

function rankOf(trophies: number): string {
  if (trophies >= 300) return 'Legenda Istana';
  if (trophies >= 150) return 'Master';
  if (trophies >= 80) return 'Ahli';
  if (trophies >= 40) return 'Pro';
  if (trophies >= 20) return 'Semi Pro';
  if (trophies >= 10) return 'Pemula Naik Daun';
  return 'Trainee';
}

function Bar({ label, value, max, color, badge }: { label: string; value: number; max: number; color: string; badge: React.ReactNode }) {
  const pct = Math.min(100, max > 0 ? (value / max) * 100 : 0);
  return (
    <div className="min-w-0">
      <div className="text-[11px] sm:text-xs font-bold text-white/50 mb-1">{label}</div>
      <div className="relative h-7 rounded-lg bg-black/70 border border-white/10 overflow-visible flex items-center">
        <div className="h-full rounded-lg transition-all" style={{ width: `${pct}%`, background: color, boxShadow: 'inset 0 2px 0 rgba(255,255,255,.45)' }} />
        <span className="absolute inset-0 flex items-center justify-center text-xs sm:text-sm font-black tabular-nums" style={{ textShadow: '0 1px 2px #000' }}>{value}/{max}</span>
        <span className="absolute -right-1 top-1/2 -translate-y-1/2 z-10">{badge}</span>
      </div>
    </div>
  );
}

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="text-[11px] sm:text-xs font-bold text-white/50">{title}</div>
        {right}
      </div>
      <div className="rounded-xl px-3 py-3" style={{ background: 'rgba(255,255,255,.045)', border: '1px solid rgba(255,255,255,.06)' }}>{children}</div>
    </div>
  );
}

export default function Profile() {
  const { player, setScreen, showToast, updateName, updateProfile, claimTrophyReward } = useGame();
  const [tab, setTab] = useState<'profil' | 'trofi'>('profil');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(player.name);
  const fileRef = useRef<HTMLInputElement>(null);

  const country = COUNTRIES.find(c => c.code === player.country) || COUNTRIES[0];
  const games = player.wins + player.losses;
  const winPct = games > 0 ? Math.round((player.wins / games) * 100) : 0;
  const nextTrophy = TROPHY_ROAD.find(t => player.trophies < t.milestone)?.milestone ?? 300;
  const vipLevel = 1 + Math.floor(player.vipPoints / 240);
  const vipProgress = player.vipPoints % 240;
  const cue = CUES.find(c => c.id === player.selectedCue) || CUES[0];
  const ownedCues = CUES.filter(c => player.ownedCues.includes(c.id));
  const collectionPoints = ownedCues.reduce((sum, c) => sum + c.stats.kekuatan + c.stats.membidik + c.stats.putar + c.stats.waktu, 0);
  const collectionLevel = 1 + Math.floor(collectionPoints / 30);
  const collectionProgress = collectionPoints % 30;

  const achievements = [
    { icon: '🎱', label: 'Menang pertama', done: player.wins >= 1 },
    { icon: '🔥', label: 'Streak 3 kemenangan', done: player.bestStreak >= 3 },
    { icon: '🎯', label: '10 bola masuk', done: player.ballsPotted >= 10 },
    { icon: '⭐', label: 'Capai level 5', done: player.level >= 5 },
    { icon: '🏆', label: 'Kumpulkan 10 trofi', done: player.trophies >= 10 },
    { icon: '🌍', label: 'Punya Cue Negara', done: ownedCues.some(c => c.cat === 'negara') },
    { icon: '👑', label: 'Menang di Istana', done: player.venueWins.includes('istana') },
    { icon: '💎', label: 'Capai level 10', done: player.level >= 10 },
  ];
  const recentAchievements = achievements.filter(a => a.done).slice(-4);

  const medals = [
    { label: 'Perunggu', need: 10, color: '#b45309' },
    { label: 'Perak', need: 25, color: '#94a3b8' },
    { label: 'Emas', need: 50, color: '#f5c518' },
    { label: 'Berlian', need: 100, color: '#67e8f9' },
  ];

  const onPhoto = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 320;
      const canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext('2d')!;
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      updateProfile({ avatar: canvas.toDataURL('image/jpeg', 0.85) });
      showToast('📸 Foto profil diperbarui!');
    };
    img.onerror = () => { URL.revokeObjectURL(url); showToast('Foto tidak bisa dibaca, coba foto lain ya.'); };
    img.src = url;
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(player.uniqueId);
      showToast('📋 ID Unik tersalin!');
    } catch {
      showToast(`ID Unik kamu: ${player.uniqueId}`);
    }
  };

  const saveName = () => {
    const clean = nameDraft.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
    if (clean.length < 3) { showToast('Username harus 3-16 huruf/angka ya.'); return; }
    updateName(clean);
    setEditingName(false);
    showToast('✏️ Username diperbarui!');
  };

  const stats: [string, React.ReactNode][] = [
    ['Total Kemenangan', <span key="a" className="text-yellow-300">{formatCoins(player.totalCoinsWon)} 🪙</span>],
    ['Dompet Koin', <span key="d" className="text-yellow-300">{formatCoins(player.coins)} 🪙</span>],
    ['Turnamen Dimenangkan', <span key="g" className="text-yellow-300">{player.tournamentsWon} dari {player.tournamentsPlayed}</span>],
    ['Bola Masuk', <span key="j" className="text-yellow-300">{player.ballsPotted}</span>],
    ['Game Dimenangkan', <span key="b" className="text-yellow-300">{player.wins} dari {games}</span>],
    ['Persentase Kemenangan', <span key="e" className="text-yellow-300">{winPct}%</span>],
    ['Streak Kemenangan', <span key="h" className="text-yellow-300">{player.streak}{player.bestStreak > player.streak ? ` (terbaik ${player.bestStreak})` : ''}</span>],
    ['Peringkat', <span key="c" className="text-yellow-300">{rankOf(player.trophies)}</span>],
    ['Dukungan Diterima', <span key="f" className="text-yellow-300">{player.supportReceived} 👍</span>],
    ['Dukungan Dikirim', <span key="i" className="text-yellow-300">{player.supportSent} 👍</span>],
  ];

  return (
    <div className="w-full h-[100dvh] flex flex-col overflow-hidden" style={{ background: 'linear-gradient(180deg,#2b2f3a 0%,#1d2029 100%)' }}>
      {/* header tabs */}
      <div className="flex items-center gap-2 px-2 sm:px-3 py-2 shrink-0" style={{ background: 'rgba(0,0,0,.25)' }}>
        <button onClick={() => setScreen('menu')} aria-label="Kembali" className="btn-glossy w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-red-300/60" style={{ background: 'linear-gradient(180deg,#ef4444,#991b1b)' }}>
          <ChevronLeft size={26} strokeWidth={3} />
        </button>
        {([['profil', 'Profil', '🪪'], ['trofi', 'Jalur Trofi', '🏆']] as const).map(([id, label, icon]) => (
          <button key={id} onClick={() => setTab(id)} className="btn-glossy rounded-lg px-3 sm:px-5 py-2 font-black text-sm sm:text-base border flex items-center gap-2" style={tab === id
            ? { background: 'linear-gradient(180deg,#4b5563,#374151)', borderColor: 'rgba(255,255,255,.45)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.25)' }
            : { background: 'rgba(255,255,255,.06)', borderColor: 'rgba(255,255,255,.12)', color: 'rgba(255,255,255,.65)' }}>
            <span>{icon}</span> {label}
          </button>
        ))}
        <div className="flex-1" />
        <span className="hidden sm:block font-cinzel font-black text-sm tracking-widest text-yellow-200/90">ISTANA VIRTUAL</span>
        <button onClick={() => showToast('⚙️ Pengaturan suara ada di dalam meja permainan.')} aria-label="Pengaturan" className="btn-glossy w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border border-white/20" style={{ background: 'rgba(255,255,255,.08)' }}>
          <Settings size={20} />
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col sm:flex-row gap-2 sm:gap-3 px-2 sm:px-3 pb-2 sm:pb-3 overflow-y-auto sm:overflow-hidden nice-scroll">
        {/* ===== kiri: identitas ===== */}
        <div className="sm:w-[270px] shrink-0 rounded-2xl p-4 sm:overflow-y-auto nice-scroll" style={{ background: 'rgba(0,0,0,.28)', border: '1px solid rgba(255,255,255,.06)' }}>
          <div className="flex sm:flex-col items-center gap-4 sm:gap-0">
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border-4 flex items-center justify-center" style={{ borderColor: '#3f4656', background: 'linear-gradient(180deg,#1e3a8a,#0a1a4a)', boxShadow: '0 8px 24px rgba(0,0,0,.5)' }}>
                {player.avatar
                  ? <img src={player.avatar} alt="Foto profil" className="w-full h-full object-cover" />
                  : <span className="text-6xl sm:text-7xl">{player.profileEmoji}</span>}
              </div>
              <button onClick={() => fileRef.current?.click()} aria-label="Ganti foto profil" style={{ position: 'absolute', top: -8, right: -8, background: 'linear-gradient(180deg,#38bdf8,#0369a1)' }} className="btn-glossy w-8 h-8 rounded-lg flex items-center justify-center border border-sky-200">
                <Camera size={16} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
            </div>
            <div className="flex-1 min-w-0 w-full">
              {player.avatar && (
                <button onClick={() => { updateProfile({ avatar: '' }); showToast('Foto profil dihapus.'); }} className="sm:mt-2 mb-1 flex items-center gap-1 text-[11px] font-bold text-red-300 hover:text-red-200">
                  <Trash2 size={12} /> Hapus foto
                </button>
              )}
              {/* nama */}
              <div className="border-t border-white/10 mt-1 sm:mt-3 pt-3 pb-3 flex items-center gap-2">
                {editingName ? (
                  <>
                    <input value={nameDraft} onChange={e => setNameDraft(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 16))} onKeyDown={e => { if (e.key === 'Enter') saveName(); }} autoFocus
                      className="flex-1 min-w-0 rounded-lg px-2 py-1.5 font-black text-base bg-black/50 border border-sky-400 outline-none" />
                    <button onClick={saveName} aria-label="Simpan nama" className="btn-glossy w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-green-300" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}>
                      <Check size={16} strokeWidth={3} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 min-w-0 font-black text-lg sm:text-xl truncate">@{player.name}</span>
                    <button onClick={() => { setNameDraft(player.name); setEditingName(true); }} aria-label="Edit nama" className="btn-glossy w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-sky-200" style={{ background: 'linear-gradient(180deg,#38bdf8,#0369a1)' }}>
                      <Pencil size={14} />
                    </button>
                  </>
                )}
              </div>
              {/* negara */}
              <div className="border-t border-white/10 py-3 flex items-center gap-2">
                <span className="text-2xl leading-none">{country.flag}</span>
                <select value={player.country} onChange={e => { updateProfile({ country: e.target.value }); showToast('🌍 Negara diperbarui!'); }}
                  className="flex-1 min-w-0 bg-transparent font-black text-base sm:text-lg outline-none cursor-pointer [&>option]:bg-[#232733]">
                  {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                </select>
                <Pencil size={14} className="text-sky-300 shrink-0" />
              </div>
              {/* ID unik */}
              <div className="border-t border-b border-white/10 py-3 flex items-center gap-2">
                <span className="font-bold text-sm sm:text-base whitespace-nowrap">ID Unik: <span className="text-yellow-300 font-black tabular-nums">{player.uniqueId}</span></span>
                <div className="flex-1" />
                <button onClick={copyId} aria-label="Salin ID Unik" className="btn-glossy w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-sky-200" style={{ background: 'linear-gradient(180deg,#38bdf8,#0369a1)' }}>
                  <Copy size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ===== kanan: isi ===== */}
        <div className="flex-1 min-w-0 sm:overflow-y-auto nice-scroll pr-0.5">
          {tab === 'trofi' ? (
            <div className="flex flex-col gap-2 pb-2">
              <div className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: 'rgba(255,255,255,.045)', border: '1px solid rgba(255,255,255,.06)' }}>
                <Trophy size={30} className="text-yellow-400 shrink-0" />
                <div>
                  <div className="font-black">Trofi kamu: {player.trophies}</div>
                  <div className="text-xs text-white/55 font-semibold">Menang pertandingan untuk dapat trofi, lalu klaim hadiah koin di jalur ini.</div>
                </div>
              </div>
              {TROPHY_ROAD.map(t => {
                const reached = player.trophies >= t.milestone;
                const claimed = player.claimedTrophyRewards.includes(t.milestone);
                return (
                  <div key={t.milestone} className="rounded-xl px-4 py-3 flex items-center gap-3" style={{ background: reached ? 'rgba(245,197,24,.1)' : 'rgba(255,255,255,.045)', border: `1px solid ${reached ? 'rgba(245,197,24,.45)' : 'rgba(255,255,255,.06)'}` }}>
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${reached ? '' : 'opacity-40 grayscale'}`} style={{ background: 'radial-gradient(circle at 35% 30%, #ffe27a, #b8860b 70%)' }}>
                      <Trophy size={20} className="text-yellow-950" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-black">{t.milestone} Trofi</div>
                      <div className="text-xs text-white/55 font-semibold">Hadiah {formatCoins(t.reward)} koin{reached ? '' : ` • kurang ${t.milestone - player.trophies} trofi lagi`}</div>
                    </div>
                    {claimed ? (
                      <span className="text-xs font-black text-green-400 flex items-center gap-1"><Check size={14} strokeWidth={3} /> Diklaim</span>
                    ) : (
                      <button disabled={!reached} onClick={() => { if (claimTrophyReward(t.milestone, t.reward)) showToast(`🎉 +${formatCoins(t.reward)} koin dari Jalur Trofi!`); }}
                        className="btn-glossy rounded-lg px-4 py-2 font-black text-sm border disabled:opacity-35" style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)', borderColor: '#86efac' }}>
                        Klaim
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3 pb-2">
              {/* progres */}
              <div className="grid grid-cols-1 min-[560px]:grid-cols-3 gap-x-5 gap-y-3 pr-2">
                <Bar label="Progres level:" value={player.xp} max={player.xpNext} color="linear-gradient(180deg,#4ade80,#16a34a)"
                  badge={<span className="relative flex items-center justify-center text-lg">⭐<span className="absolute text-[10px] font-black text-yellow-950">{player.level}</span></span>} />
                <Bar label="Trofi:" value={player.trophies} max={nextTrophy} color="linear-gradient(180deg,#fbbf24,#d97706)"
                  badge={<Trophy size={22} className="text-yellow-400 drop-shadow" />} />
                <Bar label={`Level VIP ${vipLevel}:`} value={vipProgress} max={240} color="linear-gradient(180deg,#38bdf8,#0369a1)"
                  badge={<span className="w-7 h-7 rounded-full flex items-center justify-center text-[8px] font-black text-yellow-200 border-2 border-yellow-500" style={{ background: 'radial-gradient(circle at 35% 30%, #7c2d12, #431407)' }}>VIP</span>} />
              </div>
              <div className="text-[11px] text-white/40 font-semibold -mt-1">Poin VIP bertambah tiap pertandingan selesai. Total poin VIP: {player.vipPoints}.</div>

              {/* stat pemain */}
              <Section title="Stat Pemain:">
                <div className="grid grid-cols-1 min-[560px]:grid-cols-2 min-[900px]:grid-cols-3 gap-x-4 gap-y-2 text-[13px] sm:text-sm font-bold">
                  {stats.map(([label, val], i) => (
                    <div key={i} className="flex items-baseline gap-1.5 min-w-0">
                      <span className="text-white/85">{label}:</span> {val}
                    </div>
                  ))}
                </div>
              </Section>

              {/* cincin */}
              <Section title="Cincin:" right={<Search size={14} className="text-sky-300" />}>
                <div className="flex gap-3 overflow-x-auto nice-scroll pb-1">
                  {VENUES.map(v => {
                    const got = player.venueWins.includes(v.id);
                    return (
                      <div key={v.id} className={`flex flex-col items-center gap-1 shrink-0 ${got ? '' : 'opacity-35 grayscale'}`} title={got ? `Menang di ${v.name}` : `Menang di ${v.name} untuk membuka`}>
                        <div className="relative w-14 h-14">
                          <div className="absolute inset-x-1 top-3 bottom-0 rounded-full border-[7px]" style={{ borderColor: v.color, boxShadow: 'inset 0 2px 4px rgba(255,255,255,.5), 0 4px 10px rgba(0,0,0,.5)' }} />
                          <div className="absolute left-1/2 -translate-x-1/2 top-0 w-7 h-7 rounded-lg rotate-45 border-2 border-yellow-300 flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${v.color}, #111827)` }}>
                            <span className="-rotate-45 text-[11px]">{got ? '🎱' : '🔒'}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-white/70">{v.name}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[11px] text-white/40 font-semibold mt-1">Cincin terbuka saat kamu menang di ruangan itu.</div>
              </Section>

              {/* tenaga koleksi + koleksi cue */}
              <div className="grid grid-cols-1 min-[700px]:grid-cols-[220px_1fr] gap-3">
                <Section title="Tenaga Koleksi Global:">
                  <div className="flex flex-col items-center gap-2 py-1">
                    <div className="relative w-14 h-16 flex items-center justify-center" style={{ background: 'linear-gradient(180deg,#a855f7,#6b21a8)', clipPath: 'polygon(50% 0, 100% 18%, 100% 62%, 50% 100%, 0 62%, 0 18%)', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,.5))' }}>
                      <span className="font-black text-2xl" style={{ textShadow: '0 2px 0 rgba(0,0,0,.5)' }}>{collectionLevel}</span>
                    </div>
                    <div className="w-full">
                      <Bar label="" value={collectionProgress} max={30} color="linear-gradient(180deg,#c084fc,#7e22ce)" badge={<span />} />
                    </div>
                    <div className="text-[11px] text-white/40 font-semibold text-center">Dari total statistik cue yang kamu miliki ({ownedCues.length} cue).</div>
                  </div>
                </Section>
                <Section title="Koleksi Cue:">
                  {player.level < 10 ? (
                    <div className="h-full min-h-[110px] flex flex-col items-center justify-center gap-1 text-white/60">
                      <Lock size={20} />
                      <div className="font-bold text-sm">Terbuka di level 10</div>
                      <div className="text-[11px] font-semibold">Level kamu sekarang {player.level}.</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 min-[900px]:grid-cols-3 gap-2">
                      {ownedCues.map(c => (
                        <div key={c.id} className="rounded-lg px-2 py-2" style={{ background: 'rgba(0,0,0,.3)' }}>
                          <CueStickVisual gradient={c.gradient} shaft={c.shaft} height={16} />
                          <div className="text-[11px] font-black mt-1 truncate">{c.name}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              </div>

              {/* cue dipasang */}
              <Section title="Cue Dipasang:" right={<button onClick={() => setScreen('shop')} aria-label="Lihat toko cue" className="text-sky-300"><Search size={14} /></button>}>
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-black text-base sm:text-lg">{cue.name}</div>
                    <div className="mt-3 pr-1"><CueStickVisual gradient={cue.gradient} shaft={cue.shaft} height={24} /></div>
                  </div>
                  <div className="shrink-0 flex flex-col gap-1">
                    <div className="text-right text-xs font-black text-yellow-300">{cue.tier}</div>
                    <StatBars label="Kekuatan" value={cue.stats.kekuatan} />
                    <StatBars label="Membidik" value={cue.stats.membidik} />
                    <StatBars label="Putar" value={cue.stats.putar} />
                    <StatBars label="Waktu" value={cue.stats.waktu} />
                  </div>
                </div>
              </Section>

              {/* medali + prestasi */}
              <div className="grid grid-cols-1 min-[700px]:grid-cols-2 gap-3">
                <Section title="Medali Liga:">
                  <div className="flex gap-3 justify-around">
                    {medals.map(m => {
                      const got = player.trophies >= m.need;
                      return (
                        <div key={m.label} className={`flex flex-col items-center gap-1 ${got ? '' : 'opacity-35 grayscale'}`} title={`${m.need} trofi`}>
                          <div className="relative">
                            <div className="absolute left-1/2 -translate-x-1/2 -top-1 flex gap-0.5">
                              <span className="block w-2.5 h-4 rotate-[18deg]" style={{ background: '#b91c1c' }} />
                              <span className="block w-2.5 h-4 -rotate-[18deg]" style={{ background: '#1d4ed8' }} />
                            </div>
                            <div className="relative mt-2 w-12 h-12 rounded-full border-4 flex items-center justify-center text-xl" style={{ borderColor: m.color, background: `radial-gradient(circle at 35% 30%, #ffffff55, transparent 45%), ${m.color}33`, boxShadow: '0 4px 10px rgba(0,0,0,.5)' }}>⭐</div>
                          </div>
                          <span className="text-[10px] font-black text-white/70">{m.label}</span>
                          <span className="text-[9px] font-bold text-white/40">{m.need} trofi</span>
                        </div>
                      );
                    })}
                  </div>
                </Section>
                <Section title="Prestasi Terakhir:">
                  {recentAchievements.length === 0 ? (
                    <div className="min-h-[76px] flex items-center justify-center text-sm font-bold text-white/45 text-center px-2">Belum ada prestasi. Menang pertandingan pertamamu ya!</div>
                  ) : (
                    <div className="flex gap-2.5">
                      {recentAchievements.map(a => (
                        <div key={a.label} className="flex flex-col items-center gap-1 w-[68px]" title={a.label}>
                          <div className="w-14 h-14 rounded-xl border-2 border-yellow-500/70 flex items-center justify-center text-2xl" style={{ background: 'linear-gradient(180deg, rgba(245,197,24,.25), rgba(0,0,0,.35))' }}>{a.icon}</div>
                          <span className="text-[9px] font-bold text-white/60 text-center leading-tight">{a.label}</span>
                        </div>
                      ))}
                      {Array.from({ length: Math.max(0, 4 - recentAchievements.length) }).map((_, i) => (
                        <div key={i} className="w-14 h-14 rounded-xl border-2 border-white/10 shrink-0" style={{ background: 'rgba(0,0,0,.3)' }} />
                      ))}
                    </div>
                  )}
                </Section>
              </div>

              {/* piala showdown + emoji + stiker */}
              <div className="grid grid-cols-1 min-[700px]:grid-cols-[1fr_1fr_150px] gap-3">
                <Section title="Piala Showdown:">
                  <div className="min-h-[72px] flex flex-col items-center justify-center gap-1 text-white/45">
                    <Lock size={18} />
                    <div className="text-xs font-bold text-center">Belum ada piala showdown.<br />Mode Showdown belum tersedia.</div>
                  </div>
                </Section>
                <Section title="Emoji:">
                  <div className="flex flex-wrap gap-1.5">
                    {['🤴', '👸', '😎', '🔥', '🦁', '🐲', '🥷', '👑', '🎱', '😍', '🤪', '💀'].map(e => (
                      <button key={e} onClick={() => { updateProfile({ profileEmoji: e }); showToast(player.avatar ? 'Emoji dipilih. Hapus foto untuk memakainya.' : '😀 Emoji profil diperbarui!'); }}
                        className={`w-10 h-10 rounded-lg text-2xl flex items-center justify-center border-2 ${player.profileEmoji === e ? 'border-yellow-400' : 'border-white/10'}`}
                        style={{ background: player.profileEmoji === e ? 'rgba(245,197,24,.18)' : 'rgba(0,0,0,.3)' }}>
                        {e}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-white/40 font-semibold mt-1.5">Emoji dipakai sebagai foto profil bila belum ada foto.</div>
                </Section>
                <Section title="Stiker:">
                  <div className="min-h-[72px] flex flex-col items-center justify-center gap-1 text-white/45">
                    <span className="text-3xl opacity-50">🚫</span>
                    <div className="text-xs font-bold text-center">Belum ada stiker.</div>
                  </div>
                </Section>
              </div>

              {/* dukungan diterima */}
              <Section title="Dukungan Diterima:">
                <div className="flex gap-3 overflow-x-auto nice-scroll pb-1 opacity-40 grayscale">
                  {['✈️', '🏎️', '🏍️', '💎', '👑', '🏅'].map((g, i) => (
                    <div key={i} className="w-16 h-16 rounded-xl flex items-center justify-center text-4xl shrink-0" style={{ background: 'rgba(0,0,0,.3)' }}>{g}</div>
                  ))}
                </div>
                <div className="text-[11px] text-white/40 font-semibold mt-1">Belum ada dukungan diterima. Hadiah dari teman akan muncul di sini.</div>
              </Section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
