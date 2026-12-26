// Pool physics engine — logical units
export const TABLE_W = 1000;
export const TABLE_H = 500;
export const RAIL = 56;
export const CANVAS_W = TABLE_W + RAIL * 2;
export const CANVAS_H = TABLE_H + RAIL * 2;
export const BALL_R = 13.2;
export const POCKET_R = 27;
export const POCKET_R_SIDE = 24;

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  spinX: number;
  spinY: number;
  // orientasi 3D bola (quaternion) untuk gelinding realistis
  qx: number; qy: number; qz: number; qw: number;
  sdx?: number; sdy?: number; // arah tembakan untuk follow/draw
  // animasi masuk lubang: 0..1, dari titik tangkap meluncur ke tengah lubang lalu tenggelam
  sink?: number;
  sinkFromX?: number; sinkFromY?: number;
  sinkToX?: number; sinkToY?: number;
  sinkDur?: number;
  sinkSounded?: boolean;
  sinkVx?: number; sinkVy?: number; // kecepatan saat tertangkap bibir lubang
  sinkWobble?: number; // amplitudo goyangan rahang lubang (bola tidak tepat tengah)
  // memampat halus sesaat benturan (bantalan/bola): amplitudo 0..1,
  // sumbu kompresi (nx,ny), waktu mulai — renderer menganimasikan
  // pegasnya (memampat lalu memantul balik sedikit) ~0,18 detik
  squash?: number; squashNx?: number; squashNy?: number; squashStart?: number;
}

// lekukan bantalan sesaat bola menekan: renderer menggambar bantalan
// tertekan di titik ini lalu kembali seperti pegas karet
export interface CushionDent { side: 'L' | 'R' | 'T' | 'B'; pos: number; amt: number; start: number; }
const cushionDents: CushionDent[] = [];
export function getCushionDents(): CushionDent[] {
  const now = performance.now();
  for (let i = cushionDents.length - 1; i >= 0; i--) {
    if (now - cushionDents[i].start > 320) cushionDents.splice(i, 1);
  }
  return cushionDents;
}

function setSquash(b: Ball, amt: number, nx: number, ny: number) {
  if (amt < 0.04) return;
  // benturan baru yang lebih lemah tidak menimpa getaran yang masih kuat
  const now = performance.now();
  const age = b.squashStart !== undefined ? (now - b.squashStart) / 1000 : 9;
  const current = (b.squash ?? 0) * Math.exp(-age * 18);
  if (amt < current) return;
  b.squash = Math.min(1, amt);
  b.squashNx = nx; b.squashNy = ny;
  b.squashStart = now;
}

export interface Pocket { x: number; y: number; r: number; }

export function getPockets(): Pocket[] {
  const L = RAIL, T = RAIL, R = RAIL + TABLE_W, B = RAIL + TABLE_H, M = RAIL + TABLE_W / 2;
  return [
    { x: L - 6, y: T - 6, r: POCKET_R },
    { x: M, y: T - 12, r: POCKET_R_SIDE },
    { x: R + 6, y: T - 6, r: POCKET_R },
    { x: L - 6, y: B + 6, r: POCKET_R },
    { x: M, y: B + 12, r: POCKET_R_SIDE },
    { x: R + 6, y: B + 6, r: POCKET_R },
  ];
}

export function rackBalls(): Ball[] {
  const balls: Ball[] = [];
  const mk = (id: number, x: number, y: number): Ball => {
    // orientasi awal berbeda tiap bola agar rack terlihat natural
    const a = id * 2.399963; // sudut emas
    const ax = Math.cos(a * 1.7), ay = Math.sin(a * 1.3), az = Math.sin(a);
    const n = Math.hypot(ax, ay, az) || 1;
    const half = (0.6 + (id % 5) * 0.45) / 2;
    const sn = Math.sin(half);
    return { id, x, y, vx: 0, vy: 0, active: true, spinX: 0, spinY: 0,
      qx: (ax / n) * sn, qy: (ay / n) * sn, qz: (az / n) * sn, qw: Math.cos(half) };
  };
  // cue
  balls.push(mk(0, RAIL + TABLE_W * 0.25, RAIL + TABLE_H * 0.5));
  // rack at 3/4
  const ax = RAIL + TABLE_W * 0.68;
  const ay = RAIL + TABLE_H * 0.5;
  const gap = BALL_R * 2 + 0.6;
  // standard-ish order
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  let k = 0;
  for (let row = 0; row < 5; row++) {
    for (let i = 0; i <= row; i++) {
      const x = ax + row * gap * 0.87;
      const y = ay + (i - row / 2) * gap;
      balls.push(mk(order[k++], x, y));
    }
  }
  return balls;
}

export function ballsMoving(balls: Ball[]): boolean {
  // bola yang sedang tenggelam di lubang dihitung masih bergerak,
  // jadi evaluasi giliran/respawn menunggu animasinya selesai
  return balls.some(b => b.active && (b.sink !== undefined || Math.abs(b.vx) > 0.02 || Math.abs(b.vy) > 0.02 || Math.abs(b.spinY) > 0.18));
}

export interface StepResult {
  potted: number[];
  cuePotted: boolean;
  firstHit: number | null;
  cushionHit: boolean;
}

// Putar orientasi bola mengikuti gelinding tanpa selip:
// sumbu rotasi tegak lurus arah gerak, sudut = jarak tempuh / jari-jari.
function rollBall(b: Ball, dx: number, dy: number, extraSpin: number, dt: number) {
  const dist = Math.hypot(dx, dy);
  let ax = 0, ay = 0, angle = 0;
  if (dist > 1e-9) {
    ax = -dy / dist;
    ay = dx / dist;
    angle = dist / BALL_R;
  }
  // spin samping (english) menambah putaran mengelilingi sumbu tegak
  const az = extraSpin;
  const total = Math.hypot(ax * angle, ay * angle, az);
  if (total < 1e-9) return;
  const inv = 1 / total;
  const half = total / 2;
  const sn = Math.sin(half);
  const qx = ax * angle * inv * sn;
  const qy = ay * angle * inv * sn;
  const qz = az * inv * sn;
  const qw = Math.cos(half);
  // q = dq * q (rotasi di ruang meja)
  const nx = qw * b.qx + qx * b.qw + qy * b.qz - qz * b.qy;
  const ny = qw * b.qy - qx * b.qz + qy * b.qw + qz * b.qx;
  const nz = qw * b.qz + qx * b.qy - qy * b.qx + qz * b.qw;
  const nw = qw * b.qw - qx * b.qx - qy * b.qy - qz * b.qz;
  const norm = Math.hypot(nx, ny, nz, nw) || 1;
  b.qx = nx / norm; b.qy = ny / norm; b.qz = nz / norm; b.qw = nw / norm;
  void dt;
}

export function stepPhysics(
  balls: Ball[],
  dt: number,
  trackFirst: { done: boolean; cueWasMoving: boolean } | null,
  res: StepResult
): void {
  const pockets = getPockets();
  const L = RAIL + BALL_R, R = RAIL + TABLE_W - BALL_R, T = RAIL + BALL_R, B = RAIL + TABLE_H - BALL_R;
  const frames = dt * 60; // kecepatan dalam satuan per frame 60fps

  for (const b of balls) {
    if (!b.active) continue;
    if (b.sink !== undefined) {
      // meluncur ke tengah lubang lalu tenggelam; durasi sudah dihitung
      // dari kecepatan bola saat tertangkap lubang
      b.sink = Math.min(1, b.sink + dt / (b.sinkDur ?? 0.4));
      const p = b.sink;
      const fx = b.sinkFromX ?? b.x, fy = b.sinkFromY ?? b.y;
      const tx = b.sinkToX ?? b.x, ty = b.sinkToY ?? b.y;
      // Fase 1 (p<0.45): bergulir di atas bibir mengikuti momentum masuk,
      // jalur melengkung halus ke tengah lubang, bukan garis lurus kaku.
      // Fase 2: pusat bola melewati bibir, gravitasi mengambil alih —
      // bola berhenti bergulir maju dan jatuh ke kantong (renderer
      // mengecilkan + menggelapkan dengan percepatan jatuh).
      const slide = Math.min(1, p / 0.45);
      const ease = 1 - Math.pow(1 - slide, 2.6);
      let nx = fx + (tx - fx) * ease;
      let ny = fy + (ty - fy) * ease;
      // lengkungan momentum: titik kontrol digeser searah kecepatan masuk
      const bow = Math.sin(ease * Math.PI) * 0.35;
      nx += (b.sinkVx ?? 0) * bow;
      ny += (b.sinkVy ?? 0) * bow;
      // goyangan rahang: bola yang masuk tidak tepat tengah bergetar
      // kecil menyamping lalu reda saat jatuh
      const wob = (b.sinkWobble ?? 0) * Math.sin(p * Math.PI * 5) * (1 - p) * (1 - p);
      const ddx = tx - fx, ddy = ty - fy;
      const dl = Math.hypot(ddx, ddy) || 1;
      nx += (-ddy / dl) * wob;
      ny += (ddx / dl) * wob;
      // selama jatuh bola masih berputar pelan mengikuti arah masuk
      rollBall(b, nx - b.x, ny - b.y, 0, dt);
      b.x = nx; b.y = ny;
      if (p >= 0.72 && !b.sinkSounded) {
        b.sinkSounded = true;
        onPocketDropSound();
      }
      if (p >= 1) {
        b.active = false;
        b.sink = undefined;
        b.vx = 0; b.vy = 0; b.spinX = 0; b.spinY = 0;
        if (b.id === 0) res.cuePotted = true;
        else if (!res.potted.includes(b.id)) res.potted.push(b.id);
      }
      continue;
    }
    let speed = Math.hypot(b.vx, b.vy);
    if (speed === 0 && Math.abs(b.spinY) > 0.02 && b.sdx !== undefined) {
      // bola sesaat berhenti saat draw/follow: spin tetap menarik/mendorongnya
      const accel = -b.spinY * 0.20 * frames;
      b.vx += (b.sdx ?? 0) * accel;
      b.vy += (b.sdy ?? 0) * accel;
      b.spinY *= Math.pow(0.982, frames);
      speed = Math.hypot(b.vx, b.vy);
    }
    if (speed > 0) {
      const ux = b.vx / speed, uy = b.vy / speed;
      // follow/draw: topspin (spinY negatif) mendorong bola maju,
      // backspin (spinY positif) menahan lalu menarik mundur, lalu memudar
      if (Math.abs(b.spinY) > 0.02) {
        const accel = -b.spinY * 0.20 * frames;
        b.vx += (b.sdx ?? ux) * accel;
        b.vy += (b.sdy ?? uy) * accel;
        b.spinY *= Math.pow(0.982, frames);
      }
      // efek samping (english) melengkungkan jalur sangat halus
      if (speed > 0.4 && Math.abs(b.spinX) > 0.02) {
        const curve = b.spinX * Math.min(speed, 8) * 0.0016 * frames;
        b.vx += -uy * curve;
        b.vy += ux * curve;
      }
      b.spinX *= Math.pow(0.992, frames);
      speed = Math.hypot(b.vx, b.vy);
      // gesekan kain: hambatan gelinding hampir konstan + sedikit drag udara,
      // jadi bola melambat halus dan berhenti natural, bukan meluncur kaku
      const decel = (0.018 + 0.00035 * speed * speed) * frames;
      if (speed <= decel || speed < 0.018) {
        // tempuh sisa jarak kecil terakhir lalu berhenti
        const remain = speed > 0 ? (speed * speed) / (2 * (0.018 + 0.00035 * speed * speed)) : 0;
        const travel = Math.min(remain, speed * frames);
        const dx = (b.vx / (speed || 1)) * travel;
        const dy = (b.vy / (speed || 1)) * travel;
        b.x += dx; b.y += dy;
        rollBall(b, dx, dy, b.spinX * 0.02 * frames, dt);
        b.vx = 0; b.vy = 0;
        continue;
      }
      const scale = (speed - decel) / speed;
      b.vx *= scale;
      b.vy *= scale;
    }
    const dx = b.vx * frames;
    const dy = b.vy * frames;
    b.x += dx;
    b.y += dy;
    rollBall(b, dx, dy, b.spinX * 0.035 * frames, dt);
  }

  // cushions: pantulan bantalan, lebih lembut di kecepatan tinggi,
  // gesekan tangensial dan english mengubah sudut pantul secara wajar
  for (const b of balls) {
    if (!b.active || b.sink !== undefined || (b.vx === 0 && b.vy === 0)) continue;
    let nearPocket = false;
    for (const p of pockets) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      // zona rahang lubang: bantalan terpotong di mulut kantong, jadi bola
      // yang meluncur diagonal ke lubang sudut tidak memantul dari papan
      // sebelum sempat jatuh — seperti meja asli
      if (d < p.r + BALL_R * 1.7) { nearPocket = true; break; }
    }
    if (nearPocket) continue;
    const speed = Math.hypot(b.vx, b.vy);
    // kecepatan keluar selalu lebih pelan: karet bantalan menyerap energi,
    // makin kencang benturan makin besar serapannya
    const restitution = Math.max(0.66, 0.82 - speed * 0.008);
    // gesekan tangensial: benturan menyerempet mempertahankan lebih banyak
    // kecepatan menyamping daripada benturan tegak lurus
    const tangentKeepFor = (vn: number, vt: number) =>
      0.90 + 0.06 * Math.min(1, Math.abs(vt) / (Math.abs(vn) + Math.abs(vt) + 1e-6));
    // english mengubah sudut pantul secara wajar: dorongan menyamping
    // sebanding spin dan keras benturan, dibatasi agar tidak melompat
    const englishKick = (vn: number) =>
      Math.max(-2.4, Math.min(2.4, b.spinX * (0.35 + Math.abs(vn) * 0.16)));
    let hit = false;
    let impact = 0;
    // hanya memantul bila bergerak menuju bantalan, jadi bola boleh
    // menekan masuk sedikit (lekukan) tanpa memicu pantulan berulang
    const press = (vn: number) => Math.min(3.2, Math.abs(vn) * 0.22);
    if (b.x < L && b.vx < 0) {
      impact = Math.abs(b.vx);
      b.x = L - press(b.vx);
      b.vy = b.vy * tangentKeepFor(b.vx, b.vy) + englishKick(b.vx);
      b.vx = Math.abs(b.vx) * restitution;
      hit = true;
      cushionDents.push({ side: 'L', pos: b.y, amt: Math.min(1, impact / 13), start: performance.now() });
      setSquash(b, Math.min(1, impact / 11), 1, 0);
    } else if (b.x > R && b.vx > 0) {
      impact = Math.abs(b.vx);
      b.x = R + press(b.vx);
      b.vy = b.vy * tangentKeepFor(b.vx, b.vy) - englishKick(b.vx);
      b.vx = -Math.abs(b.vx) * restitution;
      hit = true;
      cushionDents.push({ side: 'R', pos: b.y, amt: Math.min(1, impact / 13), start: performance.now() });
      setSquash(b, Math.min(1, impact / 11), 1, 0);
    }
    if (b.y < T && b.vy < 0) {
      impact = Math.max(impact, Math.abs(b.vy));
      b.y = T - press(b.vy);
      b.vx = b.vx * tangentKeepFor(b.vy, b.vx) - englishKick(b.vy);
      b.vy = Math.abs(b.vy) * restitution;
      hit = true;
      cushionDents.push({ side: 'T', pos: b.x, amt: Math.min(1, impact / 13), start: performance.now() });
      setSquash(b, Math.min(1, impact / 11), 0, 1);
    } else if (b.y > B && b.vy > 0) {
      impact = Math.max(impact, Math.abs(b.vy));
      b.y = B + press(b.vy);
      b.vx = b.vx * tangentKeepFor(b.vy, b.vx) + englishKick(b.vy);
      b.vy = -Math.abs(b.vy) * restitution;
      hit = true;
      cushionDents.push({ side: 'B', pos: b.x, amt: Math.min(1, impact / 13), start: performance.now() });
      setSquash(b, Math.min(1, impact / 11), 0, 1);
    }
    if (hit) {
      res.cushionHit = true; b.spinX *= 0.55; b.spinY *= 0.7;
      // thud lembut tepat saat kontak, kerasnya mengikuti benturan
      if (impact > 0.22) onCushionSound(Math.min(1, impact / 15));
    }
  }

  // ball-ball collisions (iterate twice for stability)
  for (let iter = 0; iter < 2; iter++) {
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (!a.active || a.sink !== undefined) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const c = balls[j];
        if (!c.active || c.sink !== undefined) continue;
        const dx = c.x - a.x, dy = c.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minD = BALL_R * 2;
        if (dist > 0 && dist < minD) {
          const nx = dx / dist, ny = dy / dist;
          const overlap = (minD - dist) / 2;
          a.x -= nx * overlap; a.y -= ny * overlap;
          c.x += nx * overlap; c.y += ny * overlap;
          const rvx = c.vx - a.vx, rvy = c.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const restitution = 0.96;
            const jimp = -(1 + restitution) * vn / 2;
            a.vx -= jimp * nx; a.vy -= jimp * ny;
            c.vx += jimp * nx; c.vy += jimp * ny;
            // gesekan antar bola (throw) sangat kecil ke arah tangensial
            const tx = -ny, ty = nx;
            const vt = rvx * tx + rvy * ty;
            const throwImp = vt * 0.012;
            a.vx += throwImp * tx; a.vy += throwImp * ty;
            c.vx -= throwImp * tx; c.vy -= throwImp * ty;
            // sisa follow/draw bekerja lewat akselerasi spin di langkah berikut,
            // cukup dorongan kecil sesaat tumbukan agar tidak kaku
            if (a.id === 0) {
              if (Math.abs(a.spinY) > 0.05) {
                a.vx += nx * -a.spinY * 0.9;
                a.vy += ny * -a.spinY * 0.9;
              }
              if (trackFirst && !trackFirst.done && trackFirst.cueWasMoving) {
                res.firstHit = c.id;
                trackFirst.done = true;
              }
            } else if (c.id === 0) {
              if (Math.abs(c.spinY) > 0.05) {
                c.vx += nx * c.spinY * 0.9;
                c.vy += ny * c.spinY * 0.9;
              }
              if (trackFirst && !trackFirst.done && trackFirst.cueWasMoving) {
                res.firstHit = a.id;
                trackFirst.done = true;
              }
            }
            // getaran halus kedua bola searah benturan, besarnya
            // mengikuti keras tabrakan
            const vib = Math.min(1, Math.abs(vn) / 10);
            setSquash(a, vib, nx, ny);
            setSquash(c, vib, nx, ny);
            onCollideSound(Math.min(1, Math.abs(vn) / 12));
          }
        }
      }
    }
  }

  // pockets: bola tertangkap lalu beranimasi meluncur ke tengah lubang
  // dan tenggelam; hasil masuk dicatat setelah animasi selesai
  for (const b of balls) {
    if (!b.active || b.sink !== undefined) continue;
    for (const p of pockets) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < p.r) {
        const speed = Math.hypot(b.vx, b.vy); // satuan per frame 60fps
        // waktu meluncur ke tengah mengikuti kecepatan bola,
        // ditambah waktu jatuh ke kantong; bola kencang masuk cepat,
        // bola pelan menggantung sebentar di bibir lubang lalu tenggelam
        const slide = d / Math.max(speed * 60, 60);
        b.sink = 0;
        b.sinkFromX = b.x; b.sinkFromY = b.y;
        b.sinkToX = p.x; b.sinkToY = p.y;
        b.sinkDur = Math.max(0.30, Math.min(0.78, slide + 0.30));
        b.sinkSounded = false;
        b.sinkVx = b.vx; b.sinkVy = b.vy;
        // seberapa jauh dari garis tengah lubang: makin meleset dan makin
        // kencang, makin terasa goyangan rahang kantongnya
        const ex = p.x - b.x, ey = p.y - b.y;
        const el = Math.hypot(ex, ey) || 1;
        const offCenter = speed > 0 ? Math.abs((b.vx * ey - b.vy * ex) / (speed * el)) : 0;
        b.sinkWobble = Math.min(3.2, offCenter * Math.min(speed, 14) * 0.35);
        b.vx = 0; b.vy = 0;
        onPocketSound(Math.min(1, speed / 14));
        break;
      }
    }
  }

}

// ---------- suara billiard WebAudio (tanpa aset) ----------
// Semua bunyi dibuat lembut dan enak didengar: volume master rendah,
// serangan (attack) dihaluskan, frekuensi menusuk dipotong lowpass hangat.
// Hanya klik pendek sodok/tabrak, thud bantalan hangat, kantong, dan
// bunyi antarmuka lembut. TANPA gelinding kontinu/gema (terdengar angin).
let audioCtx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ctx(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 28;
      comp.ratio.value = 6;
      comp.attack.value = 0.006;
      comp.release.value = 0.22;
      comp.connect(audioCtx.destination);
      // lowpass hangat: membuang desis tajam di atas 5,2 kHz
      const warmth = audioCtx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 5200;
      warmth.Q.value = 0.4;
      warmth.connect(comp);
      master = audioCtx.createGain();
      master.gain.value = 0.38;
      master.connect(warmth);
      const nlen = audioCtx.sampleRate;
      noiseBuf = audioCtx.createBuffer(1, nlen, audioCtx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      // noise dilembutkan (rata-rata berjalan) agar tidak kasar
      let last = 0;
      for (let i = 0; i < nlen; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.72 + white * 0.28;
        nd[i] = last * 1.7;
      }
    }
    if (audioCtx.state === 'suspended') void audioCtx.resume();
    return audioCtx;
  } catch { return null; }
}

function out(node: AudioNode) {
  if (!master) return;
  node.connect(master);
}

// amplop lembut: naik halus 4ms lalu meluruh, tidak pernah meledak tiba-tiba
function softGain(ac: AudioContext, t: number, dur: number, gain: number) {
  const g = ac.createGain();
  const attack = Math.min(0.004, dur * 0.25);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  return g;
}

function noiseBurst(t: number, dur: number, type: BiquadFilterType, freq: number, q: number, gain: number, freqEnd?: number) {
  const ac = audioCtx;
  if (!ac || !noiseBuf || gain <= 0.0005) return;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  src.playbackRate.value = 0.92 + Math.random() * 0.16;
  const f = ac.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + dur);
  const g = softGain(ac, t, dur, gain);
  src.connect(f); f.connect(g);
  out(g);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

function ping(t: number, freq: number, dur: number, gain: number, type: OscillatorType = 'sine', freqEnd?: number) {
  const ac = audioCtx;
  if (!ac || gain <= 0.0005) return;
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (freqEnd) o.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
  const g = softGain(ac, t, dur, gain);
  o.connect(g);
  out(g);
  o.start(t); o.stop(t + dur + 0.02);
}

let lastClick = 0;
let lastClickGain = 0;
// tabrakan bola: klik fenolik lembut, tidak menusuk
export function onCollideSound(intensity: number) {
  const now = performance.now();
  const gain = Math.pow(Math.min(1, intensity), 1.5);
  if (now - lastClick < 45 && gain <= lastClickGain) return;
  lastClick = now; lastClickGain = gain;
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const detune = 0.96 + Math.random() * 0.08;
  noiseBurst(t, 0.016, 'bandpass', 2400 * detune, 0.8, 0.20 * gain);
  ping(t, 1650 * detune, 0.055, 0.085 * gain);
  ping(t, 2480 * detune, 0.032, 0.038 * gain);
  if (gain > 0.45) ping(t, 880 * detune, 0.060, 0.035 * gain);
}

let lastCushion = 0;
// pantulan bantalan/papan: thud karet-kayu hangat
export function onCushionSound(intensity: number) {
  const now = performance.now();
  if (now - lastCushion < 80) return;
  lastCushion = now;
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const gain = Math.pow(Math.min(1, intensity), 1.35);
  ping(t, 104, 0.13, 0.22 * gain, 'sine', 58);
  ping(t, 196, 0.07, 0.045 * gain, 'triangle', 130);
  noiseBurst(t, 0.05, 'lowpass', 340, 0.6, 0.10 * gain, 180);
}

// bola tertangkap kantong: ketuk kayu lembut
export function onPocketSound(intensity = 0.5) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const gain = 0.3 + Math.min(1, intensity) * 0.55;
  ping(t, 440, 0.07, 0.075 * gain, 'triangle', 260);
  noiseBurst(t, 0.035, 'bandpass', 760, 0.9, 0.075 * gain);
}

// bola jatuh ke dasar kantong: gedebuk dalam yang hangat
export function onPocketDropSound() {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  ping(t, 118, 0.16, 0.20, 'sine', 56);
  noiseBurst(t, 0.06, 'lowpass', 300, 0.6, 0.085, 160);
  ping(t + 0.055, 1320, 0.035, 0.018);
}

// stick menyodok bola putih: klik kulit lembut + badan kayu hangat
export function onCueSound(power = 0.5) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const gain = 0.22 + Math.pow(Math.min(1, Math.max(0, power)), 1.3) * 0.62;
  noiseBurst(t, 0.014, 'bandpass', 1900, 0.8, 0.20 * gain);
  ping(t, 1220, 0.038, 0.060 * gain);
  ping(t, 300, 0.075, 0.055 * gain, 'triangle', 205);
}

// tik lembut saat avatar lawan berganti; makin dekat terkunci makin rendah
export function onSearchTickSound(progress = 0) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const p = Math.min(1, Math.max(0, progress));
  const freq = 1180 - p * 360;
  ping(t, freq, 0.045, 0.045 + p * 0.018, 'sine');
  noiseBurst(t, 0.010, 'bandpass', 1500 - p * 350, 0.8, 0.028);
}

// lawan terkunci: dua nada lembut menyenangkan
export function onLockedSound() {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  ping(t, 659, 0.16, 0.075, 'sine');
  ping(t + 0.09, 880, 0.22, 0.080, 'sine');
}

// koin masuk pot: denting kecil lembut, tidak nyaring
export function onCoinSound(step = 0) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  const base = 1560 + Math.min(4, step) * 90;
  ping(t, base, 0.09, 0.040, 'sine');
  ping(t, base * 1.5, 0.055, 0.016, 'sine');
  noiseBurst(t, 0.010, 'bandpass', 2200, 0.8, 0.018);
}

// hitung mundur: tik hangat; angka terakhir sedikit lebih tinggi
export function onCountdownSound(final = false) {
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime;
  ping(t, final ? 880 : 660, final ? 0.20 : 0.11, 0.070, 'sine');
  ping(t, final ? 1320 : 990, 0.07, 0.020, 'sine');
}

// pemenang: arpeggio lembut menyenangkan
export function onWinSound() {
  const ac = ctx();
  if (!ac) return;
  [523, 659, 784, 1046].forEach((f, i) => {
    ping(ac.currentTime + i * 0.13, f, 0.42, 0.075, 'sine');
    ping(ac.currentTime + i * 0.13, f / 2, 0.42, 0.028, 'triangle');
  });
}

// ---------- AI ----------
export function computeAIShot(balls: Ball[], targets: number[], skill: number): { angle: number; power: number; spinX: number; spinY: number } {
  const cue = balls.find(b => b.id === 0 && b.active);
  const pockets = getPockets();
  if (!cue) return { angle: 0, power: 0.5, spinX: 0, spinY: 0 };
  const cands = balls.filter(b => b.active && targets.includes(b.id));
  const list = cands.length ? cands : balls.filter(b => b.active && b.id !== 0);
  let best: { angle: number; power: number; score: number } | null = null;
  for (const t of list) {
    for (const p of pockets) {
      const dTP = Math.hypot(t.x - p.x, t.y - p.y);
      const dCT = Math.hypot(cue.x - t.x, cue.y - t.y);
      // ghost ball position: behind target opposite pocket
      const dirX = (t.x - p.x) / (dTP || 1);
      const dirY = (t.y - p.y) / (dTP || 1);
      const gx = t.x + dirX * BALL_R * 2;
      const gy = t.y + dirY * BALL_R * 2;
      const ang = Math.atan2(gy - cue.y, gx - cue.x);
      // cut angle penalty
      const cueDirX = Math.cos(ang), cueDirY = Math.sin(ang);
      const objDirX = -dirX, objDirY = -dirY;
      const dot = cueDirX * objDirX + cueDirY * objDirY;
      if (dot < 0.15) continue; // too thin
      // obstruction check cue->ghost
      if (isPathBlocked(balls, cue.x, cue.y, gx, gy, [0, t.id])) continue;
      if (isPathBlocked(balls, t.x, t.y, p.x, p.y, [t.id])) continue;
      const score = dot * 2 - (dCT + dTP) / 1600;
      const power = Math.min(1, Math.max(0.25, (dCT * 0.55 + dTP * 0.45) / 700 + 0.15));
      if (!best || score > best.score) best = { angle: ang, power, score };
    }
  }
  if (!best) {
    // fallback: hit nearest ball directly
    let nb = list[0];
    let nd = Infinity;
    for (const t of list) {
      const d = Math.hypot(cue.x - t.x, cue.y - t.y);
      if (d < nd) { nd = d; nb = t; }
    }
    if (!nb) return { angle: Math.random() * Math.PI * 2, power: 0.6, spinX: 0, spinY: 0 };
    return { angle: Math.atan2(nb.y - cue.y, nb.x - cue.x), power: 0.55, spinX: 0, spinY: 0 };
  }
  const err = (1 - skill) * 0.09 * (Math.random() * 2 - 1) + (Math.random() * 2 - 1) * 0.008;
  const powerJitter = (Math.random() * 2 - 1) * (1 - skill) * 0.12;
  return {
    angle: best.angle + err,
    power: Math.min(1, Math.max(0.12, best.power + powerJitter)),
    spinX: skill > 0.5 && Math.random() < 0.3 ? (Math.random() * 2 - 1) * 0.5 : 0,
    spinY: skill > 0.6 && Math.random() < 0.35 ? (Math.random() * 2 - 1) * 0.6 : 0,
  };
}

function isPathBlocked(balls: Ball[], x1: number, y1: number, x2: number, y2: number, ignore: number[]): boolean {
  for (const b of balls) {
    if (!b.active || ignore.includes(b.id)) continue;
    const d = distPointSeg(b.x, b.y, x1, y1, x2, y2);
    if (d < BALL_R * 1.9) return true;
  }
  return false;
}
function distPointSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// raycast for aim line: find first ball hit along direction
export function raycastAim(balls: Ball[], fromX: number, fromY: number, angle: number, maxLen: number): { hitBall: Ball | null; hitX: number; hitY: number; len: number } {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let bestLen = maxLen;
  let hitBall: Ball | null = null;
  // cushions
  const L = RAIL + BALL_R, R = RAIL + TABLE_W - BALL_R, T = RAIL + BALL_R, B = RAIL + TABLE_H - BALL_R;
  let tC = maxLen;
  if (dx > 0) tC = Math.min(tC, (R - fromX) / dx);
  else if (dx < 0) tC = Math.min(tC, (fromX - L) / -dx);
  if (dy > 0) tC = Math.min(tC, (B - fromY) / dy);
  else if (dy < 0) tC = Math.min(tC, (fromY - T) / -dy);
  bestLen = Math.max(0, Math.min(bestLen, tC));
  for (const b of balls) {
    if (!b.active || b.id === 0) continue;
    const rx = b.x - fromX, ry = b.y - fromY;
    const proj = rx * dx + ry * dy;
    if (proj < 0 || proj > bestLen) continue;
    const perp = Math.abs(-rx * dy + ry * dx);
    if (perp < BALL_R * 2) {
      const offset = Math.sqrt(Math.max(0, (BALL_R * 2) ** 2 - perp * perp));
      const hLen = proj - offset;
      if (hLen > 0 && hLen < bestLen) { bestLen = hLen; hitBall = b; }
    }
  }
  return { hitBall, hitX: fromX + dx * bestLen, hitY: fromY + dy * bestLen, len: bestLen };
}
