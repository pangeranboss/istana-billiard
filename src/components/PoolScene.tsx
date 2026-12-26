"use client";

import { Line } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import {
  BALL_RADIUS,
  TABLE_LENGTH,
  TABLE_WIDTH,
  type CueDefinition,
  type TableDefinition,
} from "@/game/data";
import type { PhysicsBall, PoolPhysics } from "@/game/physics";

const BALL_COLORS: Record<number, string> = {
  0: "#f3eee0",
  1: "#e7b927",
  2: "#2559a6",
  3: "#bd342e",
  4: "#63358d",
  5: "#d86c21",
  6: "#27734b",
  7: "#7b2523",
  8: "#17191a",
  9: "#e7b927",
  10: "#2559a6",
  11: "#bd342e",
  12: "#63358d",
  13: "#d86c21",
  14: "#27734b",
  15: "#7b2523",
};

const POCKETS = [
  [-2.5, -1.25], [0, -1.27], [2.5, -1.25],
  [-2.5, 1.25], [0, 1.27], [2.5, 1.25],
] as const;

function canvasTexture(width: number, height: number, painter: (context: CanvasRenderingContext2D) => void) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  painter(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeBallTexture(number: number) {
  return canvasTexture(512, 256, (context) => {
    const color = BALL_COLORS[number] ?? "#eee";
    context.fillStyle = number > 8 ? "#f1eadb" : color;
    context.fillRect(0, 0, 512, 256);
    if (number > 8) {
      context.fillStyle = color;
      context.fillRect(0, 64, 512, 128);
    }
    if (number === 0) {
      context.fillStyle = "#a43d32";
      for (const [x, y] of [[128, 128], [384, 128], [256, 40], [256, 216]]) {
        context.beginPath();
        context.arc(x, y, 8, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    for (const x of [128, 384]) {
      context.fillStyle = "#f7f2e7";
      context.beginPath();
      context.arc(x, 128, 38, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#161616";
      context.font = "bold 44px Arial";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(number), x, 131);
    }
    const glaze = context.createLinearGradient(0, 0, 0, 256);
    glaze.addColorStop(0, "rgba(255,255,255,.16)");
    glaze.addColorStop(0.45, "rgba(255,255,255,0)");
    glaze.addColorStop(1, "rgba(0,0,0,.13)");
    context.fillStyle = glaze;
    context.fillRect(0, 0, 512, 256);
  });
}

function makeFeltTexture(table: TableDefinition) {
  return canvasTexture(1400, 700, (context) => {
    context.fillStyle = table.cloth;
    context.fillRect(0, 0, 1400, 700);
    const random = (() => {
      let seed = 9321;
      return () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
    })();
    for (let i = 0; i < 16000; i += 1) {
      const light = random() > 0.5;
      context.fillStyle = light ? "rgba(255,255,255,.018)" : "rgba(0,0,0,.025)";
      context.fillRect(random() * 1400, random() * 700, 1.5, 1.5);
    }
    context.strokeStyle = `${table.accent}38`;
    context.lineWidth = 2;
    context.strokeRect(48, 48, 1304, 604);
    context.strokeRect(58, 58, 1284, 584);

    context.save();
    context.translate(700, 360);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.shadowColor = "rgba(0,0,0,.28)";
    context.shadowBlur = 5;
    context.fillStyle = table.id === "gold" ? "#fff0b5" : "#f3d99f";
    context.font = "64px Georgia, serif";
    context.fillText("\u265B", 0, -150);
    context.fillStyle = table.id === "gold" ? "#fff0b5" : "#eaf4ff";
    context.font = "700 128px Georgia, serif";
    context.fillText("ISTANA", 0, -42, 1100);
    context.fillStyle = table.id === "gold" ? "#fff0b5" : "#f3d99f";
    context.font = "700 72px Georgia, serif";
    context.letterSpacing = "26px";
    context.fillText("VIRTUAL", 12, 52, 1100);
    context.shadowBlur = 0;
    context.fillStyle = `${table.accent}c8`;
    context.font = "600 23px Arial, sans-serif";
    context.letterSpacing = "8px";
    context.fillText("PREMIUM BILLIARD CLUB", 0, 122);
    context.restore();

    context.fillStyle = `${table.accent}90`;
    for (const x of [350, 700, 1050]) {
      for (const y of [175, 525]) {
        context.beginPath();
        context.arc(x, y, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
  });
}

function makeFloorTexture(room: TableDefinition["room"]) {
  return canvasTexture(512, 512, (context) => {
    const dark = room === "tournament" ? "#172126" : room === "royal" ? "#19130e" : room === "lounge" ? "#0a1a38" : "#332219";
    const light = room === "tournament" ? "#243239" : room === "royal" ? "#2d2115" : room === "lounge" ? "#12294f" : "#4a3121";
    context.fillStyle = dark;
    context.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      context.fillStyle = y % 128 === 0 ? light : dark;
      context.fillRect(0, y + 2, 512, 59);
      context.strokeStyle = "rgba(0,0,0,.35)";
      context.strokeRect(0, y, 512, 64);
      for (let x = (y % 128 === 0 ? 110 : 300); x < 512; x += 250) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + 64);
        context.stroke();
      }
    }
  });
}

function PhysicsDriver({ engine, paused }: { engine: PoolPhysics; paused: boolean }) {
  useFrame((_, delta) => {
    if (!paused) engine.update(delta);
  }, -2);
  return null;
}

function PoolBall({ engine, number }: { engine: PoolPhysics; number: number }) {
  const group = useRef<THREE.Group>(null);
  const sphere = useRef<THREE.Mesh>(null);
  const texture = useMemo(() => makeBallTexture(number), [number]);
  const isTarget = engine.getBall(number)?.role === "target";
  useFrame(() => {
    const ball = engine.getBall(number);
    if (!ball || !group.current) return;
    group.current.visible = !ball.pocketed;
    group.current.position.set(ball.x, BALL_RADIUS + 0.012, ball.z);
    if (sphere.current) {
      sphere.current.rotation.x = ball.rotationX;
      sphere.current.rotation.z = ball.rotationZ;
    }
  });
  return (
    <group ref={group}>
      <mesh ref={sphere} castShadow receiveShadow>
        <sphereGeometry args={[BALL_RADIUS, 32, 24]} />
        <meshPhysicalMaterial
          map={texture ?? undefined}
          roughness={0.19}
          metalness={0.02}
          clearcoat={0.85}
          clearcoatRoughness={0.13}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -BALL_RADIUS - 0.009, 0]} receiveShadow>
        <circleGeometry args={[BALL_RADIUS * 0.78, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.13} depthWrite={false} />
      </mesh>
      {isTarget && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -BALL_RADIUS - 0.006, 0]}>
          <ringGeometry args={[BALL_RADIUS * 1.2, BALL_RADIUS * 1.38, 28]} />
          <meshBasicMaterial color="#f1c86e" transparent opacity={0.75} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Table({ table }: { table: TableDefinition }) {
  const felt = useMemo(() => makeFeltTexture(table), [table]);
  const longSegment = 2.18;
  return (
    <group>
      <mesh position={[0, -0.19, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.55, 0.34, 3.02]} />
        <meshStandardMaterial color={table.wood} roughness={0.34} metalness={table.id === "gold" ? 0.32 : 0.05} />
      </mesh>
      <mesh position={[0, -0.38, 0]} castShadow>
        <boxGeometry args={[5.12, 0.16, 2.65]} />
        <meshStandardMaterial color={table.accent} roughness={0.35} metalness={0.42} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[TABLE_LENGTH, TABLE_WIDTH]} />
        <meshStandardMaterial map={felt ?? undefined} color={felt ? "#ffffff" : table.cloth} roughness={0.94} />
      </mesh>

      {[-1, 1].map((side) => (
        <group key={`long-${side}`}>
          {[-1, 1].map((half) => (
            <mesh key={half} position={[half * 1.255, 0.075, side * 1.325]} castShadow receiveShadow>
              <boxGeometry args={[longSegment, 0.15, 0.15]} />
              <meshStandardMaterial color={table.clothDark} roughness={0.85} />
            </mesh>
          ))}
          <mesh position={[0, 0.015, side * 1.465]} castShadow receiveShadow>
            <boxGeometry args={[5.5, 0.2, 0.18]} />
            <meshStandardMaterial color={table.wood} roughness={0.3} metalness={table.id === "gold" ? 0.35 : 0.04} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={`short-${side}`}>
          <mesh position={[side * 2.575, 0.075, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.15, 0.15, 2.18]} />
            <meshStandardMaterial color={table.clothDark} roughness={0.85} />
          </mesh>
          <mesh position={[side * 2.715, 0.015, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.2, 2.95]} />
            <meshStandardMaterial color={table.wood} roughness={0.3} metalness={table.id === "gold" ? 0.35 : 0.04} />
          </mesh>
        </group>
      ))}

      {POCKETS.map(([x, z], index) => (
        <group key={index} position={[x, 0.022, z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[index === 1 || index === 4 ? 0.145 : 0.165, 32]} />
            <meshBasicMaterial color="#030404" />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
            <torusGeometry args={[index === 1 || index === 4 ? 0.145 : 0.165, 0.018, 10, 32]} />
            <meshStandardMaterial color="#17120e" roughness={0.45} metalness={0.35} />
          </mesh>
        </group>
      ))}

      {[-1, 1].map((x) => [-1, 1].map((z) => (
        <group key={`${x}-${z}`} position={[x * 2.08, -0.83, z * 1.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.95, 0.28]} />
            <meshStandardMaterial color={table.wood} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.43, 0]}>
            <boxGeometry args={[0.36, 0.1, 0.36]} />
            <meshStandardMaterial color={table.accent} metalness={0.55} roughness={0.3} />
          </mesh>
        </group>
      )))}
    </group>
  );
}

function CueStick({ engine, cue, angle, power, visible }: {
  engine: PoolPhysics;
  cue: CueDefinition;
  angle: number;
  power: number;
  visible: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const direction = useMemo(() => new THREE.Vector3(Math.cos(angle), 0.035, Math.sin(angle)).normalize(), [angle]);
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction), [direction]);
  useFrame(() => {
    const white = engine.cueBall;
    if (!group.current || !white) return;
    group.current.visible = visible && !white.pocketed;
    const pull = 0.91 + power * 0.38;
    group.current.position.set(white.x - Math.cos(angle) * pull, 0.13, white.z - Math.sin(angle) * pull);
    group.current.quaternion.copy(quaternion);
  });
  return (
    <group ref={group}>
      <mesh position={[0, -0.51, 0]} castShadow>
        <cylinderGeometry args={[0.027, 0.031, 0.62, 16]} />
        <meshStandardMaterial color={cue.colors[2]} roughness={0.28} metalness={cue.id === "diamond" ? 0.65 : 0.2} />
      </mesh>
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.027, 0.72, 16]} />
        <meshStandardMaterial color={cue.colors[1]} roughness={0.3} metalness={cue.id === "gold" ? 0.75 : 0.12} />
      </mesh>
      <mesh position={[0, 0.665, 0]} castShadow>
        <cylinderGeometry args={[0.009, 0.014, 0.31, 16]} />
        <meshStandardMaterial color={cue.colors[0]} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.827, 0]}>
        <cylinderGeometry args={[0.0095, 0.0095, 0.018, 16]} />
        <meshStandardMaterial color="#327985" roughness={0.9} />
      </mesh>
      {cue.id !== "starter" && [-0.75, -0.68, -0.61].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.031, 0.004, 8, 20]} />
          <meshStandardMaterial color={cue.colors[0]} metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function AimGuide({ engine, angle, visible, accuracy }: {
  engine: PoolPhysics;
  angle: number;
  visible: boolean;
  accuracy: number;
}) {
  if (!visible) return null;
  const prediction = engine.predict(angle);
  if (!prediction) return null;
  const opacity = 0.42 + accuracy / 100 * 0.42;
  const start: [number, number, number] = [prediction.start.x, 0.026, prediction.start.z];
  const end: [number, number, number] = [prediction.end.x, 0.026, prediction.end.z];
  const object = prediction.objectNumber === null ? null : engine.getBall(prediction.objectNumber);
  let objectStart: [number, number, number] | null = null;
  let objectEnd: [number, number, number] | null = null;
  let reflectedEnd: [number, number, number] | null = null;
  if (object && prediction.objectDirection) {
    const direction = prediction.objectDirection;
    const xLimit = TABLE_LENGTH / 2 - BALL_RADIUS;
    const zLimit = TABLE_WIDTH / 2 - BALL_RADIUS;
    const times: number[] = [];
    if (direction.x > 0.0001) times.push((xLimit - object.x) / direction.x);
    if (direction.x < -0.0001) times.push((-xLimit - object.x) / direction.x);
    if (direction.z > 0.0001) times.push((zLimit - object.z) / direction.z);
    if (direction.z < -0.0001) times.push((-zLimit - object.z) / direction.z);
    const positiveTimes = times.filter((time) => time > 0);
    const wallDistance = positiveTimes.length ? Math.min(...positiveTimes) : 1.1;
    const guideLength = Math.min(1.1, wallDistance);
    const endX = object.x + direction.x * guideLength;
    const endZ = object.z + direction.z * guideLength;
    objectStart = [object.x, 0.026, object.z];
    objectEnd = [endX, 0.026, endZ];
    if (wallDistance <= 1.1) {
      const hitVerticalRail = Math.abs(Math.abs(endX) - xLimit) < 0.005;
      const reflectedX = hitVerticalRail ? -direction.x : direction.x;
      const reflectedZ = hitVerticalRail ? direction.z : -direction.z;
      reflectedEnd = [endX + reflectedX * 0.62, 0.026, endZ + reflectedZ * 0.62];
    }
  }
  return (
    <group>
      <Line points={[start, end]} color="#fff6d8" lineWidth={1.25} transparent opacity={opacity} dashed dashSize={0.075} gapSize={0.035} />
      {objectStart && objectEnd && <Line points={[objectStart, objectEnd]} color="#f0c768" lineWidth={1.5} transparent opacity={0.85} />}
      {objectEnd && reflectedEnd && <Line points={[objectEnd, reflectedEnd]} color="#e79b55" lineWidth={1.25} transparent opacity={0.7} dashed dashSize={0.055} gapSize={0.035} />}
      {prediction.ghost && (
        <mesh position={[prediction.ghost.x, 0.022, prediction.ghost.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[BALL_RADIUS * 0.88, BALL_RADIUS, 32]} />
          <meshBasicMaterial color="#fff3c4" transparent opacity={0.52} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function InputSurface({ engine, enabled, placing, onAim, onPlace }: {
  engine: PoolPhysics;
  enabled: boolean;
  placing: boolean;
  onAim: (angle: number) => void;
  onPlace: (x: number, z: number) => void;
}) {
  const dragging = useRef(false);
  const update = (event: ThreeEvent<PointerEvent>) => {
    if (!enabled) return;
    const white = engine.cueBall;
    if (placing) {
      onPlace(event.point.x, event.point.z);
      return;
    }
    if (!white || white.pocketed) return;
    const dx = event.point.x - white.x;
    const dz = event.point.z - white.z;
    if (Math.hypot(dx, dz) > 0.12) onAim(Math.atan2(dz, dx));
  };
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.24, 0]}
      onPointerDown={(event) => {
        event.stopPropagation();
        dragging.current = true;
        update(event);
      }}
      onPointerMove={(event) => {
        if (dragging.current || (enabled && event.pointerType === "mouse" && event.buttons === 1)) update(event);
      }}
      onPointerUp={(event) => {
        event.stopPropagation();
        dragging.current = false;
      }}
      onPointerLeave={() => { dragging.current = false; }}
    >
      <planeGeometry args={[5.5, 3]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function CameraRig({ view }: { view: "room" | "top" }) {
  const { camera, size } = useThree();
  const snapped = useRef(false);
  const target = useMemo(() => new THREE.Vector3(0, -0.08, 0), []);
  useFrame(() => {
    const aspect = size.width / Math.max(1, size.height);
    const scale = view === "top" ? Math.max(1, 1.9 / aspect) : Math.max(1, 1.85 / aspect);
    const desired = view === "top"
      ? new THREE.Vector3(0, 5 * scale, 0.012)
      : new THREE.Vector3(0, 6.3 * scale, 2.7 * scale);
    const perspective = camera as THREE.PerspectiveCamera;
    const desiredFov = view === "top" ? 34 : 30;
    if (perspective.fov !== desiredFov) {
      perspective.fov = desiredFov;
      perspective.updateProjectionMatrix();
    }
    if (!snapped.current) { camera.position.copy(desired); snapped.current = true; } else camera.position.lerp(desired, 0.075);
    camera.lookAt(target);
  });
  return null;
}

function Room({ table }: { table: TableDefinition }) {
  const floorTexture = useMemo(() => {
    const texture = makeFloorTexture(table.room);
    if (texture) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(6, 6);
    }
    return texture;
  }, [table.room]);
  const palette = {
    lounge: { wall: "#0a1e42", panel: "#12315f", lamp: "#e3b977" },
    wood: { wall: "#432b1d", panel: "#634129", lamp: "#f1c57e" },
    tournament: { wall: "#15242b", panel: "#213841", lamp: "#d4e5dc" },
    premium: { wall: "#351820", panel: "#542631", lamp: "#f0c078" },
    royal: { wall: "#1d1812", panel: "#3b2c17", lamp: "#ffd783" },
  }[table.room];
  const signTexture = useMemo(() => canvasTexture(1024, 256, (context) => {
    context.fillStyle = "#17110d";
    context.fillRect(0, 0, 1024, 256);
    context.strokeStyle = table.accent;
    context.lineWidth = 8;
    context.strokeRect(12, 12, 1000, 232);
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = table.accent;
    context.font = "700 92px Georgia, serif";
    context.fillText("ISTANA VIRTUAL", 512, 112, 900);
    context.font = "24px Arial";
    context.fillText("PRIVATE BILLIARD SALON", 512, 190);
  }), [table.accent]);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.32, 0]} receiveShadow>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial map={floorTexture ?? undefined} color={floorTexture ? "#ffffff" : palette.panel} roughness={0.72} />
      </mesh>
      <mesh position={[0, 2.1, -5]} receiveShadow>
        <boxGeometry args={[16, 7, 0.18]} />
        <meshStandardMaterial color={palette.wall} roughness={0.88} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 7.8, 2.1, 0]} receiveShadow>
          <boxGeometry args={[0.18, 7, 10]} />
          <meshStandardMaterial color={palette.wall} roughness={0.88} />
        </mesh>
      ))}
      {[-5.7, -3.8, 3.8, 5.7].map((x) => (
        <mesh key={x} position={[x, 0.25, -4.86]}>
          <boxGeometry args={[1.45, 2.5, 0.08]} />
          <meshStandardMaterial color={palette.panel} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, 1.52, -4.87]}>
        <planeGeometry args={[3.8, 0.95]} />
        <meshStandardMaterial map={signTexture ?? undefined} emissiveMap={signTexture ?? undefined} emissive="#6b4a20" emissiveIntensity={0.28} />
      </mesh>
      {[-2.45, 2.45].map((x) => (
        <group key={x} position={[x, 1.35, -4.72]}>
          <mesh>
            <boxGeometry args={[0.1, 0.65, 0.12]} />
            <meshStandardMaterial color={table.accent} metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.38, 0.13]}>
            <sphereGeometry args={[0.14, 16, 12]} />
            <meshStandardMaterial color={palette.lamp} emissive={palette.lamp} emissiveIntensity={2.2} />
          </mesh>
          <pointLight position={[0, 0.35, 0.45]} color={palette.lamp} intensity={5} distance={4} />
        </group>
      ))}
      {(table.room === "royal" || table.room === "premium") && [-6.6, 6.6].map((x) => (
        <group key={x} position={[x, 0.6, -4.55]}>
          <mesh>
            <cylinderGeometry args={[0.25, 0.31, 3.7, 20]} />
            <meshStandardMaterial color={table.room === "royal" ? "#a77a2c" : "#5c3033"} metalness={0.48} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.87, 0]}>
            <cylinderGeometry args={[0.4, 0.4, 0.15, 20]} />
            <meshStandardMaterial color={table.accent} metalness={0.6} />
          </mesh>
        </group>
      ))}
      {table.room === "wood" && [-5.2, 5.2].map((x) => (
        <group key={x} position={[x, 0.1, -4.45]}>
          {[0, 0.65, 1.3].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[1.6, 0.09, 0.48]} />
              <meshStandardMaterial color="#815331" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Lighting({ table }: { table: TableDefinition }) {
  return (
    <group>
      <ambientLight intensity={0.48} color="#ead8c2" />
      <hemisphereLight args={["#ffe5bb", "#17100c", 0.75]} />
      <spotLight
        position={[0, 5.4, 2.2]}
        color={table.room === "tournament" ? "#fff0d7" : "#ffd39a"}
        intensity={95}
        angle={0.7}
        penumbra={0.72}
        distance={13}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0004}
      />
      {[-1.55, 0, 1.55].map((x) => (
        <group key={x} position={[x, 3.55, 0]} scale={0.72}>
          <mesh castShadow>
            <cylinderGeometry args={[0.22, 0.43, 0.28, 32, 1, true]} />
            <meshStandardMaterial color={table.accent} metalness={0.65} roughness={0.25} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.15, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.36, 32]} />
            <meshBasicMaterial color="#ffe1a6" />
          </mesh>
          <pointLight position={[0, -0.3, 0]} color="#ffd59c" intensity={13} distance={5.5} decay={2} />
          <mesh position={[0, 1.05, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1.85, 8]} />
            <meshStandardMaterial color="#211711" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export interface PoolSceneProps {
  engine: PoolPhysics;
  paused: boolean;
  table: TableDefinition;
  cue: CueDefinition;
  angle: number;
  power: number;
  visibleAim: boolean;
  inputEnabled: boolean;
  placing: boolean;
  rackVersion: number;
  cameraView: "room" | "top";
  onAim: (angle: number) => void;
  onPlace: (x: number, z: number) => void;
}

export default function PoolScene(props: PoolSceneProps) {
  const { engine, paused, table, cue, angle, power, visibleAim, inputEnabled, placing, rackVersion, cameraView, onAim, onPlace } = props;
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 5.25, 5.75], fov: 43, near: 0.05, far: 60 }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
        gl.setClearColor("#081a3d");
      }}
    >
      <fog attach="fog" args={["#0a1e42", 11, 27]} />
      <CameraRig view={cameraView} />
      <PhysicsDriver engine={engine} paused={paused} />
      <Room table={table} />
      <Lighting table={table} />
      <Table table={table} />
      <group key={rackVersion}>
        {engine.balls.map((ball) => <PoolBall key={ball.number} engine={engine} number={ball.number} />)}
      </group>
      <CueStick engine={engine} cue={cue} angle={angle} power={power} visible={visibleAim} />
      <AimGuide engine={engine} angle={angle} visible={visibleAim} accuracy={cue.accuracy} />
      <InputSurface engine={engine} enabled={inputEnabled} placing={placing} onAim={onAim} onPlace={onPlace} />
    </Canvas>
  );
}
