import { useState } from 'react';
import { UserRound, Check } from 'lucide-react';
import { ModalShell } from './shared';
import { useGame } from '../store/GameContext';
import { claimUsername } from '../game/heartbeat';
import { ensureMusicPlaying } from '../game/music';

// Daftar pertama kali: username saja, bebas huruf/angka,
// tanpa password dan tanpa email. Tersimpan di perangkat dan
// tampil di profil + panel admin.
export default function RegisterUsername() {
  const { player, registerUsername } = useGame();
  const prefill = /^[A-Za-z0-9]{3,16}$/.test(player.name) && player.name !== 'Pangeran' ? player.name : '';
  const [username, setUsername] = useState(prefill);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const valid = /^[A-Za-z0-9]{3,16}$/.test(username);

  async function submit() {
    if (!valid || busy) return;
    // Musik langsung ON dan berputar begitu daftar ditekan: dipanggil
    // sinkron di dalam gestur klik/Enter sebelum await, karena setelah
    // await izin putar dari browser bisa kedaluwarsa. Pengguna yang
    // sebelumnya memilih OFF tidak dipaksa menyala.
    ensureMusicPlaying();
    setBusy(true);
    setError('');
    const result = await claimUsername(player, username);
    setBusy(false);
    if (result === 'taken') {
      setError('Username sudah dipakai pemain lain, pilih yang lain ya.');
      return;
    }
    // 'offline' tetap boleh main: username tersimpan lokal dan
    // heartbeat berikutnya akan mencatatnya saat server terjangkau.
    registerUsername(username);
    // jaga-jaga bila percobaan pertama ditolak browser dan gestur
    // pengguna masih berlaku
    ensureMusicPlaying();
  }

  return (
    <ModalShell maxWidth={440}>
      <div className="p-4 sm:p-6 text-center max-h-[96dvh] overflow-y-auto nice-scroll">
        <div className="text-3xl mb-1">🎱👑</div>
        <h2 className="text-xl sm:text-2xl font-black text-white">Daftar Username</h2>
        <p className="text-white/60 text-sm mt-1">
          Selamat datang di <span className="text-yellow-400 font-bold">ISTANA VIRTUAL</span>.
          Buat username kamu dulu ya, tanpa password dan tanpa email.
        </p>

        <div className="mt-3 text-left">
          <label htmlFor="register-username" className="text-xs font-black tracking-wider text-white/60">
            USERNAME
          </label>
          <div className="mt-1.5 flex items-center gap-2 rounded-xl bg-black/50 border-2 border-yellow-400/70 px-3 py-1 focus-within:border-yellow-300">
            <UserRound size={20} className="text-yellow-300 shrink-0" />
            <input
              id="register-username"
              value={username}
              autoFocus
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={16}
              placeholder="Contoh: Budi123"
              onChange={e => { setUsername(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 16)); setError(''); }}
              onKeyDown={e => { if (e.key === 'Enter') submit(); }}
              className="flex-1 min-w-0 bg-transparent py-2.5 font-black text-lg text-white placeholder:text-white/30 outline-none"
            />
            {valid && <Check size={20} className="text-green-400 shrink-0" strokeWidth={3} />}
          </div>
          <p className="text-[12px] text-white/45 mt-1.5">Bebas huruf dan angka, 3–16 karakter, tanpa spasi.</p>
          {error && <p className="text-[13px] font-bold text-red-300 mt-2">{error}</p>}
        </div>

        <button
          disabled={!valid || busy}
          onClick={submit}
          className={`btn-glossy w-full mt-4 rounded-xl py-3 text-lg font-black tracking-wide border-2 ${valid && !busy ? 'border-green-300 text-white' : 'border-white/10 text-white/30'}`}
          style={valid && !busy
            ? { background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 4px 0 rgba(0,0,0,.4), 0 8px 24px rgba(34,197,94,.4)' }
            : { background: 'rgba(255,255,255,.06)' }}
        >
          {busy ? 'Mendaftar…' : '🎱 DAFTAR & MAIN'}
        </button>
        <p className="text-center text-[11px] text-white/40 mt-3">
          Username tersimpan di perangkat ini dan tampil di profil kamu.
        </p>
      </div>
    </ModalShell>
  );
}
