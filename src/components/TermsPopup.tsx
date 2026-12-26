import { useState } from 'react';
import { ScrollText, ShieldCheck, Check } from 'lucide-react';
import { ModalShell } from './shared';
import { useGame } from '../store/GameContext';

export default function TermsPopup() {
  const { acceptTerms } = useGame();
  const [tab, setTab] = useState<'syarat' | 'privasi'>('syarat');
  const [agree, setAgree] = useState(false);

  return (
    <ModalShell maxWidth={620}>
      <div className="p-5 sm:p-7">
        <div className="text-center mb-4">
          <div className="text-2xl mb-1">🎱👑</div>
          <h2 className="text-xl sm:text-2xl font-black text-white">Sebelum kita mulai...</h2>
          <p className="text-white/60 text-sm mt-1">Selamat datang di <span className="text-yellow-400 font-bold">ISTANA VIRTUAL</span></p>
        </div>

        <div className="flex rounded-xl overflow-hidden border border-white/15 mb-3">
          <button onClick={() => setTab('syarat')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold transition-colors ${tab === 'syarat' ? 'bg-yellow-500 text-black' : 'bg-white/5 text-white/70'}`}>
            <ScrollText size={16} /> Syarat & Ketentuan
          </button>
          <button onClick={() => setTab('privasi')} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold transition-colors ${tab === 'privasi' ? 'bg-yellow-500 text-black' : 'bg-white/5 text-white/70'}`}>
            <ShieldCheck size={16} /> Kebijakan Privasi
          </button>
        </div>

        <div className="nice-scroll h-44 sm:h-52 overflow-y-auto rounded-xl bg-black/40 border border-white/10 p-4 text-[13px] leading-relaxed text-white/75">
          {tab === 'syarat' ? (
            <div className="space-y-2">
              <p><b className="text-yellow-300">1. Penerimaan.</b> Dengan menekan tombol Terima, Anda menyetujui seluruh Syarat & Ketentuan permainan ISTANA VIRTUAL Billiard Pool Champion.</p>
              <p><b className="text-yellow-300">2. Akun & Usia.</b> Pemain minimal berusia 13 tahun. Satu perangkat untuk satu username. Username bebas huruf/angka, tanpa password dan tanpa email. Username yang tidak sopan dapat diubah otomatis.</p>
              <p><b className="text-yellow-300">3. Mata Uang Virtual.</b> Koin dan Uang dalam game adalah mata uang virtual tanpa nilai uang sungguhan dan tidak dapat ditukar, dijual, atau diuangkan.</p>
              <p><b className="text-yellow-300">4. Permainan Adil.</b> Dilarang menggunakan cheat, bot, atau eksploitasi bug. Pelanggaran dapat menyebabkan reset progres.</p>
              <p><b className="text-yellow-300">5. Koneksi.</b> Mode 1 lawan 1 dan Acara membutuhkan permainan yang sportif. Keluar saat pertandingan berjalan dihitung kalah.</p>
              <p><b className="text-yellow-300">6. Perubahan.</b> ISTANA VIRTUAL dapat memperbarui hadiah, harga toko, dan level kapan saja demi keseimbangan permainan.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p><b className="text-cyan-300">1. Data Pemain.</b> Progres permainan disimpan lokal di perangkat Anda. Username, alamat IP, negara, perangkat/browser, dan ringkasan progres (level, trofi, koin, menang/kalah, cue) dikirim ke server ISTANA VIRTUAL dan hanya ditampilkan di panel admin untuk pengelolaan game.</p>
              <p><b className="text-cyan-300">2. Tanpa Data Pribadi Lain.</b> Kami tidak meminta password, email, kontak, atau lokasi GPS. Tidak ada iklan pihak ketiga yang melacak Anda.</p>
              <p><b className="text-cyan-300">3. Nama Pemain.</b> Username digunakan untuk tampilan dalam game, profil, dan panel admin.</p>
              <p><b className="text-cyan-300">4. Anak-anak.</b> Game ini ramah keluarga dan tidak mengandung konten perjudian uang asli.</p>
              <p><b className="text-cyan-300">5. Hapus Data.</b> Anda dapat menghapus seluruh progres kapan saja melalui menu Opsi → Hapus Data.</p>
            </div>
          )}
        </div>

        <label className="flex items-center gap-2 mt-3 cursor-pointer text-sm text-white/80" onClick={() => setAgree(!agree)}>
          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${agree ? 'bg-green-500 border-green-400' : 'border-white/30 bg-white/5'}`}>
            {agree && <Check size={14} strokeWidth={3} />}
          </div>
          Saya telah membaca dan menyetujui keduanya
        </label>

        <button
          disabled={!agree}
          onClick={acceptTerms}
          className={`btn-glossy w-full mt-3 rounded-xl py-3 text-lg font-black tracking-wide border-2 ${agree ? 'border-green-300 text-white' : 'border-white/10 text-white/30'}`}
          style={agree ? { background: 'linear-gradient(180deg,#4ade80,#15803d)', boxShadow: '0 4px 0 rgba(0,0,0,.4), 0 8px 24px rgba(34,197,94,.4)' } : { background: 'rgba(255,255,255,.06)' }}
        >
          ✓ TERIMA
        </button>
        <p className="text-center text-[11px] text-white/40 mt-2">v1.0.2 • ISTANA VIRTUAL • MAIN MENU</p>
      </div>
    </ModalShell>
  );
}
