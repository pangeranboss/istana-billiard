// Heartbeat pemain ke backend Istana Akun untuk panel admin.
// Mengirim ID lokal stabil, username, negara profil, ringkasan progres.
// IP/perangkat/browser dicatat server dari header, hanya tampil di
// panel admin ber-PIN. Semua kegagalan diabaikan: game tetap jalan
// walau backend mati/offline.
import type { PlayerState } from '../store/GameContext';
import { CUES } from '../data/gameData';

const ENDPOINT = 'https://istana-akun.vercel.app/api/billiard/heartbeat';

export function heartbeatPayload(player: PlayerState) {
  const cue = CUES.find(c => c.id === player.selectedCue);
  return {
    playerId: player.uniqueId,
    username: player.name,
    country: player.country,
    level: player.level,
    trophies: player.trophies,
    coins: player.coins,
    wins: player.wins,
    losses: player.losses,
    cueName: cue?.name ?? player.selectedCue,
  };
}

/**
 * Kirim heartbeat. Mengembalikan 'ok' | 'taken' | 'offline'.
 * 'taken' = username sudah dipakai perangkat lain.
 */
export async function sendHeartbeat(player: PlayerState): Promise<'ok' | 'taken' | 'offline'> {
  if (!player.usernameRegistered) return 'offline';
  if (typeof window !== 'undefined' && /^(localhost|127\.)/.test(window.location.hostname)) {
    return 'offline';
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(heartbeatPayload(player)),
      keepalive: true,
    });
    if (res.status === 409) return 'taken';
    return res.ok ? 'ok' : 'offline';
  } catch {
    return 'offline';
  }
}

/** Cek klaim username saat daftar (tanpa mengubah progres). */
export async function claimUsername(player: PlayerState, username: string): Promise<'ok' | 'taken' | 'offline'> {
  return sendHeartbeat({ ...player, name: username, usernameRegistered: true });
}
