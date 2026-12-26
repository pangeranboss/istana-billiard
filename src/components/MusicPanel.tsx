import { useEffect, useRef, useState } from 'react';
import { Music, X, Check, Upload, Trash2 } from 'lucide-react';
import {
  MUSIC_TRACKS, getMusicState, subscribeMusic,
  setMusicOn, setMusicTrack, setMusicVolume,
  getUploadedSongs, refreshUploadedSongs, addUploadedSongs,
  deleteUploadedSong, playUploadedSong,
} from '../game/music';

function useMusicState() {
  const [, setTick] = useState(0);
  useEffect(() => subscribeMusic(() => setTick(t => t + 1)), []);
  return getMusicState();
}

// isi panel: ON/OFF, pilih lagu, volume — dipakai di menu utama
// (lewat tombol musik kecil) dan di Opsi meja
export function MusicControls() {
  const ms = useMusicState();
  const songs = getUploadedSongs();
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { void refreshUploadedSongs(); }, []);
  return (
    <div>
      <button
        onClick={() => setMusicOn(!ms.on)}
        className="w-full flex items-center justify-between rounded-xl px-3 py-2.5 border border-white/20 bg-white/5 font-bold text-sm"
      >
        <span className="flex items-center gap-2"><Music size={16} /> Musik Latar</span>
        <span className={ms.on ? 'text-green-400' : 'text-white/40'}>{ms.on ? 'ON' : 'OFF'}</span>
      </button>
      <div className="mt-2 flex flex-col gap-1.5">
        {MUSIC_TRACKS.map(t => {
          const active = ms.mode === 'synth' && ms.trackId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setMusicTrack(t.id)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 border text-left ${active ? 'border-yellow-400 bg-yellow-400/15' : 'border-white/15 bg-white/5'}`}
            >
              <span className="text-lg leading-none">{t.icon}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-black text-sm text-white leading-tight">{t.name}</span>
                <span className="block text-[11px] text-white/55 leading-tight">{t.desc}</span>
              </span>
              {active && ms.on && <span className="text-green-400 text-xs font-black">▶</span>}
              {active && <Check size={16} className="text-yellow-300 shrink-0" />}
            </button>
          );
        })}
      </div>
      {/* playlist MP3 sendiri dari HP, diputar lokal tanpa server */}
      <div className="mt-3 rounded-xl border border-white/15 bg-white/5 p-2.5">
        <div className="font-black text-sm text-white">🎧 Lagu Sendiri</div>
        <div className="text-[11px] text-white/55 mb-2">MP3 dari HP ini, diputar lokal, tidak diupload ke server.</div>
        <input
          ref={fileRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.ogg,.wav"
          multiple
          className="hidden"
          onChange={e => {
            if (e.target.files?.length) void addUploadedSongs(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          className="btn-glossy w-full flex items-center justify-center gap-2 rounded-xl py-2 font-black text-sm border border-purple-300"
          style={{ background: 'linear-gradient(180deg,#a855f7,#6d28d9)' }}
        >
          <Upload size={15} /> Upload MP3 dari HP
        </button>
        {songs.length === 0 ? (
          <div className="text-[11px] text-white/45 mt-2 text-center">Belum ada lagu sendiri.</div>
        ) : (
          <div className="mt-2 flex flex-col gap-1.5 max-h-44 overflow-y-auto">
            {songs.map(s => {
              const active = ms.mode === 'file' && ms.fileId === s.id;
              return (
                <div
                  key={s.id}
                  className={`w-full flex items-center gap-2 rounded-xl px-2.5 py-2 border ${active ? 'border-yellow-400 bg-yellow-400/15' : 'border-white/15 bg-black/20'}`}
                >
                  <button onClick={() => void playUploadedSong(s.id)} className="flex-1 min-w-0 flex items-center gap-2 text-left">
                    <span className="text-sm">{active && ms.on ? '▶️' : '🎵'}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-[13px] text-white leading-tight truncate">{s.name}</span>
                      <span className="block text-[10px] text-white/50 leading-tight">{(s.size / 1048576).toFixed(1)} MB · di HP ini</span>
                    </span>
                    {active && <Check size={15} className="text-yellow-300 shrink-0" />}
                  </button>
                  <button
                    onClick={() => void deleteUploadedSong(s.id)}
                    className="shrink-0 rounded-lg p-1.5 border border-red-400/40 text-red-300"
                    aria-label={`Hapus ${s.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="text-xs font-bold text-white/70 shrink-0">🔉 Volume</span>
        <input
          type="range" min={0} max={100} value={Math.round(ms.volume * 100)}
          onChange={e => setMusicVolume(Number(e.target.value) / 100)}
          className="flex-1 accent-yellow-400"
          aria-label="Volume musik"
        />
        <span className="text-xs font-black text-yellow-200 w-9 text-right">{Math.round(ms.volume * 100)}%</span>
      </div>
    </div>
  );
}

// tombol musik kecil + panel melayang untuk menu utama
export function MusicButton() {
  const ms = useMusicState();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="btn-glossy flex items-center gap-1.5 rounded-full px-2.5 py-1.5 border border-purple-300/60 text-purple-100 text-xs font-black"
        style={{ background: 'linear-gradient(180deg,#6d28d9,#2e1065)' }}
        aria-label="Musik latar"
      >
        <Music size={14} /> Musik {ms.on ? 'ON' : 'OFF'}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,.65)' }} onClick={() => setOpen(false)}>
          <div
            className="rounded-2xl p-4 border-2 border-yellow-500 w-full max-w-xs max-h-[92dvh] overflow-y-auto"
            style={{ background: 'linear-gradient(180deg,#16215c,#080d2a)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="font-black text-lg text-white">🎵 Musik Latar</div>
              <button onClick={() => setOpen(false)} className="rounded-full p-1 border border-white/25 text-white/80" aria-label="Tutup">
                <X size={16} />
              </button>
            </div>
            <MusicControls />
            <button
              onClick={() => setOpen(false)}
              className="btn-glossy w-full mt-3 rounded-xl py-2.5 font-black border border-green-300"
              style={{ background: 'linear-gradient(180deg,#4ade80,#15803d)' }}
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}
