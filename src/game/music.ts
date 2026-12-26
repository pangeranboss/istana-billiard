// Musik latar: lagu berkas bebas lisensi pilihan pengguna dan instrumental
// orisinal yang disintesis langsung dengan WebAudio. Konteks audio sintesis
// terpisah dari suara billiard dan volumenya dibatasi rendah, jadi klik
// sodok/tabrak/pantulan tetap jelas terdengar.

export interface MusicTrack {
  id: string;
  name: string;
  desc: string;
  icon: string;
  src?: string; // lagu berkas bawaan; tanpa src berarti sintesis WebAudio
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: 'chill-relaxing-billiards-music',
    name: 'Chill Relaxing Billiards Music',
    desc: 'Lagu utama',
    icon: '👑',
    src: '/music/chill-relaxing-billiards-music.mp3',
  },
  {
    id: 'bergema-sampai-selamanya',
    name: 'Bergema Sampai Selamanya',
    desc: 'Lagu pilihan',
    icon: '🎶',
    src: '/music/bergema-sampai-selamanya.mp3',
  },
  {
    id: 'lagu-viral-spotify-2026',
    name: 'Lagu Viral Spotify 2026',
    desc: 'Lagu pilihan',
    icon: '🎧',
    src: '/music/lagu-viral-spotify-2026.mp3',
  },
];

export interface MusicState {
  trackId: string; on: boolean; volume: number;
  mode: 'synth' | 'bundled' | 'file'; // sintesis, berkas bawaan, atau MP3 sendiri dari HP
  fileId: string | null; // lagu MP3 terpilih di playlist lokal
  chosen?: boolean; // true bila pemain memilih lagu sendiri di panel
}

// Lagu utama: diputar otomatis untuk pemain baru dan pemain lama yang
// belum pernah memilih lagu sendiri. Pilihan manual tetap dihormati.
const DEFAULT_TRACK_ID = 'chill-relaxing-billiards-music';

const KEY = 'istana-billiard-music-v1';

function loadState(): MusicState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<MusicState>;
      const saved = MUSIC_TRACKS.find(t => t.id === s.trackId);
      // Data lama belum punya penanda chosen: Lagu Viral hanya bisa
      // tercapai lewat klik manual (default lama Bergema), jadi pilihan
      // itu dihormati. Selain itu pemain dianggap belum memilih lagu
      // sendiri dan dialihkan ke lagu utama.
      const chosen = s.chosen === true
        || (s.chosen === undefined && s.trackId === 'lagu-viral-spotify-2026');
      const track = chosen && saved ? saved : MUSIC_TRACKS[0];
      return {
        trackId: track?.id ?? DEFAULT_TRACK_ID,
        on: s.on !== false,
        volume: Math.min(1, Math.max(0, typeof s.volume === 'number' ? s.volume : 0.5)),
        mode: 'bundled',
        fileId: null,
        chosen,
      };
    }
  } catch { /* abaikan */ }
  return { trackId: DEFAULT_TRACK_ID, on: true, volume: 0.5, mode: 'bundled', fileId: null, chosen: false };
}

let state: MusicState = loadState();
const listeners = new Set<() => void>();

export function getMusicState(): MusicState { return state; }
export function subscribeMusic(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* abaikan */ }
  listeners.forEach(fn => fn());
}

// ---------- definisi lagu (semua orisinal) ----------
// Akor ditulis sebagai nada MIDI akar + jenis; melodi sebagai derajat
// tangga nada per langkah 16th (0 = diam), pola 2 bar per akor berputar.
interface SongDef {
  bpm: number;
  swing: number; // 0 lurus, 0.16 ayun jazz/lofi
  chords: { root: number; tones: number[] }[]; // tones = interval dari akar
  melody: number[]; // derajat tangga nada mayor pentatonik-ish, 32 langkah
  scale: number[];
  bassStyle: 'pad' | 'walk' | 'root' | 'eighth';
  chordStyle: 'pad' | 'stab' | 'arp' | 'none';
  drums: 'none' | 'brush' | 'lofi' | 'pop';
  leadWave: OscillatorType;
  leadGain: number;
  lowpass: number;
}

const MAJ7 = [0, 4, 7, 11];
const MIN7 = [0, 3, 7, 10];
const DOM7 = [0, 4, 7, 10];
const MAJ = [0, 4, 7];
const MIN = [0, 3, 7];

const SONGS: Record<string, SongDef> = {
  santai: {
    bpm: 72, swing: 0.04,
    chords: [
      { root: 48, tones: MAJ7 }, { root: 45, tones: MIN7 },
      { root: 41, tones: MAJ7 }, { root: 43, tones: DOM7 },
    ],
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    melody: [5, 0, 0, 4, 0, 0, 3, 0, 2, 0, 0, 0, 3, 0, 4, 0,
             5, 0, 0, 6, 0, 0, 5, 0, 4, 0, 3, 0, 2, 0, 0, 0],
    bassStyle: 'pad', chordStyle: 'pad', drums: 'none',
    leadWave: 'sine', leadGain: 0.10, lowpass: 3200,
  },
  jazz: {
    bpm: 104, swing: 0.17,
    chords: [
      { root: 43, tones: MIN7 }, { root: 48, tones: DOM7 },
      { root: 41, tones: MAJ7 }, { root: 45, tones: DOM7 },
    ],
    scale: [0, 2, 3, 5, 7, 9, 10, 12],
    melody: [0, 0, 5, 0, 4, 0, 3, 4, 0, 0, 6, 0, 5, 4, 0, 0,
             3, 0, 0, 4, 5, 0, 7, 0, 6, 0, 5, 0, 4, 0, 0, 0],
    bassStyle: 'walk', chordStyle: 'stab', drums: 'brush',
    leadWave: 'triangle', leadGain: 0.085, lowpass: 4200,
  },
  piano: {
    bpm: 80, swing: 0.02,
    chords: [
      { root: 50, tones: MIN7 }, { root: 46, tones: MAJ7 },
      { root: 48, tones: MAJ7 }, { root: 45, tones: MIN7 },
    ],
    scale: [0, 2, 3, 7, 9, 12, 14, 15],
    melody: [6, 0, 5, 0, 4, 0, 0, 3, 4, 0, 0, 0, 5, 0, 0, 0,
             4, 0, 3, 0, 2, 0, 3, 0, 4, 0, 0, 0, 0, 0, 0, 0],
    bassStyle: 'root', chordStyle: 'arp', drums: 'none',
    leadWave: 'triangle', leadGain: 0.11, lowpass: 3800,
  },
  lofi: {
    bpm: 78, swing: 0.13,
    chords: [
      { root: 45, tones: MIN7 }, { root: 41, tones: MAJ7 },
      { root: 43, tones: MIN7 }, { root: 40, tones: DOM7 },
    ],
    scale: [0, 3, 5, 7, 10, 12, 15, 17],
    melody: [4, 0, 0, 3, 0, 2, 0, 0, 3, 0, 0, 0, 2, 0, 0, 0,
             5, 0, 0, 4, 0, 3, 0, 2, 1, 0, 2, 0, 0, 0, 0, 0],
    bassStyle: 'root', chordStyle: 'pad', drums: 'lofi',
    leadWave: 'sine', leadGain: 0.10, lowpass: 2100,
  },
  semangat: {
    bpm: 122, swing: 0,
    chords: [
      { root: 48, tones: MAJ }, { root: 43, tones: MAJ },
      { root: 45, tones: MIN }, { root: 41, tones: MAJ },
    ],
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    melody: [5, 0, 5, 0, 6, 0, 5, 4, 3, 0, 4, 0, 5, 0, 0, 0,
             5, 0, 5, 0, 7, 0, 6, 5, 4, 0, 3, 4, 2, 0, 0, 0],
    bassStyle: 'eighth', chordStyle: 'stab', drums: 'pop',
    leadWave: 'triangle', leadGain: 0.09, lowpass: 5200,
  },
};

// ---------- mesin pemutar ----------
let ac: AudioContext | null = null;
let musicGain: GainNode | null = null;
let filterNode: BiquadFilterNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let timer: number | null = null;
let nextStepTime = 0;
let step = 0; // langkah 16th global
let started = false;

function ensureCtx(): AudioContext | null {
  try {
    if (!ac) {
      ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -24; comp.knee.value = 30; comp.ratio.value = 5;
      comp.attack.value = 0.01; comp.release.value = 0.3;
      comp.connect(ac.destination);
      filterNode = ac.createBiquadFilter();
      filterNode.type = 'lowpass'; filterNode.frequency.value = 3200; filterNode.Q.value = 0.3;
      filterNode.connect(comp);
      musicGain = ac.createGain();
      // plafon rendah: musik latar tidak pernah menenggelamkan suara billiard
      musicGain.gain.value = state.volume * 0.16;
      musicGain.connect(filterNode);
      const nlen = ac.sampleRate;
      noiseBuf = ac.createBuffer(1, nlen, ac.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < nlen; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.65 + white * 0.35;
        nd[i] = last * 1.6;
      }
    }
    if (ac.state === 'suspended') void ac.resume();
    return ac;
  } catch { return null; }
}

const midiHz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function tone(t: number, midi: number, dur: number, gain: number, type: OscillatorType, attack = 0.01) {
  if (!ac || !musicGain || gain <= 0.0005) return;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.value = midiHz(midi);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0008, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.4));
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(musicGain);
  o.start(t); o.stop(t + dur + 0.05);
}

function noiseHit(t: number, dur: number, freq: number, gain: number, type: BiquadFilterType = 'highpass') {
  if (!ac || !musicGain || !noiseBuf) return;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = type; f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0008, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  src.connect(f); f.connect(g); g.connect(musicGain);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
}

function kick(t: number, gain: number) {
  if (!ac || !musicGain) return;
  const o = ac.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(52, t + 0.11);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0008, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
  o.connect(g); g.connect(musicGain);
  o.start(t); o.stop(t + 0.18);
}

function scheduleStep(s: number, t: number) {
  const song = SONGS[state.trackId] ?? SONGS.santai;
  const bar = Math.floor(s / 16);
  const inBar = s % 16;
  const chord = song.chords[Math.floor(bar / 2) % song.chords.length];
  const spb = 60 / song.bpm; // detik per ketuk
  const stepDur = spb / 4;
  // ayun: langkah ganjil digeser sedikit ke belakang
  const tt = t + (inBar % 2 === 1 ? song.swing * stepDur : 0);

  // melodi (pola 2 bar berputar, derajat 0 = diam)
  const deg = song.melody[s % 32];
  if (deg > 0) {
    const note = chord.root + 24 + song.scale[Math.min(deg, song.scale.length - 1)];
    tone(tt, note, spb * 1.1, song.leadGain, song.leadWave, 0.012);
    if (song.leadWave === 'triangle') tone(tt, note + 12, spb * 0.5, song.leadGain * 0.22, 'sine', 0.008);
  }

  // bass
  if (song.bassStyle === 'pad') {
    if (s % 32 === 0) tone(t, chord.root, spb * 7.6, 0.075, 'sine', 0.25);
  } else if (song.bassStyle === 'root') {
    if (inBar === 0) tone(t, chord.root, spb * 1.8, 0.11, 'sine', 0.015);
    if (inBar === 10) tone(tt, chord.root + 7, spb * 0.9, 0.07, 'sine', 0.015);
  } else if (song.bassStyle === 'walk') {
    if (inBar % 4 === 0) {
      const walk = [0, 4, 7, 9][Math.floor(inBar / 4)];
      tone(t, chord.root + walk, spb * 0.92, 0.105, 'triangle', 0.01);
    }
  } else if (song.bassStyle === 'eighth') {
    if (inBar % 2 === 0) tone(t, chord.root + (inBar % 8 === 6 ? 7 : 0), spb * 0.42, 0.10, 'triangle', 0.008);
  }

  // akor
  if (song.chordStyle === 'pad') {
    if (s % 32 === 0) {
      for (const iv of chord.tones) tone(t, chord.root + 12 + iv, spb * 7.6, 0.028, 'triangle', 0.4);
    }
  } else if (song.chordStyle === 'stab') {
    if (inBar === 4 || inBar === 12 || (song.drums === 'pop' && inBar % 4 === 2)) {
      for (const iv of chord.tones.slice(1)) tone(tt, chord.root + 12 + iv, spb * 0.55, 0.032, 'triangle', 0.008);
    }
  } else if (song.chordStyle === 'arp') {
    if (inBar % 2 === 0) {
      const seq = [0, 1, 2, 3, 2, 1, 2, 3];
      const iv = chord.tones[seq[Math.floor(inBar / 2)] % chord.tones.length];
      tone(tt, chord.root + 12 + iv, spb * 1.4, 0.05, 'triangle', 0.006);
    }
  }

  // drum lembut
  if (song.drums === 'brush') {
    if (inBar % 4 === 2) noiseHit(tt, 0.07, 5200, 0.020);
    if (inBar === 4 || inBar === 12) noiseHit(tt, 0.09, 1800, 0.028, 'bandpass');
    if (inBar === 0) kick(t, 0.05);
  } else if (song.drums === 'lofi') {
    if (inBar === 0 || inBar === 10) kick(tt, 0.11);
    if (inBar === 4 || inBar === 12) noiseHit(tt, 0.10, 1500, 0.045, 'bandpass');
    if (inBar % 2 === 0) noiseHit(tt, 0.035, 6500, 0.014);
  } else if (song.drums === 'pop') {
    if (inBar % 4 === 0) kick(t, 0.13);
    if (inBar === 4 || inBar === 12) noiseHit(tt, 0.08, 1900, 0.05, 'bandpass');
    if (inBar % 2 === 0) noiseHit(tt, 0.03, 7500, 0.018);
  }
}

function schedulerTick() {
  if (!ac) return;
  const song = SONGS[state.trackId] ?? SONGS.santai;
  const stepDur = 60 / song.bpm / 4;
  while (nextStepTime < ac.currentTime + 0.28) {
    scheduleStep(step, nextStepTime);
    nextStepTime += stepDur;
    step++;
  }
}

function startMusic() {
  const ctx = ensureCtx();
  if (!ctx || timer !== null) return;
  const song = SONGS[state.trackId] ?? SONGS.santai;
  if (filterNode) filterNode.frequency.value = song.lowpass;
  step = 0;
  nextStepTime = ctx.currentTime + 0.08;
  timer = window.setInterval(schedulerTick, 90);
  schedulerTick();
  started = true;
}

function stopMusic() {
  if (timer !== null) { window.clearInterval(timer); timer = null; }
  // nada yang sudah terjadwal reda sendiri dalam <0,3 detik
}

// ---------- lagu berkas bawaan ----------
let bundledAudio: HTMLAudioElement | null = null;

function stopBundledAudio() {
  if (bundledAudio) bundledAudio.pause();
}

function playBundledTrack(trackId: string) {
  const track = MUSIC_TRACKS.find(t => t.id === trackId && t.src);
  if (!track?.src) {
    state = { ...state, mode: 'synth' };
    save();
    if (state.on) startMusic();
    return;
  }
  if (!bundledAudio) {
    bundledAudio = new Audio();
    bundledAudio.preload = 'auto';
    bundledAudio.loop = true;
  }
  if (!bundledAudio.src.endsWith(track.src)) bundledAudio.src = track.src;
  bundledAudio.volume = Math.min(0.85, state.volume * 0.85);
  void bundledAudio.play().catch(() => { /* browser menolak: tunggu klik berikutnya */ });
}

// ---------- lagu MP3 sendiri dari HP (lokal, tanpa server) ----------
// File disimpan sebagai Blob di IndexedDB perangkat ini saja dan diputar
// lewat object URL lokal. Tidak ada unggahan ke server mana pun.
export interface UploadedSong { id: string; name: string; size: number; addedAt: number; }

const DB_NAME = 'istana-billiard-music';
const DB_STORE = 'songs';
let uploadedCache: UploadedSong[] = [];
let fileAudio: HTMLAudioElement | null = null;
let fileObjectUrl: string | null = null;

export function getUploadedSongs(): UploadedSong[] { return uploadedCache; }

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(DB_STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idb<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, mode);
    const req = fn(tx.objectStore(DB_STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

interface StoredSong extends UploadedSong { blob: Blob; }

export async function refreshUploadedSongs(): Promise<UploadedSong[]> {
  try {
    const all = await idb<StoredSong[]>('readonly', s => s.getAll() as IDBRequest<StoredSong[]>);
    uploadedCache = all
      .map(({ id, name, size, addedAt }) => ({ id, name, size, addedAt }))
      .sort((a, b) => a.addedAt - b.addedAt);
  } catch { uploadedCache = []; }
  listeners.forEach(fn => fn());
  return uploadedCache;
}

// tambah MP3/audio dari HP ke playlist lokal; lagu pertama langsung diputar
export async function addUploadedSongs(files: FileList | File[]): Promise<number> {
  const list = Array.from(files).filter(f => f.type.startsWith('audio/') || /\.(mp3|m4a|ogg|wav)$/i.test(f.name));
  let added = 0;
  let firstId: string | null = null;
  for (const f of list) {
    const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      await idb('readwrite', s => s.put({ id, name: f.name.replace(/\.[^.]+$/, ''), size: f.size, addedAt: Date.now() + added, blob: f } as StoredSong));
      added++;
      if (!firstId) firstId = id;
    } catch { /* penyimpanan penuh/ditolak: lewati file ini */ }
  }
  await refreshUploadedSongs();
  if (firstId) await playUploadedSong(firstId);
  return added;
}

export async function deleteUploadedSong(id: string) {
  try { await idb('readwrite', s => s.delete(id)); } catch { /* abaikan */ }
  if (state.fileId === id) {
    stopFileAudio();
    state = { ...state, fileId: null, mode: 'synth' };
    save();
    if (state.on) startMusic();
  }
  await refreshUploadedSongs();
}

function stopFileAudio() {
  if (fileAudio) { fileAudio.pause(); fileAudio.removeAttribute('src'); fileAudio.load(); }
  if (fileObjectUrl) { URL.revokeObjectURL(fileObjectUrl); fileObjectUrl = null; }
}

// putar satu lagu MP3 dari playlist lokal; selesai -> lanjut lagu berikutnya
export async function playUploadedSong(id: string) {
  let rec: StoredSong | undefined;
  try { rec = await idb<StoredSong | undefined>('readonly', s => s.get(id) as IDBRequest<StoredSong | undefined>); }
  catch { rec = undefined; }
  if (!rec) return;
  stopMusic();
  stopBundledAudio();
  stopFileAudio();
  state = { ...state, mode: 'file', fileId: id, on: true };
  save();
  fileObjectUrl = URL.createObjectURL(rec.blob);
  if (!fileAudio) {
    fileAudio = new Audio();
    fileAudio.preload = 'auto';
    fileAudio.addEventListener('ended', () => {
      const list = uploadedCache;
      if (!list.length) return;
      const idx = list.findIndex(s => s.id === state.fileId);
      const next = list[(idx + 1) % list.length];
      if (state.on && state.mode === 'file') void playUploadedSong(next.id);
    });
  }
  fileAudio.src = fileObjectUrl;
  fileAudio.volume = Math.min(0.85, state.volume * 0.85);
  try { await fileAudio.play(); } catch { /* browser menolak: tunggu klik berikutnya */ }
}

function resumeFileAudio() {
  if (fileAudio && state.fileId) {
    fileAudio.volume = Math.min(0.85, state.volume * 0.85);
    void fileAudio.play().catch(() => { /* abaikan */ });
  } else if (state.fileId) {
    void playUploadedSong(state.fileId);
  }
}

// Musik hanya bisa mulai setelah gestur pengguna (aturan browser).
// ensureMusicPlaying dipanggil sinkron di dalam gestur itu (klik tombol
// daftar username / klik pertama pengguna lama). Bila pengguna memilih
// OFF, fungsi ini tidak memaksa musik menyala.
function isMusicPlaying(): boolean {
  if (state.mode === 'file') return !!fileAudio && !fileAudio.paused;
  if (state.mode === 'bundled') return !!bundledAudio && !bundledAudio.paused;
  return timer !== null;
}

export function ensureMusicPlaying() {
  if (!state.on || isMusicPlaying()) return;
  if (state.mode === 'file' && state.fileId) void playUploadedSong(state.fileId);
  else if (state.mode === 'bundled') playBundledTrack(state.trackId);
  else startMusic();
}

// Listener gestur TIDAK dilepas setelah percobaan pertama: bila browser
// menolak play() (mis. pointerdown belum dihitung gestur di sebagian
// browser HP), klik/sentuh berikutnya mencoba lagi sampai musik benar
// benar berputar. Saat sudah berputar atau pengguna OFF, handler ini
// tidak melakukan apa-apa.
let autoArmed = false;
export function initMusicAutoStart() {
  void refreshUploadedSongs();
  if (autoArmed) return;
  autoArmed = true;
  const onGesture = () => { ensureMusicPlaying(); };
  window.addEventListener('pointerdown', onGesture, { passive: true });
  window.addEventListener('touchend', onGesture, { passive: true });
  window.addEventListener('click', onGesture, { passive: true });
  window.addEventListener('keydown', onGesture);
}

export function setMusicOn(on: boolean) {
  state = { ...state, on };
  save();
  if (on) {
    if (state.mode === 'file' && state.fileId) resumeFileAudio();
    else if (state.mode === 'bundled') playBundledTrack(state.trackId);
    else startMusic();
  } else {
    stopMusic();
    stopBundledAudio();
    if (fileAudio) fileAudio.pause();
  }
}

export function setMusicTrack(trackId: string) {
  const track = MUSIC_TRACKS.find(t => t.id === trackId);
  if (!track) return;
  state = { ...state, trackId, on: true, chosen: true, mode: track.src ? 'bundled' : 'synth' };
  save();
  // ganti lagu langsung; sumber musik lain berhenti
  stopFileAudio();
  stopMusic();
  stopBundledAudio();
  if (track.src) playBundledTrack(track.id);
  else startMusic(); // klik memilih lagu adalah gestur pengguna
  void started;
}

export function setMusicVolume(volume: number) {
  state = { ...state, volume: Math.min(1, Math.max(0, volume)) };
  save();
  if (ac && musicGain) {
    musicGain.gain.setTargetAtTime(state.volume * 0.16, ac.currentTime, 0.05);
  }
  if (fileAudio) fileAudio.volume = Math.min(0.85, state.volume * 0.85);
  if (bundledAudio) bundledAudio.volume = Math.min(0.85, state.volume * 0.85);
}
