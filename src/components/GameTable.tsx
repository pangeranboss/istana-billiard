"use client";

import {
  Camera,
  Coins,
  Crown,
  Menu,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Crosshair,
  Hand,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PoolScene from "./PoolScene";
import { findAiShot, type AiShot } from "@/game/ai";
import type { BilliardAudio } from "@/game/audio";
import {
  CUES,
  ballGroup,
  calculateReward,
  createRack,
  getChallenge,
  type ChallengeDefinition,
  type CueDefinition,
  type Difficulty,
  type GameMode,
  type Group,
  type TableDefinition,
} from "@/game/data";
import { PoolPhysics, type ShotReport } from "@/game/physics";

export interface GameResultPayload {
  mode: GameMode;
  won: boolean;
  challengeLevel: number;
  difficulty: Difficulty;
  scoreEarned: number;
  stars: number;
  title: string;
  detail: string;
}

type Phase = "aiming" | "rolling" | "placing" | "ai-thinking" | "over";
type Turn = "player" | "ai";

interface GameState {
  phase: Phase;
  turn: Turn;
  status: "playing" | "won" | "lost";
  message: string;
  shots: number;
  playerScore: number;
  aiScore: number;
  groups: { player: Group | null; ai: Group | null };
  shotsLeft: number;
  nextTarget: number;
  fouls: number;
  ballInHand: boolean;
  stars: number;
  lastPotted: number[];
}

function initialGame(mode: GameMode, challenge: ChallengeDefinition): GameState {
  return {
    phase: "aiming",
    turn: "player",
    status: "playing",
    message: mode === "practice"
      ? "Latihan bebas — bidik, atur spin, lalu pukul."
      : mode === "ai"
        ? "Anda membuka permainan. Kelompok bola ditentukan setelah bola pertama masuk."
        : challenge.description,
    shots: 0,
    playerScore: 0,
    aiScore: 0,
    groups: { player: null, ai: null },
    shotsLeft: challenge.shotLimit,
    nextTarget: 1,
    fouls: 0,
    ballInHand: false,
    stars: 0,
    lastPotted: [],
  };
}

function SpinControl({ value, onChange, disabled, spinStat, compact = false }: {
  value: { x: number; y: number };
  onChange: (value: { x: number; y: number }) => void;
  disabled: boolean;
  spinStat: number;
  compact?: boolean;
}) {
  const pad = useRef<HTMLDivElement>(null);
  const update = (clientX: number, clientY: number) => {
    if (disabled || !pad.current) return;
    const rect = pad.current.getBoundingClientRect();
    let x = ((clientX - rect.left) / rect.width - 0.5) * 2;
    let y = ((clientY - rect.top) / rect.height - 0.5) * 2;
    const length = Math.hypot(x, y);
    if (length > 0.82) {
      x = x / length * 0.82;
      y = y / length * 0.82;
    }
    onChange({ x: x / 0.82, y: -y / 0.82 });
  };
  return (
    <div className={`spin-control ${compact ? "compact" : ""} ${disabled ? "is-disabled" : ""}`}>
      {!compact && <div className="control-label"><span>SPIN BOLA PUTIH</span><b>{spinStat}</b></div>}
      <div
        ref={pad}
        className="spin-pad"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          update(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event.clientX, event.clientY);
        }}
        onDoubleClick={() => onChange({ x: 0, y: 0 })}
        role="slider"
        aria-label="Titik sentuh spin bola putih"
        aria-valuetext={`Samping ${value.x.toFixed(1)}, vertikal ${value.y.toFixed(1)}`}
      >
        <span className="spin-axis spin-axis-x" />
        <span className="spin-axis spin-axis-y" />
        <span className="spin-word spin-top">FOLLOW</span>
        <span className="spin-word spin-bottom">DRAW</span>
        <span
          className="spin-dot"
          style={{ left: `${50 + value.x * 41}%`, top: `${50 - value.y * 41}%` }}
        />
      </div>
      {compact ? <span className="spin-caption">SPIN<small>Putaran</small></span> : <button className="spin-reset" onClick={() => onChange({ x: 0, y: 0 })} disabled={disabled}>Titik tengah</button>}
    </div>
  );
}

interface GameTableProps {
  mode: GameMode;
  challengeLevel: number;
  difficulty: Difficulty;
  cue: CueDefinition;
  table: TableDefinition;
  audio: BilliardAudio;
  paused: boolean;
  previousStars: number;
  onResult: (result: GameResultPayload) => void;
  onRestart: () => void;
  onNextChallenge: () => void;
  onExit: () => void;
  onOpenHelp: () => void;
  playerName: string;
  playerLevel: number;
  coins: number;
  onOpenCues: () => void;
}

export default function GameTable({
  mode,
  challengeLevel,
  difficulty,
  cue,
  table,
  audio,
  paused,
  previousStars,
  onResult,
  onRestart,
  onNextChallenge,
  onExit,
  onOpenHelp,
  playerName,
  playerLevel,
  coins,
  onOpenCues,
}: GameTableProps) {
  const challenge = useMemo(() => getChallenge(challengeLevel), [challengeLevel]);
  const engine = useMemo(() => {
    const physics = new PoolPhysics();
    const setup = mode === "challenge" ? challenge : createRack();
    physics.setup(setup.balls, setup.cue, table.speed);
    return physics;
    // Engine sengaja dibuat sekali per sesi; restart dilakukan oleh parent dengan key baru.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [game, setGame] = useState<GameState>(() => initialGame(mode, challenge));
  const gameRef = useRef(game);
  const [angle, setAngle] = useState(0);
  const [power, setPower] = useState(0.58);
  const [spin, setSpin] = useState({ x: 0, y: 0 });
  const [cameraView, setCameraView] = useState<"room" | "top">("room");
  const [tableMenu, setTableMenu] = useState(false);
  const [hudTick, setHudTick] = useState(0);
  const resultRecorded = useRef(false);
  const shotContext = useRef<{ shooter: Turn; legal: number[]; onEight: boolean }>({ shooter: "player", legal: [], onEight: false });
  const angleRef = useRef(angle);
  const powerRef = useRef(power);
  const spinRef = useRef(spin);
  angleRef.current = angle;
  powerRef.current = power;
  spinRef.current = spin;

  const updateGame = useCallback((updater: (previous: GameState) => GameState) => {
    setGame((previous) => {
      const next = updater(previous);
      gameRef.current = next;
      return next;
    });
  }, []);

  const legalNumbers = useCallback((turn: Turn, state = gameRef.current) => {
    if (mode !== "ai") return engine.balls.filter((ball) => !ball.pocketed && ball.number !== 0).map((ball) => ball.number);
    const group = state.groups[turn];
    if (!group) return engine.remainingNumbers();
    const remaining = engine.remainingNumbers(group);
    return remaining.length === 0 ? [8] : remaining;
  }, [engine, mode]);

  const finish = useCallback((won: boolean, finalScore: number, stars: number, detail: string) => {
    if (resultRecorded.current) return;
    resultRecorded.current = true;
    updateGame((previous) => ({
      ...previous,
      phase: "over",
      status: won ? "won" : "lost",
      playerScore: finalScore,
      stars,
      message: won ? "Kemenangan milik Anda!" : "Belum berhasil — coba susun bidikan lain.",
    }));
    audio.fanfare(won);
    onResult({
      mode,
      won,
      challengeLevel,
      difficulty,
      scoreEarned: finalScore,
      stars,
      title: mode === "ai" ? `Lawan Komputer ${difficulty}` : `Level ${challengeLevel} · ${challenge.name}`,
      detail,
    });
  }, [audio, challenge, challengeLevel, difficulty, mode, onResult, updateGame]);

  const handleShotEnd = useCallback((report: ShotReport) => {
    const state = gameRef.current;
    if (state.status !== "playing") return;
    const objectPots = report.pocketed.filter((number) => number !== 0);
    const bankBonus = objectPots.reduce((sum, number) => sum + Math.min(2, report.railHits[number] ?? 0) * 25, 0);
    setHudTick((tick) => tick + 1);

    if (mode === "practice") {
      const points = objectPots.length * 100 + bankBonus;
      if (report.cueScratch) engine.respawnCue();
      const allClear = engine.balls.filter((ball) => ball.number !== 0).every((ball) => ball.pocketed);
      if (allClear) {
        const rack = createRack();
        engine.setup(rack.balls, rack.cue, table.speed);
        setHudTick((tick) => tick + 1);
      }
      updateGame((previous) => ({
        ...previous,
        phase: "aiming",
        playerScore: previous.playerScore + points + (allClear ? 500 : 0),
        lastPotted: report.pocketed,
        message: allClear
          ? "Satu rack bersih! Bonus 500 poin — bola disusun kembali."
          : report.cueScratch
            ? `Bola putih masuk. ${points} poin · bola putih dikembalikan.`
            : objectPots.length
              ? `${objectPots.length} bola masuk · +${points} poin. Lanjutkan bebas!`
              : "Belum ada bola masuk. Ubah sudut atau kekuatan pukulan.",
      }));
      return;
    }

    if (mode === "challenge") {
      const targetNumbers = challenge.balls.filter((ball) => ball.role === "target").map((ball) => ball.number);
      const targetPots = report.pocketed.filter((number) => targetNumbers.includes(number));
      const shotsLeft = state.shotsLeft;
      const newFouls = state.fouls + (report.cueScratch ? 1 : 0);
      let score = state.playerScore + targetPots.length * 100 + bankBonus;
      let nextTarget = state.nextTarget;
      let failure = "";

      if (challenge.objective === "bank") {
        const directPot = targetPots.find((number) => (report.railHits[number] ?? 0) === 0);
        if (directPot) failure = `Bola ${directPot} masuk tanpa memantul. Tantangan bank belum sah.`;
      }
      if (challenge.objective === "sequence") {
        const validOrder = targetPots.every((number, index) => number === state.nextTarget + index);
        if (!validOrder) failure = "Urutan target terputus. Ikuti nomor dari yang terkecil.";
        else nextTarget += targetPots.length;
        if (!failure && report.firstHit !== null && report.firstHit !== state.nextTarget && targetPots.length > 0) {
          failure = `Sentuhan pertama harus bola ${state.nextTarget}.`;
        }
      }

      if (failure) {
        finish(false, score, 0, failure);
        return;
      }

      const won = challenge.objective === "sequence"
        ? nextTarget > challenge.targetCount
        : targetNumbers.every((number) => engine.getBall(number)?.pocketed);
      if (won) {
        const stars = Math.min(3, 1 + (shotsLeft > 0 ? 1 : 0) + (shotsLeft >= Math.ceil(challenge.shotLimit * 0.35) && newFouls === 0 ? 1 : 0));
        score += shotsLeft * 75 + stars * 100;
        finish(true, score, stars, `${challenge.name} selesai dalam ${state.shots} pukulan · ${shotsLeft} jatah tersisa.`);
        return;
      }
      if (shotsLeft <= 0) {
        finish(false, score, 0, `Jatah ${challenge.shotLimit} pukulan habis. Target belum terselesaikan.`);
        return;
      }
      if (report.cueScratch) engine.respawnCue();
      updateGame((previous) => ({
        ...previous,
        phase: "aiming",
        playerScore: score,
        nextTarget,
        fouls: newFouls,
        lastPotted: report.pocketed,
        message: report.cueScratch
          ? "Scratch! Bola putih dikembalikan. Satu pukulan telah terpakai."
          : targetPots.length
            ? challenge.objective === "sequence"
              ? `Bagus! Target berikutnya: bola ${nextTarget}.`
              : `${targetPots.length} target masuk. ${shotsLeft} pukulan tersisa.`
            : `${shotsLeft} pukulan tersisa. Periksa garis bidik dan coba lagi.`,
      }));
      return;
    }

    const context = shotContext.current;
    const shooter = context.shooter;
    const opponent: Turn = shooter === "player" ? "ai" : "player";
    const pottedEight = report.pocketed.includes(8);
    let groups = { ...state.groups };
    let foulReason = "";
    if (report.cueScratch) foulReason = "bola putih ikut masuk";
    else if (report.firstHit === null) foulReason = "tidak mengenai bola objek";
    else if (!context.legal.includes(report.firstHit)) foulReason = `sentuhan pertama bola ${report.firstHit} tidak sah`;
    else if (objectPots.length === 0 && !report.anyRailAfterContact) foulReason = "tidak ada bola mengenai bantal setelah tumbukan";

    if (!foulReason && !groups.player && objectPots.length > 0) {
      const firstGroupBall = objectPots.find((number) => number !== 8);
      if (firstGroupBall) {
        const group = ballGroup(firstGroupBall);
        if (group === "solid" || group === "stripe") {
          groups = {
            ...groups,
            [shooter]: group,
            [opponent]: group === "solid" ? "stripe" : "solid",
          };
        }
      }
    }

    const shotPoints = objectPots.length * 100 + bankBonus;
    const playerScore = state.playerScore + (shooter === "player" ? shotPoints : 0);
    const aiScore = state.aiScore + (shooter === "ai" ? shotPoints : 0);

    if (pottedEight) {
      const validEight = context.onEight && !foulReason && report.firstHit === 8;
      const playerWon = validEight ? shooter === "player" : shooter === "ai";
      const finalScore = playerScore + (playerWon ? 600 : 0);
      finish(playerWon, finalScore, 0, validEight
        ? `${shooter === "player" ? "Anda" : "Komputer"} memasukkan bola 8 secara sah.`
        : `${shooter === "player" ? "Anda" : "Komputer"} memasukkan bola 8 terlalu cepat atau dengan foul.`);
      return;
    }

    const ownGroup = groups[shooter];
    const ownPots = ownGroup
      ? objectPots.filter((number) => ballGroup(number) === ownGroup)
      : objectPots.filter((number) => number !== 8);
    const continues = !foulReason && ownPots.length > 0;
    const nextTurn = foulReason || !continues ? opponent : shooter;
    const nextOnEight = nextTurn === "player" ? "Anda" : "Komputer";
    let phase: Phase = nextTurn === "ai" ? "ai-thinking" : "aiming";
    if (foulReason && nextTurn === "player") phase = "placing";
    if (foulReason && nextTurn === "ai" && engine.cueBall?.pocketed) engine.respawnCue();

    let message = "";
    if (foulReason) {
      message = `Foul: ${foulReason}. ${nextOnEight} mendapat ball-in-hand.`;
    } else if (continues) {
      message = `${shooter === "player" ? "Anda" : "Komputer"} memasukkan ${ownPots.length} bola dan melanjutkan giliran.`;
    } else {
      message = objectPots.length
        ? `Bola lawan masuk. Giliran ${nextOnEight}.`
        : `Tidak ada bola masuk. Giliran ${nextOnEight}.`;
    }
    if (!state.groups.player && groups.player) {
      message += ` Anda: ${groups.player === "solid" ? "solid 1–7" : "stripes 9–15"}.`;
    }

    updateGame((previous) => ({
      ...previous,
      phase,
      turn: nextTurn,
      groups,
      playerScore,
      aiScore,
      fouls: previous.fouls + (foulReason && shooter === "player" ? 1 : 0),
      ballInHand: Boolean(foulReason),
      lastPotted: report.pocketed,
      message,
    }));
  }, [challenge, engine, finish, mode, table.speed, updateGame]);

  const shotEndRef = useRef(handleShotEnd);
  shotEndRef.current = handleShotEnd;
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const savePractice = useCallback(() => {
    const state = gameRef.current;
    if (mode !== "practice" || resultRecorded.current || state.playerScore <= 0) return;
    resultRecorded.current = true;
    onResultRef.current({
      mode: "practice",
      won: false,
      challengeLevel,
      difficulty,
      scoreEarned: state.playerScore,
      stars: 0,
      title: "Latihan Bebas",
      detail: `${state.shots} pukulan · ${state.playerScore} poin latihan.`,
    });
  }, [challengeLevel, difficulty, mode]);
  const savePracticeRef = useRef(savePractice);
  savePracticeRef.current = savePractice;

  useEffect(() => () => {
    if (mode === "practice") savePracticeRef.current();
  }, [mode]);

  const performShot = useCallback((isAi = false, override?: AiShot) => {
    const state = gameRef.current;
    if (state.status !== "playing") return;
    if (!isAi && (state.phase !== "aiming" || state.turn !== "player")) return;
    if (isAi && state.turn !== "ai") return;
    audio.unlock();
    const selectedAngle = override?.angle ?? angleRef.current;
    const selectedPower = override?.power ?? powerRef.current;
    const selectedSpin = override?.spin ?? spinRef.current;
    const shooter: Turn = isAi ? "ai" : "player";
    const legal = legalNumbers(shooter, state);
    const group = state.groups[shooter];
    shotContext.current = {
      shooter,
      legal,
      onEight: Boolean(group && engine.remainingNumbers(group).length === 0),
    };
    const aiCue = difficulty === "master" ? CUES[4] : difficulty === "pro" ? CUES[2] : CUES[1];
    const success = engine.shoot(
      selectedAngle,
      selectedPower,
      selectedSpin,
      isAi ? aiCue : cue,
      mode === "practice" ? "practice" : mode === "challenge" ? "challenge" : shooter,
    );
    if (!success) return;
    updateGame((previous) => ({
      ...previous,
      phase: "rolling",
      shots: previous.shots + (isAi ? 0 : 1),
      shotsLeft: mode === "challenge" && !isAi ? Math.max(0, previous.shotsLeft - 1) : previous.shotsLeft,
      lastPotted: [],
      message: isAi ? "Komputer memukul — perhatikan jalur bolanya." : "Bola bergerak…",
    }));
  }, [audio, cue, difficulty, engine, legalNumbers, mode, updateGame]);

  const performShotRef = useRef(performShot);
  performShotRef.current = performShot;

  useEffect(() => {
    engine.onRest = (report) => shotEndRef.current(report);
    engine.onSound = (kind, intensity) => audio.play(kind, intensity);
    engine.onPocket = () => setHudTick((tick) => tick + 1);
    engine.tableSpeed = table.speed;
    return () => {
      engine.onRest = null;
      engine.onSound = null;
      engine.onPocket = null;
      engine.stopAll();
    };
  }, [audio, engine, table.speed]);

  useEffect(() => {
    if (paused || mode !== "ai" || game.phase !== "ai-thinking" || game.turn !== "ai") return;
    let shotTimer: ReturnType<typeof setTimeout> | undefined;
    const thinkTimer = setTimeout(() => {
      if (engine.cueBall?.pocketed || gameRef.current.ballInHand) engine.respawnCue();
      const legal = legalNumbers("ai");
      const shot = findAiShot(engine, legal, difficulty);
      if (!shot) {
        updateGame((previous) => ({ ...previous, phase: "aiming", turn: "player", message: "Komputer tidak menemukan target sah. Giliran Anda." }));
        return;
      }
      setAngle(shot.angle);
      setPower(shot.power);
      setSpin(shot.spin);
      updateGame((previous) => ({
        ...previous,
        message: `Komputer membidik bola ${shot.target}${shot.bank ? " dengan bank shot" : ""}…`,
      }));
      shotTimer = setTimeout(() => performShotRef.current(true, shot), 720);
    }, difficulty === "master" ? 850 : 620);
    return () => {
      clearTimeout(thinkTimer);
      if (shotTimer) clearTimeout(shotTimer);
    };
  }, [difficulty, engine, game.phase, game.turn, legalNumbers, mode, paused, updateGame]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.tagName === "INPUT") return;
      const state = gameRef.current;
      if (paused || state.phase !== "aiming" || state.turn !== "player") return;
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
        event.preventDefault();
        setAngle((previous) => previous + (event.code === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 0.006 : 0.025));
      } else if (event.code === "ArrowUp" || event.code === "ArrowDown") {
        event.preventDefault();
        setPower((previous) => Math.max(0.06, Math.min(1, previous + (event.code === "ArrowUp" ? 0.04 : -0.04))));
      } else if (event.code === "Space") {
        event.preventDefault();
        performShotRef.current(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paused]);

  const placeCue = (x: number, z: number) => {
    if (gameRef.current.phase !== "placing") return;
    if (engine.placeCue(x, z)) {
      setHudTick((tick) => tick + 1);
      updateGame((previous) => ({ ...previous, phase: "aiming", ballInHand: false, message: "Bola putih dipasang. Bidik dan lanjutkan pukulan." }));
    }
  };

  const nudgeAngle = (amount: number) => {
    if (game.phase === "aiming") setAngle((previous) => previous + amount);
  };

  const isPlayerReady = !paused && game.phase === "aiming" && game.turn === "player" && game.status === "playing";
  const visibleAim = (game.phase === "aiming" || game.phase === "ai-thinking") && game.status === "playing";
  const pocketed = engine.balls.filter((ball) => ball.pocketed && ball.number !== 0).map((ball) => ball.number);
  void hudTick;
  const groupLabel = (group: Group | null) => group === "solid" ? "SOLID 1–7" : group === "stripe" ? "STRIPES 9–15" : "TERBUKA";
  const starsAtSessionStart = useRef(previousStars).current;
  const reward = calculateReward(mode, game.status === "won", challengeLevel, difficulty, starsAtSessionStart > 0);
  const xpReward = mode === "practice" ? Math.min(50, Math.floor(game.playerScore / 100)) : game.status === "won" ? 90 + (mode === "challenge" ? challengeLevel * 4 : difficulty === "master" ? 100 : 40) : 25;
  const pocketedOf = (group: Group | null) => group ? pocketed.filter((n) => ballGroup(n) === group) : [];
  const playerPots = mode === "ai" ? pocketedOf(game.groups.player) : pocketed;
  const aiPots = mode === "ai" ? pocketedOf(game.groups.ai) : [];
  const opponentName = mode === "ai" ? "Komputer" : mode === "challenge" ? `Level ${challengeLevel}` : "Latihan";

  return (
    <section className="game-shell" aria-label="Meja permainan biliar">
      <div className="game-topline">
        <div className="game-mode-info">
          <span className="eyebrow">{mode === "practice" ? "RUANG LATIHAN" : mode === "ai" ? `KOMPUTER · ${difficulty.toUpperCase()}` : `TANTANGAN ${challengeLevel}/50`}</span>
          <strong>{mode === "challenge" ? challenge.name : mode === "ai" ? "Duel 8-Ball Istana" : "Latihan Bebas"}</strong>
        </div>
        <div className="game-quick-actions">
          {mode === "challenge" && <span className="shots-chip">SISA PUKULAN <b>{game.shotsLeft}</b></span>}
          <button className="icon-text-button" onClick={() => setCameraView((view) => view === "room" ? "top" : "room")} title="Ganti kamera">
            <Camera size={16} /><span>{cameraView === "room" ? "Atas" : "3D"}</span>
          </button>
          <button className="icon-text-button" onClick={onOpenHelp} title="Cara bermain"><CircleHelp size={17} /><span>Bantuan</span></button>
          <button className="icon-text-button" onClick={() => { savePractice(); onRestart(); }} title="Mulai ulang"><RotateCcw size={16} /><span>Ulang</span></button>
        </div>
      </div>

      <div className="table-stage">
        <PoolScene
          engine={engine}
          paused={paused}
          table={table}
          cue={cue}
          angle={angle}
          power={power}
          visibleAim={visibleAim}
          inputEnabled={!paused && (isPlayerReady || game.phase === "placing")}
          placing={game.phase === "placing"}
          rackVersion={0}
          cameraView={cameraView}
          onAim={setAngle}
          onPlace={placeCue}
        />
        <div className="pool-hud" aria-label="Bar pemain">
          <button className="pool-hamburger" onClick={() => setTableMenu((open) => !open)} aria-label="Menu meja"><Menu size={22} /></button>
          {tableMenu && (
            <div className="pool-table-menu">
              <button onClick={() => setTableMenu(false)}>Tutup</button>
              <button onClick={() => { setTableMenu(false); onOpenCues(); }}>Cue</button>
              <button onClick={() => { setTableMenu(false); onOpenHelp(); }}>Opsi</button>
              <button onClick={() => { savePractice(); onExit(); }}>Keluar</button>
            </div>
          )}
          <div className={`pool-player ${game.turn === "player" ? "active" : ""}`}>
            <span className="pool-avatar"><Crown size={22} /></span>
            <div className="pool-player-info">
              <b>{playerName}</b><small>Lv. {playerLevel} · {mode === "ai" ? groupLabel(game.groups.player) : `${game.playerScore} poin`}</small>
              <span className="pool-pots">{Array.from({ length: 7 }, (_, i) => playerPots[i] ? <i key={i} className={`mini-ball ball-${playerPots[i]}`}>{playerPots[i]}</i> : <i key={i} className="pool-pot-empty" />)}</span>
            </div>
          </div>
          <div className="pool-center-coins"><Coins size={17} /><b>{coins.toLocaleString("id-ID")}</b></div>
          <div className={`pool-player right ${game.turn === "ai" ? "active" : ""}`}>
            <div className="pool-player-info">
              <b>{opponentName}</b><small>{mode === "ai" ? `Lv. 1 · ${groupLabel(game.groups.ai)}` : mode === "challenge" ? `Sisa ${game.shotsLeft} pukulan` : "Bebas"}</small>
              <span className="pool-pots">{Array.from({ length: 7 }, (_, i) => aiPots[i] ? <i key={i} className={`mini-ball ball-${aiPots[i]}`}>{aiPots[i]}</i> : <i key={i} className="pool-pot-empty" />)}</span>
            </div>
            <span className="pool-avatar cpu">{mode === "ai" ? "CPU" : <Trophy size={20} />}</span>
          </div>
        </div>
        <div className={`pool-power ${!isPlayerReady ? "is-disabled" : ""}`}>
          <span>KUAT</span>
          <input aria-label="Kekuatan pukulan" type="range" min="6" max="100" value={Math.round(power * 100)} disabled={!isPlayerReady}
            onChange={(event) => setPower(Number(event.target.value) / 100)}
            style={{ "--power": `${power * 100}%` } as React.CSSProperties} />
          <small>Kekuatan<br />{Math.round(power * 100)}%</small>
        </div>
        <div className="pool-side-controls">
          <SpinControl value={spin} onChange={setSpin} disabled={!isPlayerReady} spinStat={cue.spin} compact />
          <button className="pool-cue-button" onClick={onOpenCues} aria-label="Ganti cue"><span className="pool-cue-icon" /><small>Cue<small>Ganti</small></small></button>
          <button className="pool-shoot" disabled={!isPlayerReady} onClick={() => performShot(false)}>
            {game.phase === "rolling" ? "BERGERAK" : game.phase === "placing" ? "PASANG" : game.turn === "ai" ? "CPU" : "PUKUL"}
          </button>
        </div>
        <div className={`turn-banner ${game.turn === "ai" ? "opponent" : ""}`}>
          <span className="turn-pulse" />
          {game.phase === "placing" ? "SENTUH POSISI BOLA PUTIH" : game.phase === "ai-thinking" ? "KOMPUTER BERPIKIR" : game.turn === "ai" ? "GILIRAN KOMPUTER" : "GILIRAN ANDA"}
        </div>
        {game.phase === "placing" && <div className="placing-hint"><Hand size={18} /> Sentuh atau klik kain pada posisi kosong</div>}
        <div className="table-instruction"><Crosshair size={14} /> Geser di atas meja untuk membidik</div>

        {game.status !== "playing" && (
          <div className="result-overlay">
            <div className={`result-card ${game.status}`}>
              <div className="result-emblem">{game.status === "won" ? <Trophy size={34} /> : <RotateCcw size={32} />}</div>
              <div className="winner-vs"><span className="winner-face"><Crown size={26} /><small>{playerName}</small></span><b>VS</b><span className="winner-face cpu">{mode === "ai" ? "CPU" : <Trophy size={24} />}<small>{opponentName}</small></span></div>
              <span className="eyebrow">{mode === "challenge" ? `LEVEL ${challengeLevel}` : "PERTANDINGAN SELESAI"}</span>
              <h2>{game.status === "won" ? "Pemenang" : mode === "ai" ? "Komputer Menang" : "Coba Lagi"}</h2>
              {mode === "challenge" && game.status === "won" && (
                <div className="result-stars">{[1, 2, 3].map((star) => <Sparkles key={star} className={star <= game.stars ? "earned" : ""} size={25} />)}</div>
              )}
              <p>{game.message}</p>
              <div className="result-stats">
                <span>SKOR <b>{game.playerScore.toLocaleString("id-ID")}</b></span>
                {mode !== "practice" && <span>KOIN <b>+{reward}</b></span>}<span>XP <b>+{xpReward}</b></span>
              </div>
              <div className="result-actions">
                <button className="button secondary" onClick={onExit}><ChevronLeft size={16} /> Kembali</button>
                <button className="button secondary" onClick={onRestart}><RotateCcw size={16} /> Main Lagi</button>
                {mode === "challenge" && game.status === "won" && challengeLevel < 50 && (
                  <button className="button gold" onClick={onNextChallenge}>Level {challengeLevel + 1}<ChevronRight size={17} /></button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="match-strip">
        {mode === "ai" ? (
          <>
            <div className={`competitor ${game.turn === "player" ? "active" : ""}`}>
              <span className="avatar">ANDA</span><div><small>{groupLabel(game.groups.player)}</small><strong>{game.playerScore}</strong></div>
            </div>
            <div className="match-message"><span>{game.message}</span><small>{game.shots} pukulan · {game.fouls} foul</small></div>
            <div className={`competitor right ${game.turn === "ai" ? "active" : ""}`}>
              <div><small>{groupLabel(game.groups.ai)}</small><strong>{game.aiScore}</strong></div><span className="avatar ai">CPU</span>
            </div>
          </>
        ) : (
          <>
            <div className="mini-stat"><small>SKOR SESI</small><strong>{game.playerScore.toLocaleString("id-ID")}</strong></div>
            <div className="match-message"><span>{game.message}</span><small>{mode === "challenge" ? `${challenge.chapter} · Target ${challenge.targetCount} bola` : `${game.shots} pukulan · Tanpa batas waktu`}</small></div>
            <div className="potted-tray"><small>MASUK</small><div>{pocketed.length ? pocketed.map((number) => <i key={number} className={`mini-ball ball-${number}`}>{number}</i>) : <span>—</span>}</div></div>
          </>
        )}
      </div>

      <div className="shot-console">
        <SpinControl value={spin} onChange={setSpin} disabled={!isPlayerReady} spinStat={cue.spin} />
        <div className={`power-control ${!isPlayerReady ? "is-disabled" : ""}`}>
          <div className="control-label"><span>KEKUATAN PUKULAN</span><b>{Math.round(power * 100)}%</b></div>
          <div className="power-row">
            <button className="aim-nudge" onClick={() => nudgeAngle(-Math.PI / 180)} disabled={!isPlayerReady} aria-label="Putar bidikan ke kiri"><ChevronLeft size={20} /></button>
            <div className="power-slider-wrap">
              <input
                aria-label="Kekuatan pukulan"
                type="range"
                min="6"
                max="100"
                value={Math.round(power * 100)}
                disabled={!isPlayerReady}
                onChange={(event) => setPower(Number(event.target.value) / 100)}
                style={{ "--power": `${power * 100}%` } as React.CSSProperties}
              />
              <div className="power-labels"><span>HALUS</span><span>SEDANG</span><span>KUAT</span></div>
            </div>
            <button className="aim-nudge" onClick={() => nudgeAngle(Math.PI / 180)} disabled={!isPlayerReady} aria-label="Putar bidikan ke kanan"><ChevronRight size={20} /></button>
          </div>
          <div className="cue-stat-line"><span>{cue.name}</span><span>Power {cue.power} · Akurasi {cue.accuracy}</span></div>
        </div>
        <button className="shoot-button" disabled={!isPlayerReady} onClick={() => performShot(false)}>
          <span className="shoot-ring" />
          <b>{game.phase === "rolling" ? "BERGERAK" : game.phase === "placing" ? "PASANG BOLA" : game.turn === "ai" ? "CPU" : "PUKUL"}</b>
          <small>{isPlayerReady ? "SPASI" : "TUNGGU"}</small>
        </button>
      </div>
    </section>
  );
}
