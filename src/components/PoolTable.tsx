import React, { forwardRef, useEffect, useImperativeHandle, useRef, useCallback } from 'react';
import {
  TABLE_W, TABLE_H, RAIL, CANVAS_W, CANVAS_H, BALL_R,
  Ball, rackBalls, stepPhysics, ballsMoving, getPockets,
  computeAIShot, raycastAim, onCueSound, getCushionDents,
} from '../game/engine';
import { BALL_COLORS, CueStats, TableItem } from '../data/gameData';

export interface HudState {
  turn: 'player' | 'bot';
  phase: string;
  playerGroup: 'solid' | 'stripe' | null;
  botGroup: 'solid' | 'stripe' | null;
  playerPotted: number[];
  botPotted: number[];
  message: string;
  timer: number;
  timerMax: number;
  pottedCount: number;
  breakShot: boolean;
}

export interface PoolTableHandle {
  shoot: () => void;
  setPowerExternal: (p: number) => void;
}

interface Props {
  mode: 'practice' | 'vsAI' | 'event';
  botSkill: number;
  cueStats: CueStats;
  cueShaft?: string[];
  botCueShaft?: string[];
  table: TableItem;
  power: number;
  spin: { x: number; y: number };
  onHUD: (h: HudState) => void;
  onEnd: (won: boolean, reason: string) => void;
  onFirstBreak?: () => void;
}

const STICK_PAD = 340; // ruang overlay agar stick penuh terlihat keluar meja

type Phase = 'aim' | 'moving' | 'ballInHand' | 'over';
type Group = 'solid' | 'stripe' | null;

function groupOf(id: number): 'solid' | 'stripe' | 'eight' {
  if (id === 8) return 'eight';
  return id < 8 ? 'solid' : 'stripe';
}

const PoolTable = forwardRef<PoolTableHandle, Props>(function PoolTable({ mode, botSkill, cueStats, cueShaft, botCueShaft, table, power, spin, onHUD, onEnd }, ref) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stickCanvasRef = useRef<HTMLCanvasElement>(null);
  const shotAngleRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const ballsRef = useRef<Ball[]>(rackBalls());
  const aimRef = useRef(0);
  const powerRef = useRef(power);
  const spinRef = useRef(spin);
  const cueShaftRef = useRef(cueShaft);
  const botCueShaftRef = useRef(botCueShaft);
  const phaseRef = useRef<Phase>('aim');
  const turnRef = useRef<'player' | 'bot'>(mode === 'practice' ? 'player' : 'player');
  const playerGroupRef = useRef<Group>(null);
  const botGroupRef = useRef<Group>(null);
  const playerPottedRef = useRef<number[]>([]);
  const botPottedRef = useRef<number[]>([]);
  const breakRef = useRef(true);
  const msgRef = useRef('Bidik bola putih ke arah bola rack');
  const timerRef = useRef(30);
  const timerMaxRef = useRef(30);
  const aiPlanRef = useRef<{ angle: number; power: number; spinX: number; spinY: number } | null>(null);
  const aiTimerRef = useRef(0);
  const shotTrackRef = useRef<{ done: boolean; cueWasMoving: boolean }>({ done: false, cueWasMoving: false });
  const shotResRef = useRef({ potted: [] as number[], cuePotted: false, firstHit: null as number | null, cushionHit: false });
  const cueAnimRef = useRef(0); // pullback anim
  const placingRef = useRef<{ x: number; y: number } | null>(null);

  const isPractice = mode === 'practice';

  const pushHUD = useCallback(() => {
    onHUD({
      turn: turnRef.current,
      phase: phaseRef.current,
      playerGroup: playerGroupRef.current,
      botGroup: botGroupRef.current,
      playerPotted: [...playerPottedRef.current],
      botPotted: [...botPottedRef.current],
      message: msgRef.current,
      timer: timerRef.current,
      timerMax: timerMaxRef.current,
      pottedCount: playerPottedRef.current.length + botPottedRef.current.length,
      breakShot: breakRef.current,
    });
  }, [onHUD]);

  // sync props
  useEffect(() => { powerRef.current = power; }, [power]);
  useEffect(() => { spinRef.current = spin; }, [spin]);
  useEffect(() => { cueShaftRef.current = cueShaft; }, [cueShaft]);
  useEffect(() => { botCueShaftRef.current = botCueShaft; }, [botCueShaft]);
  useEffect(() => {
    const t = 15 + cueStats.waktu * 2;
    timerMaxRef.current = t;
    timerRef.current = t;
  }, [cueStats.waktu]);

  const aimLen = 200 + cueStats.membidik * 28;

  const doShoot = useCallback((angle: number, pow: number, sx: number, sy: number) => {
    const balls = ballsRef.current;
    const cue = balls.find(b => b.id === 0);
    if (!cue || !cue.active || phaseRef.current === 'moving' || phaseRef.current === 'over') return;
    const powerMult = 0.75 + cueStats.kekuatan * 0.055;
    const speed = (2 + (pow / 100) * 26) * powerMult;
    cue.vx = Math.cos(angle) * speed;
    cue.vy = Math.sin(angle) * speed;
    cue.spinX = sx;
    cue.spinY = sy;
    cue.sdx = Math.cos(angle);
    cue.sdy = Math.sin(angle);
    phaseRef.current = 'moving';
    shotTrackRef.current = { done: false, cueWasMoving: true };
    shotResRef.current = { potted: [], cuePotted: false, firstHit: null, cushionHit: false };
    cueAnimRef.current = 1; // strike anim
    shotAngleRef.current = angle;
    onCueSound(pow / 100);
    msgRef.current = turnRef.current === 'player' ? 'Tembakan Anda meluncur...' : 'Komputer menembak...';
    pushHUD();
  }, [cueStats.kekuatan, pushHUD]);

  useImperativeHandle(ref, () => ({
    shoot: () => {
      if (phaseRef.current !== 'aim') return;
      if (turnRef.current !== 'player') return;
      if (powerRef.current < 3) return;
      doShoot(aimRef.current, powerRef.current, spinRef.current.x, spinRef.current.y);
    },
    setPowerExternal: (p: number) => { powerRef.current = p; },
  }), [doShoot]);

  // ---------- rules evaluation ----------
  const evaluateShot = useCallback(() => {
    const shooter = turnRef.current;
    const res = shotResRef.current;
    const potted = res.potted;
    const wasBreak = breakRef.current;
    breakRef.current = false;

    const myGroup = shooter === 'player' ? playerGroupRef.current : botGroupRef.current;
    // const oppGroup = shooter === 'player' ? botGroupRef.current : playerGroupRef.current;

    // practice mode: simple
    if (isPractice) {
      for (const id of potted) {
        if (!playerPottedRef.current.includes(id)) playerPottedRef.current.push(id);
      }
      if (res.cuePotted) {
        const cue = ballsRef.current.find(b => b.id === 0)!;
        cue.active = true; cue.vx = 0; cue.vy = 0; cue.x = RAIL + TABLE_W * 0.25; cue.y = RAIL + TABLE_H * 0.5;
        // nudge if occupied
        ensureFree(cue);
        msgRef.current = 'Scratch! Bola putih kembali ke meja.';
      } else if (potted.length) {
        msgRef.current = potted.length > 1 ? `Luar biasa! ${potted.length} bola masuk!` : `Bagus! Bola ${potted[0]} masuk.`;
      } else {
        msgRef.current = 'Belum masuk. Coba lagi!';
      }
      const total = playerPottedRef.current;
      const solids = total.filter(n => n < 8 && n > 0).length;
      const stripes = total.filter(n => n > 8).length;
      const has8 = total.includes(8);
      if (has8) {
        if (solids === 7 && stripes === 7) {
          phaseRef.current = 'over';
          msgRef.current = 'Semua bola masuk! Latihan selesai 🏆';
          pushHUD();
          onEnd(true, 'Latihan selesai sempurna!');
          return;
        } else {
          // respot 8 in practice
          const eight = ballsRef.current.find(b => b.id === 8)!;
          eight.active = true; eight.x = RAIL + TABLE_W * 0.68; eight.y = RAIL + TABLE_H * 0.5; ensureFree(eight);
          playerPottedRef.current = total.filter(n => n !== 8);
          msgRef.current = 'Bola 8 terlalu cepat! Bola 8 dikembalikan.';
        }
      }
      phaseRef.current = 'aim';
      pushHUD();
      return;
    }

    // assign groups on open table
    let foul = false;
    let foulReason = '';
    if (res.cuePotted) { foul = true; foulReason = 'Bola putih masuk (scratch)'; }
    if (res.firstHit === null) { foul = true; foulReason = foulReason || 'Tidak menyentuh bola'; }

    // group assignment (table stays open on break)
    if (!myGroup && !foul && !wasBreak && potted.length > 0) {
      const first = potted.find(id => id !== 8);
      if (first !== undefined) {
        const g = groupOf(first);
        if (g === 'solid' || g === 'stripe') {
          if (shooter === 'player') { playerGroupRef.current = g; botGroupRef.current = g === 'solid' ? 'stripe' : 'solid'; }
          else { botGroupRef.current = g; playerGroupRef.current = g === 'solid' ? 'stripe' : 'solid'; }
        }
      }
    }
    const myGroupNow = shooter === 'player' ? playerGroupRef.current : botGroupRef.current;

    // check first hit legality
    if (!foul && res.firstHit !== null) {
      const fh = groupOf(res.firstHit);
      if (myGroupNow) {
        const cleared = getRemaining(shooter).length === 0;
        if (cleared) {
          if (fh !== 'eight') { foul = true; foulReason = 'Harusnya bola 8 dulu'; }
        } else {
          if (fh === 'eight' || fh !== myGroupNow) { foul = true; foulReason = 'Salah bola duluan'; }
        }
      } else {
        // open table: hitting 8 first is foul (except break? still foul)
        if (fh === 'eight' && !wasBreak) { foul = true; foulReason = 'Bola 8 di meja terbuka'; }
      }
    }

    // record potted to owners
    for (const id of potted) {
      if (id === 8) continue;
      const g = groupOf(id);
      if (playerGroupRef.current && g === playerGroupRef.current) { if (!playerPottedRef.current.includes(id)) playerPottedRef.current.push(id); }
      else if (botGroupRef.current && g === botGroupRef.current) { if (!botPottedRef.current.includes(id)) botPottedRef.current.push(id); }
      else {
        // open table: credit shooter
        if (shooter === 'player') { if (!playerPottedRef.current.includes(id)) playerPottedRef.current.push(id); }
        else { if (!botPottedRef.current.includes(id)) botPottedRef.current.push(id); }
      }
    }

    // 8-ball on open table (no groups yet): respot, no win/loss
    if (potted.includes(8) && !myGroupNow) {
      const eight = ballsRef.current.find(b => b.id === 8)!;
      eight.active = true; eight.vx = 0; eight.vy = 0;
      eight.x = RAIL + TABLE_W * 0.68; eight.y = RAIL + TABLE_H * 0.5;
      ensureFree(eight);
      res.potted = res.potted.filter(id => id !== 8);
      potted.splice(potted.indexOf(8), 1);
      msgRef.current = 'Bola 8 di meja terbuka — dikembalikan ke meja!';
    }

    // 8-ball decides game
    if (potted.includes(8)) {
      const cleared = getRemaining(shooter).length === 0;
      if (!foul && cleared && myGroupNow) {
        phaseRef.current = 'over';
        msgRef.current = shooter === 'player' ? 'BOLA 8 MASUK! Anda Menang! 🏆' : 'Komputer memasukkan bola 8.';
        pushHUD();
        onEnd(shooter === 'player', shooter === 'player' ? 'Bola 8 masuk dengan bersih!' : 'Komputer memasukkan bola 8.');
        return;
      } else {
        phaseRef.current = 'over';
        msgRef.current = shooter === 'player' ? 'Bola 8 terlalu cepat! Anda Kalah.' : 'Komputer foul di bola 8. Anda Menang! 🏆';
        pushHUD();
        onEnd(shooter !== 'player', foul ? foulReason : 'Bola 8 masuk terlalu cepat');
        return;
      }
    }

    // cue respot / ball in hand
    if (res.cuePotted) {
      const cue = ballsRef.current.find(b => b.id === 0)!;
      cue.active = true; cue.vx = 0; cue.vy = 0;
      cue.x = RAIL + TABLE_W * 0.25; cue.y = RAIL + TABLE_H * 0.5;
    }

    // continue or switch?
    let continueTurn = false;
    if (!foul && potted.length > 0) {
      if (!myGroupNow) continueTurn = true; // open table pot = continue
      else {
        const mine = potted.filter(id => groupOf(id) === myGroupNow).length;
        if (mine > 0) continueTurn = true;
      }
    }

    if (foul) {
      const next = shooter === 'player' ? 'bot' : 'player';
      turnRef.current = next;
      phaseRef.current = 'ballInHand';
      if (next === 'bot') {
        autoPlaceCueForBot();
        phaseRef.current = 'aim';
        aiPlanRef.current = null; aiTimerRef.current = 0;
      } else {
        const cue = ballsRef.current.find(b => b.id === 0)!;
        placingRef.current = { x: cue.x, y: cue.y };
      }
      msgRef.current = `Foul! ${foulReason}. Bola di tangan ${next === 'player' ? 'Anda' : 'komputer'}.`;
    } else if (continueTurn) {
      phaseRef.current = 'aim';
      msgRef.current = shooter === 'player' ? (potted.length > 1 ? `Hebat! ${potted.length} bola masuk. Main lagi!` : `Bagus! Bola masuk. Giliran Anda lagi.`) : 'Komputer masuk. Giliran komputer lagi.';
      if (shooter === 'bot') { aiPlanRef.current = null; aiTimerRef.current = 0; }
    } else {
      const next = shooter === 'player' ? 'bot' : 'player';
      turnRef.current = next;
      phaseRef.current = 'aim';
      msgRef.current = next === 'player' ? 'Giliran Anda' : 'Giliran Komputer';
      if (next === 'bot') { aiPlanRef.current = null; aiTimerRef.current = 0; }
    }
    timerRef.current = timerMaxRef.current;
    pushHUD();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPractice, onEnd, pushHUD]);

  function getRemaining(who: 'player' | 'bot'): number[] {
    const g = who === 'player' ? playerGroupRef.current : botGroupRef.current;
    if (!g) return [];
    const potted = who === 'player' ? playerPottedRef.current : botPottedRef.current;
    const all = g === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15];
    return all.filter(n => !potted.includes(n));
  }

  function ensureFree(ball: Ball) {
    const balls = ballsRef.current;
    let tries = 0;
    while (tries < 60) {
      let ok = true;
      for (const o of balls) {
        if (o === ball || !o.active) continue;
        if (Math.hypot(o.x - ball.x, o.y - ball.y) < BALL_R * 2 + 2) { ok = false; break; }
      }
      const L = RAIL + BALL_R, R = RAIL + TABLE_W - BALL_R, T = RAIL + BALL_R, B = RAIL + TABLE_H - BALL_R;
      if (ball.x < L || ball.x > R || ball.y < T || ball.y > B) ok = false;
      if (ok) return;
      ball.x += 17; if (ball.x > R) { ball.x = L + 20; ball.y += 19; if (ball.y > B) ball.y = T + 20; }
      tries++;
    }
  }

  function autoPlaceCueForBot() {
    const cue = ballsRef.current.find(b => b.id === 0)!;
    cue.x = RAIL + TABLE_W * 0.25; cue.y = RAIL + TABLE_H * 0.5;
    ensureFree(cue);
  }

  // ---------- main loop ----------
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const balls = ballsRef.current;

      if (phaseRef.current === 'moving') {
        // sub-steps for stability (more steps at high speed to prevent tunneling)
        let maxV = 0;
        for (const b of balls) maxV = Math.max(maxV, Math.hypot(b.vx, b.vy));
        const steps = Math.max(3, Math.min(14, Math.ceil((maxV * dt * 60) / (BALL_R * 0.45))));
        for (let s = 0; s < steps; s++) {
          stepPhysics(balls, dt / steps, shotTrackRef.current, shotResRef.current);
        }
        if (!ballsMoving(balls)) {
          // settle spins
          for (const b of balls) { b.vx = 0; b.vy = 0; b.spinX = 0; b.spinY = 0; }
          evaluateShot();
        }
      } else if (phaseRef.current === 'aim' && turnRef.current === 'bot' && !isPractice) {
        // AI sequence
        aiTimerRef.current += dt;
        if (!aiPlanRef.current && aiTimerRef.current > 0.7) {
          const g = botGroupRef.current;
          let targets: number[];
          if (!g) targets = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
          else {
            const rem = getRemaining('bot');
            targets = rem.length ? rem : [8];
          }
          aiPlanRef.current = computeAIShot(balls, targets, botSkill);
          msgRef.current = 'Komputer sedang membidik...';
          pushHUD();
        }
        if (aiPlanRef.current) {
          // animate aim toward plan
          const cur = aimRef.current;
          const tgt = aiPlanRef.current.angle;
          let d = tgt - cur;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          aimRef.current = cur + d * Math.min(1, dt * 3);
          if (aiTimerRef.current > 1.8 + (1 - botSkill) * 0.8) {
            const p = aiPlanRef.current;
            aiPlanRef.current = null; aiTimerRef.current = 0;
            doShoot(p.angle, Math.round(p.power * 100), p.spinX, p.spinY);
          }
        }
      } else if ((phaseRef.current === 'aim' || phaseRef.current === 'ballInHand') && !isPractice) {
        // shot clock
        timerRef.current -= dt;
        if (timerRef.current <= 0) {
          // timeout: auto switch
          if (turnRef.current === 'player') {
            msgRef.current = 'Waktu habis! Giliran komputer.';
            turnRef.current = 'bot';
            phaseRef.current = 'aim';
            aiPlanRef.current = null; aiTimerRef.current = 0;
          } else {
            // bot timeout shouldn't happen, force shoot
            const cue = balls.find(b => b.id === 0);
            if (cue && phaseRef.current === 'aim') {
              doShoot(Math.random() * Math.PI * 2, 50, 0, 0);
            }
          }
          timerRef.current = timerMaxRef.current;
          pushHUD();
        } else {
          // update timer HUD ~4x/sec
          if (Math.floor(now / 250) !== Math.floor((now - dt * 1000) / 250)) pushHUD();
        }
      }

      if (cueAnimRef.current > 0) cueAnimRef.current = Math.max(0, cueAnimRef.current - dt * 5);

      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botSkill, isPractice, evaluateShot, pushHUD, doShoot, table]);

  useEffect(() => { pushHUD(); }, [pushHUD]);

  // ---------- drawing ----------
  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = CANVAS_W, H = CANVAS_H;
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr; canvas.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    drawTable(ctx);
    drawBalls(ctx);
    // overlay stick: kanvas lebih besar dari meja agar stick terlihat penuh keluar meja
    const sc = stickCanvasRef.current;
    let sctx: CanvasRenderingContext2D | null = null;
    if (sc) {
      const SW = CANVAS_W + STICK_PAD * 2, SH = CANVAS_H + STICK_PAD * 2;
      if (sc.width !== SW * dpr || sc.height !== SH * dpr) { sc.width = SW * dpr; sc.height = SH * dpr; }
      sctx = sc.getContext('2d');
      if (sctx) { sctx.setTransform(dpr, 0, 0, dpr, STICK_PAD * dpr, STICK_PAD * dpr); sctx.clearRect(-STICK_PAD, -STICK_PAD, SW, SH); }
    }
    if (phaseRef.current === 'aim' || cueAnimRef.current > 0) drawAimAndCue(ctx, sctx);
    if (phaseRef.current === 'ballInHand' && turnRef.current === 'player') drawPlacing(ctx);
  }

  function drawTable(ctx: CanvasRenderingContext2D) {
    // outer shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
    roundRect(ctx, 4, 4, CANVAS_W - 8, CANVAS_H - 8, 42);
    const wood = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    wood.addColorStop(0, '#7a2413'); wood.addColorStop(0.12, '#4a130a'); wood.addColorStop(0.25, '#a03a22');
    wood.addColorStop(0.45, '#6e2012'); wood.addColorStop(0.6, '#8f2f1c'); wood.addColorStop(0.8, '#4a130a'); wood.addColorStop(1, '#7a2716');
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.restore();

    // wood highlight inner
    roundRect(ctx, 10, 10, CANVAS_W - 20, CANVAS_H - 20, 36);
    ctx.strokeStyle = 'rgba(255,200,150,.25)'; ctx.lineWidth = 2; ctx.stroke();

    // cushion base (felt dark border)
    roundRect(ctx, RAIL - 26, RAIL - 26, TABLE_W + 52, TABLE_H + 52, 22);
    const cush = ctx.createLinearGradient(0, RAIL - 26, 0, RAIL + TABLE_H + 26);
    cush.addColorStop(0, shade(table.felt, -18)); cush.addColorStop(0.5, shade(table.felt, 8)); cush.addColorStop(1, shade(table.felt, -22));
    ctx.fillStyle = cush;
    ctx.fill();

    // cloth
    const cloth = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 80, CANVAS_W / 2, CANVAS_H / 2, 720);
    cloth.addColorStop(0, table.feltLight);
    cloth.addColorStop(0.35, table.felt);
    cloth.addColorStop(1, table.feltDark);
    ctx.fillStyle = cloth;
    ctx.fillRect(RAIL, RAIL, TABLE_W, TABLE_H);

    // cloth sheen
    const sheen = ctx.createLinearGradient(RAIL, RAIL, RAIL + TABLE_W, RAIL + TABLE_H);
    sheen.addColorStop(0, 'rgba(255,255,255,.10)');
    sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(0,0,0,.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(RAIL, RAIL, TABLE_W, TABLE_H);

    // head string line
    ctx.strokeStyle = 'rgba(255,255,255,.18)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(RAIL + TABLE_W * 0.25, RAIL + 6); ctx.lineTo(RAIL + TABLE_W * 0.25, RAIL + TABLE_H - 6); ctx.stroke();

    // center logo text ISTANA VIRTUAL
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.font = `900 64px Cinzel, serif`;
    ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 6;
    ctx.fillText('ISTANA', CANVAS_W / 2, CANVAS_H / 2 - 6);
    ctx.font = `700 30px Cinzel, serif`;
    ctx.fillText('V I R T U A L', CANVAS_W / 2, CANVAS_H / 2 + 32);
    // crown above
    ctx.font = '44px serif';
    ctx.fillText('♛', CANVAS_W / 2, CANVAS_H / 2 - 62);
    ctx.restore();

    // lekukan bantalan: karet tertekan sesaat bola menekan, lalu
    // memantul balik seperti pegas dan reda — dalam lekukan dan
    // bayangannya mengikuti keras benturan
    for (const d of getCushionDents()) {
      const age = (performance.now() - d.start) / 1000;
      const env = d.amt * Math.exp(-age * 14) * Math.cos(age * 26);
      if (Math.abs(env) < 0.02) continue;
      const depth = 3 + Math.abs(env) * 10;
      const len = 30 + Math.abs(env) * 18;
      const horiz = d.side === 'T' || d.side === 'B';
      const cx = d.side === 'L' ? RAIL : d.side === 'R' ? RAIL + TABLE_W : d.pos;
      const cy = d.side === 'T' ? RAIL : d.side === 'B' ? RAIL + TABLE_H : d.pos;
      // arah masuk ke bantalan (menjauhi kain)
      const ix = d.side === 'L' ? -1 : d.side === 'R' ? 1 : 0;
      const iy = d.side === 'T' ? -1 : d.side === 'B' ? 1 : 0;
      ctx.save();
      // permukaan bantalan yang mundur tertekan
      ctx.beginPath();
      ctx.ellipse(cx + ix * depth * 0.45, cy + iy * depth * 0.45,
        horiz ? len : depth, horiz ? depth : len, 0, 0, Math.PI * 2);
      ctx.fillStyle = shade(table.feltDark, -14);
      ctx.globalAlpha = Math.min(0.9, Math.abs(env) * 1.15);
      ctx.fill();
      // bayangan dalam lekukan, paling gelap di titik tekan
      ctx.beginPath();
      ctx.ellipse(cx + ix * depth * 0.7, cy + iy * depth * 0.7,
        horiz ? len * 0.62 : depth * 0.62, horiz ? depth * 0.62 : len * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      ctx.globalAlpha = Math.min(0.75, Math.abs(env));
      ctx.fill();
      // bibir lekukan kena cahaya di sisi kain
      ctx.beginPath();
      ctx.ellipse(cx - ix * 1.5, cy - iy * 1.5,
        horiz ? len * 0.92 : depth * 0.8, horiz ? depth * 0.8 : len * 0.92, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.min(0.6, Math.abs(env) * 0.8);
      ctx.stroke();
      ctx.restore();
    }

    // pockets with gold rim
    for (const p of getPockets()) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
      const gold = ctx.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, p.r + 5);
      gold.addColorStop(0, '#ffe27a'); gold.addColorStop(0.5, '#b8860b'); gold.addColorStop(1, '#3a2a00');
      ctx.fillStyle = gold; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      const dark = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r);
      dark.addColorStop(0, '#000'); dark.addColorStop(0.8, '#050505'); dark.addColorStop(1, '#1a1a1a');
      ctx.fillStyle = dark; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,.9)'; ctx.fill();
    }

    // diamond sights
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 6;
    const diamonds: [number, number][] = [];
    for (let i = 1; i < 8; i++) {
      if (i === 4) continue;
      diamonds.push([RAIL + (TABLE_W / 8) * i, 22]);
      diamonds.push([RAIL + (TABLE_W / 8) * i, CANVAS_H - 22]);
    }
    for (let i = 1; i < 4; i++) {
      if (i === 2) continue;
      diamonds.push([22, RAIL + (TABLE_H / 4) * i]);
      diamonds.push([CANVAS_W - 22, RAIL + (TABLE_H / 4) * i]);
    }
    for (const [x, y] of diamonds) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  function drawBalls(ctx: CanvasRenderingContext2D) {
    const balls = [...ballsRef.current].sort((a, b) => a.id - b.id);
    for (const b of balls) {
      if (!b.active || b.sink !== undefined) continue;
      if (b.id === 0 && phaseRef.current === 'ballInHand' && turnRef.current === 'player' && placingRef.current) continue;
      drawBall(ctx, b.x, b.y, b.id, b);
    }
    // bola masuk lubang: bergulir ke bibir, lalu jatuh ke kantong —
    // perspektif mengecil dengan percepatan gravitasi, menggelap,
    // bayangan menyatu ke mulut lubang, rim menelan dari bawah
    for (const b of balls) {
      if (!b.active || b.sink === undefined) continue;
      const p = b.sink;
      const px = b.sinkToX ?? b.x, py = b.sinkToY ?? b.y;
      const pocket = getPockets().find(q => q.x === px && q.y === py);
      const pr = pocket?.r ?? 27;
      // fase jatuh mulai saat pusat bola melewati bibir (p=0.45);
      // kedalaman berakselerasi seperti gravitasi, bukan linear datar
      const fall = Math.max(0, (p - 0.45) / 0.55);
      const depth = fall * fall * (3 - 2 * fall); // smoothstep kedalaman
      const scale = 1 - 0.82 * Math.pow(depth, 1.15);
      const dropY = depth * pr * 0.34; // tenggelam ke bawah mulut lubang
      const darken = depth * 0.88;
      // bayangan: saat di bibir memanjang mengikuti bola, saat jatuh
      // menyatu dan menggelap di dasar mulut lubang
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(
        b.x + (px - b.x) * depth * 0.6,
        b.y + 3 + dropY * 0.7,
        BALL_R * scale * (1.05 + depth * 0.55),
        BALL_R * scale * (0.78 + depth * 0.30),
        0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,0,0,${0.38 + depth * 0.52})`;
      ctx.fill();
      ctx.restore();
      // bola: sedikit memampat vertikal saat jatuh (perspektif dari atas),
      // gloss ikut memudar lewat lapisan gelap di atasnya
      ctx.save();
      ctx.translate(b.x, b.y + dropY);
      ctx.scale(scale, scale * (1 - depth * 0.10));
      ctx.translate(-b.x, -b.y);
      drawBall(ctx, b.x, b.y, b.id, b);
      if (darken > 0.01) {
        const dg = ctx.createRadialGradient(b.x - 3, b.y - 4, 1, b.x, b.y, BALL_R + 1);
        dg.addColorStop(0, `rgba(0,0,0,${darken * 0.45})`);
        dg.addColorStop(0.65, `rgba(0,0,0,${darken * 0.85})`);
        dg.addColorStop(1, `rgba(0,0,0,${Math.min(1, darken + 0.08)})`);
        ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
        ctx.fillStyle = dg; ctx.fill();
      }
      ctx.restore();
      // dinding dalam kantong di depan bola: gelap dari tepi bawah
      // naik menelan bola, tepi atas tetap terang kena cahaya
      ctx.save();
      ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.clip();
      const wall = ctx.createLinearGradient(px, py - pr, px, py + pr);
      wall.addColorStop(0, 'rgba(0,0,0,0)');
      wall.addColorStop(0.45, `rgba(0,0,0,${depth * 0.28})`);
      wall.addColorStop(0.78, `rgba(0,0,0,${depth * 0.82})`);
      wall.addColorStop(1, `rgba(0,0,0,${Math.min(1, depth + 0.15)})`);
      ctx.fillStyle = wall;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      // kilau bibir atas kantong
      ctx.beginPath();
      ctx.arc(px, py, pr - 1.5, Math.PI * 1.12, Math.PI * 1.88);
      ctx.strokeStyle = `rgba(255,226,150,${0.25 + depth * 0.35})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      // rim emas bawah digambar di depan bola yang tenggelam
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, pr + 2, Math.PI * 0.06, Math.PI * 0.94);
      ctx.strokeStyle = 'rgba(212,175,55,.9)';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px, py, pr + 3.6, Math.PI * 0.18, Math.PI * 0.82);
      ctx.strokeStyle = 'rgba(90,60,0,.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlacing(ctx: CanvasRenderingContext2D) {
    const p = placingRef.current;
    if (!p) return;
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, BALL_R + 6, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    drawBall(ctx, p.x, p.y, 0);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.font = 'bold 15px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Geser bola putih, lepas untuk menaruh', p.x, p.y - 30);
  }

  function drawAimAndCue(ctx: CanvasRenderingContext2D, sctx: CanvasRenderingContext2D | null) {
    const balls = ballsRef.current;
    const cue = balls.find(b => b.id === 0);
    if (!cue || !cue.active) return;
    if (turnRef.current === 'bot' && !aiPlanRef.current && phaseRef.current === 'aim') {
      // still show nothing until AI plans? show rotating hint
    }
    const striking = phaseRef.current !== 'aim';
    const ang = striking ? shotAngleRef.current : aimRef.current;
    const res = raycastAim(balls, cue.x, cue.y, ang, aimLen);

    // aim line
    if (!striking) { ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.95)';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(255,255,255,.6)'; ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(res.hitX, res.hitY); ctx.stroke();
    ctx.restore();

    // ghost circle
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(res.hitX, res.hitY, BALL_R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    if (res.hitBall) {
      // object ball projected direction
      const b = res.hitBall;
      const dx = b.x - res.hitX, dy = b.y - res.hitY;
      const d = Math.hypot(dx, dy) || 1;
      const len = Math.min(90, 40 + powerRef.current * 0.5);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,100,.95)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x + (dx / d) * len, b.y + (dy / d) * len); ctx.stroke();
      ctx.restore();
      // cue deflection hint
      const perp = Math.atan2(dy, dx) + Math.PI / 2;
      const dot = Math.cos(ang) * (dx / d) + Math.sin(ang) * (dy / d);
      const deflect = dot > 0.85 ? 0 : 34;
      if (deflect) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,.5)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(res.hitX, res.hitY);
        ctx.lineTo(res.hitX + Math.cos(perp) * deflect * Math.sign(Math.sin(ang - Math.atan2(dy, dx)) || 1), res.hitY + Math.sin(perp) * deflect * Math.sign(Math.sin(ang - Math.atan2(dy, dx)) || 1));
        ctx.stroke();
        ctx.restore();
      }
    }

    } // end aim guides

    // cue stick: ramping meruncing, gagang cokelat gelap, shaft bermotif cue terpilih
    const pullBase = 34 + (powerRef.current / 100) * 96;
    // tarik-pukul: saat bidik stick berayun tarik, saat pukul melesat ke bola putih
    const pull = striking ? Math.max(0, pullBase * cueAnimRef.current) : pullBase + Math.sin(performance.now() / 380) * 7;
    const dirX = Math.cos(ang), dirY = Math.sin(ang);
    const perpX = -dirY, perpY = dirX;
    const tipDist = BALL_R + 4 + pull;
    const stickLen = 560;
    const tipX = cue.x - dirX * tipDist;
    const tipY = cue.y - dirY * tipDist;
    // stick mengikuti giliran: pemain pakai cue terpilih, lawan pakai cue acaknya sendiri
    const activeShaft = turnRef.current === 'bot' ? botCueShaftRef.current : cueShaftRef.current;
    const colors = activeShaft && activeShaft.length ? activeShaft : ['#e8c88a', '#c8955a'];
    // segmen dari tip (0) ke gagang (1): tip, ferrule, shaft motif (terbalik), ring, gagang
    const shaftSegs = [...colors].reverse().map((c, i, arr) => ({
      from: 0.035 + (i / arr.length) * 0.745,
      to: 0.035 + ((i + 1) / arr.length) * 0.745,
      color: c,
    }));
    const segs = [
      { from: 0, to: 0.012, color: '#1e3a8a' },
      { from: 0.012, to: 0.035, color: '#f4f4f5' },
      ...shaftSegs,
      { from: 0.78, to: 0.795, color: '#e8e8e8' },
      { from: 0.795, to: 1, color: '#2e1a06' },
    ];
    const halfW = (t: number) => 2 + t * 6; // meruncing ke tip
    const pt = (t: number, side: number) => ({
      x: tipX - dirX * stickLen * t + perpX * halfW(t) * side,
      y: tipY - dirY * stickLen * t + perpY * halfW(t) * side,
    });
    const g = sctx || ctx;
    g.save();
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 7; g.shadowOffsetY = 3;
    for (const seg of segs) {
      const a = pt(seg.from, 1), b = pt(seg.to, 1), c = pt(seg.to, -1), d = pt(seg.from, -1);
      g.fillStyle = seg.color;
      g.beginPath();
      g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y);
      g.closePath(); g.fill();
    }
    g.shadowBlur = 0; g.shadowOffsetY = 0;
    // kilau sepanjang stick
    const g0 = pt(0.02, 0.45), g1 = pt(0.98, 0.45);
    g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(g0.x, g0.y); g.lineTo(g1.x, g1.y); g.stroke();
    g.restore();
  }

  // ---------- pointer handling ----------
  function toLogical(e: React.PointerEvent): { x: number; y: number } {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * CANVAS_W,
      y: ((e.clientY - r.top) / r.height) * CANVAS_H,
    };
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    handlePointer(e);
  }
  function onPointerMove(e: React.PointerEvent) {
    if (e.pointerType === 'mouse' || e.buttons > 0 || e.pressure > 0) handlePointer(e);
  }

  function handlePointer(e: React.PointerEvent) {
    if (phaseRef.current === 'over') return;
    if (turnRef.current !== 'player') return;
    const p = toLogical(e);
    const balls = ballsRef.current;
    const cue = balls.find(b => b.id === 0);
    if (!cue) return;

    if (phaseRef.current === 'ballInHand') {
      const L = RAIL + BALL_R, R = RAIL + TABLE_W - BALL_R, T = RAIL + BALL_R, B = RAIL + TABLE_H - BALL_R;
      placingRef.current = { x: Math.max(L, Math.min(R, p.x)), y: Math.max(T, Math.min(B, p.y)) };
      return;
    }
    if (phaseRef.current !== 'aim') return;
    aimRef.current = Math.atan2(p.y - cue.y, p.x - cue.x);
  }

  function onPointerUp(_e: React.PointerEvent) {
    if (phaseRef.current === 'ballInHand' && turnRef.current === 'player' && placingRef.current) {
      const cue = ballsRef.current.find(b => b.id === 0)!;
      const p = placingRef.current;
      // validate overlap
      let ok = true;
      for (const o of ballsRef.current) {
        if (o.id === 0 || !o.active) continue;
        if (Math.hypot(o.x - p.x, o.y - p.y) < BALL_R * 2 + 1) { ok = false; break; }
      }
      if (ok) {
        cue.x = p.x; cue.y = p.y; cue.vx = 0; cue.vy = 0;
        placingRef.current = null;
        phaseRef.current = 'aim';
        msgRef.current = 'Bola ditempatkan. Bidik & pukul!';
        pushHUD();
      }
    }
  }

  return (
    <div ref={wrapRef} className="relative w-full select-none" style={{ aspectRatio: `${CANVAS_W}/${CANVAS_H}` }}>
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded-xl cursor-crosshair"
        style={{ touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={e => e.preventDefault()}
      />
      <canvas
        ref={stickCanvasRef}
        className="absolute pointer-events-none"
        style={{
          left: `${(-STICK_PAD / CANVAS_W) * 100}%`,
          top: `${(-STICK_PAD / CANVAS_H) * 100}%`,
          width: `${((CANVAS_W + STICK_PAD * 2) / CANVAS_W) * 100}%`,
          height: `${((CANVAS_H + STICK_PAD * 2) / CANVAS_H) * 100}%`,
          zIndex: 5,
        }}
      />
    </div>
  );
});

export default PoolTable;

// ---------- helpers ----------
type Vec3 = { x: number; y: number; z: number };
function rotateByQuat(v: Vec3, qx: number, qy: number, qz: number, qw: number): Vec3 {
  // v' = q * v * q^-1
  const ix = qw * v.x + qy * v.z - qz * v.y;
  const iy = qw * v.y + qz * v.x - qx * v.z;
  const iz = qw * v.z + qx * v.y - qy * v.x;
  const iw = -qx * v.x - qy * v.y - qz * v.z;
  return {
    x: ix * qw + iw * -qx + iy * -qz - iz * -qy,
    y: iy * qw + iw * -qy + iz * -qx - ix * -qz,
    z: iz * qw + iw * -qz + ix * -qy - iy * -qx,
  };
}

export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, id: number, ball?: Ball) {
  const c = BALL_COLORS[id];
  const qx = ball?.qx ?? 0, qy = ball?.qy ?? 0, qz = ball?.qz ?? 0, qw = ball?.qw ?? 1;
  // memampat halus searah benturan lalu memantul balik sedikit
  // (pegas teredam ~0,18 detik); bayangan dan kilau ikut bergerak
  let squashS = 0;
  let squashAng = 0;
  if (ball?.squash && ball.squashStart !== undefined) {
    const age = (performance.now() - ball.squashStart) / 1000;
    if (age < 0.25) {
      squashS = ball.squash * 0.11 * Math.exp(-age * 20) * Math.cos(age * 48);
      squashAng = Math.atan2(ball.squashNy ?? 0, ball.squashNx ?? 1);
    }
  }
  // shadow mengikuti memampatnya bola, tapi lebih lembut
  ctx.save();
  if (squashS !== 0) {
    ctx.translate(x, y); ctx.rotate(squashAng);
    ctx.scale(1 - squashS * 0.55, 1 + squashS * 0.35);
    ctx.rotate(-squashAng); ctx.translate(-x, -y);
  }
  ctx.beginPath(); ctx.arc(x + 2.5, y + 3.5, BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fill();
  ctx.restore();
  // badan bola: memampat searah sumbu benturan, mengembang menyamping
  ctx.save();
  if (squashS !== 0) {
    ctx.translate(x, y); ctx.rotate(squashAng);
    ctx.scale(1 - squashS, 1 + squashS * 0.6);
    ctx.rotate(-squashAng); ctx.translate(-x, -y);
  }
  // base
  const g = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, BALL_R + 1);
  if (c.stripe) {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1f5f9'); g.addColorStop(1, '#94a3b8');
  } else if (id === 0) {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1f5f9'); g.addColorStop(1, '#94a3b8');
  } else {
    g.addColorStop(0, c.light); g.addColorStop(0.35, c.base); g.addColorStop(0.8, c.dark); g.addColorStop(1, '#000');
  }
  ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = g; ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2); ctx.clip();

  // stripe band mengikuti orientasi bola: garis tengah pita adalah
  // lingkaran besar tegak lurus sumbu kutub bola yang ikut berputar
  if (c.stripe) {
    const pole = rotateByQuat({ x: 0, y: 1, z: 0 }, qx, qy, qz, qw);
    // basis tegak lurus kutub
    const helper = Math.abs(pole.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    let e1 = {
      x: pole.y * helper.z - pole.z * helper.y,
      y: pole.z * helper.x - pole.x * helper.z,
      z: pole.x * helper.y - pole.y * helper.x,
    };
    const n1 = Math.hypot(e1.x, e1.y, e1.z) || 1;
    e1 = { x: e1.x / n1, y: e1.y / n1, z: e1.z / n1 };
    const e2 = {
      x: pole.y * e1.z - pole.z * e1.y,
      y: pole.z * e1.x - pole.x * e1.z,
      z: pole.x * e1.y - pole.y * e1.x,
    };
    ctx.strokeStyle = c.base;
    ctx.lineWidth = BALL_R * 1.08;
    ctx.lineCap = 'round';
    let drawing = false;
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const px = Math.cos(t) * e1.x + Math.sin(t) * e2.x;
      const py = Math.cos(t) * e1.y + Math.sin(t) * e2.y;
      const pz = Math.cos(t) * e1.z + Math.sin(t) * e2.z;
      if (pz > -0.12) {
        const sx = x + px * BALL_R * 0.92;
        const sy = y + py * BALL_R * 0.92;
        if (!drawing) { ctx.moveTo(sx, sy); drawing = true; }
        else ctx.lineTo(sx, sy);
      } else {
        drawing = false;
      }
    }
    ctx.stroke();
    // bayangan lembut di atas pita agar tetap terlihat bulat
    const sg = ctx.createRadialGradient(x - 4, y - 5, 1, x, y, BALL_R + 1);
    sg.addColorStop(0, 'rgba(255,255,255,.28)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0)');
    sg.addColorStop(1, 'rgba(0,0,0,.38)');
    ctx.fillStyle = sg;
    ctx.fillRect(x - BALL_R, y - BALL_R, BALL_R * 2, BALL_R * 2);
  }

  // lingkaran nomor di dua sisi bola, bergerak mengikuti gelinding,
  // menyusut saat mendekati tepi dan hilang saat berputar ke belakang
  if (id !== 0) {
    for (const dir of [1, -1]) {
      const spot = rotateByQuat({ x: 0, y: 0, z: dir }, qx, qy, qz, qw);
      if (spot.z <= 0.08) continue;
      const sx = x + spot.x * BALL_R * 0.80;
      const sy = y + spot.y * BALL_R * 0.80;
      const rx = BALL_R * 0.52 * Math.max(0.18, spot.z);
      const ry = BALL_R * 0.52 * Math.max(0.35, Math.sqrt(Math.max(0, 1 - spot.y * spot.y * 0.55)));
      const ang = Math.atan2(spot.y, spot.x);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(spot.x === 0 && spot.y === 0 ? 0 : ang + Math.PI / 2);
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff'; ctx.fill();
      if (spot.z > 0.38) {
        ctx.fillStyle = '#111';
        ctx.font = `900 ${(id > 9 ? 10 : 12) * Math.min(1, spot.z + 0.25)}px Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.save();
        ctx.scale(Math.max(0.35, spot.z), 1);
        ctx.fillText(c.label, 0, 0.5);
        ctx.restore();
      }
      ctx.restore();
    }
  } else {
    // titik merah bola putih di beberapa sisi, ikut berputar
    const dots: Vec3[] = [
      { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
      { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
    ];
    for (const d of dots) {
      const spot = rotateByQuat(d, qx, qy, qz, qw);
      if (spot.z <= 0.15) continue;
      ctx.beginPath();
      ctx.arc(x + spot.x * BALL_R * 0.82, y + spot.y * BALL_R * 0.82, 2 * Math.max(0.4, spot.z), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,38,38,.8)'; ctx.fill();
    }
  }
  ctx.restore();

  // gloss dari arah cahaya; ikut bergeser halus saat bola memampat
  ctx.beginPath();
  ctx.ellipse(x - 4.5, y - 6, 5.5, 3.4, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}
