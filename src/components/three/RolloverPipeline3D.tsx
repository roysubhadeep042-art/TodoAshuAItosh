import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Edges, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useTaskStore } from '../../store/useTaskStore';

function catmullRomValue(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function sampleSpline(
  controlPoints: THREE.Vector3[],
  t: number,
  target: THREE.Vector3
): THREE.Vector3 {
  const n = controlPoints.length;
  const scaled = Math.max(0, Math.min(0.9999, t)) * (n - 1);
  const idx = Math.floor(scaled);
  const localT = scaled - idx;

  const p0 = controlPoints[Math.max(0, idx - 1)];
  const p1 = controlPoints[idx];
  const p2 = controlPoints[Math.min(n - 1, idx + 1)];
  const p3 = controlPoints[Math.min(n - 1, idx + 2)];

  target.set(
    catmullRomValue(p0.x, p1.x, p2.x, p3.x, localT),
    catmullRomValue(p0.y, p1.y, p2.y, p3.y, localT),
    catmullRomValue(p0.z, p1.z, p2.z, p3.z, localT)
  );
  return target;
}

function buildSplinePoints(
  controlPoints: THREE.Vector3[],
  segments = 48
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const tmp = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    sampleSpline(controlPoints, i / segments, tmp);
    pts.push([tmp.x, tmp.y, tmp.z]);
  }
  return pts;
}

interface DataPulseProps {
  controlPoints: THREE.Vector3[];
  speed: number;
  offset: number;
  color: string;
}

function DataPulse({ controlPoints, speed, offset, color }: DataPulseProps) {
  const ref = useRef<THREE.Mesh>(null);
  const pos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    sampleSpline(controlPoints, t, pos);
    ref.current.position.copy(pos);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.075, 10, 10]} />
      <meshBasicMaterial color={color} />
    </mesh>
  );
}

export function RolloverPipeline3D() {
  const tasks = useTaskStore((s) => s.tasks);
  const activeTier = useTaskStore((s) => s.activeRolloverTier);
  const setActiveRolloverTier = useTaskStore((s) => s.setActiveRolloverTier);

  const tier1RingRef = useRef<THREE.Group>(null);
  const tier2CoreRef = useRef<THREE.Mesh>(null);
  const tier3TurbineRef = useRef<THREE.Group>(null);

  const completedCount = tasks.filter((t) => t.completed === 1).length;
  const pendingCount = tasks.filter((t) => !t.completed).length;
  const rolledCount = tasks.filter((t) => t.rolled_over === 1 && !t.completed).length;

  const { splineControlSets, splinePoints } = useMemo(() => {
    const sets: THREE.Vector3[][] = [
      [
        new THREE.Vector3(-1.35, 2.2, 0.4),
        new THREE.Vector3(-1.85, 1.15, 0.8),
        new THREE.Vector3(-1.25, 0.0, 0.4),
        new THREE.Vector3(-1.75, -1.15, -0.3),
        new THREE.Vector3(-1.15, -2.2, 0.0),
      ],
      [
        new THREE.Vector3(1.35, 2.2, -0.4),
        new THREE.Vector3(1.85, 1.15, -0.8),
        new THREE.Vector3(1.25, 0.0, -0.4),
        new THREE.Vector3(1.75, -1.15, 0.3),
        new THREE.Vector3(1.15, -2.2, 0.0),
      ],
      [
        new THREE.Vector3(0, -2.25, 1.25),
        new THREE.Vector3(0.45, -1.4, 1.65),
        new THREE.Vector3(0.25, -0.65, 1.45),
        new THREE.Vector3(0, 0.05, 1.1),
      ],
    ];
    const pts = sets.map((s) => buildSplinePoints(s, 48));
    return { splineControlSets: sets, splinePoints: pts };
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (tier1RingRef.current) {
      tier1RingRef.current.rotation.y += delta * 0.45;
    }
    if (tier2CoreRef.current) {
      tier2CoreRef.current.rotation.y -= delta * 0.5;
      tier2CoreRef.current.position.y = Math.sin(t * 1.5) * 0.06;
    }
    if (tier3TurbineRef.current) {
      tier3TurbineRef.current.rotation.y += delta * 0.65;
    }
  });

  const barHeights = useMemo(() => {
    const total = Math.max(tasks.length, 1);
    return [
      { label: 'TOTAL', h: 0.55, color: '#00E5FF', x: -0.95 },
      { label: 'ACTIVE', h: 0.2 + (pendingCount / total) * 0.65, color: '#7DD3FC', x: -0.32 },
      { label: 'DONE', h: 0.2 + (completedCount / total) * 0.65, color: '#2DD4BF', x: 0.32 },
      { label: 'ROLLED', h: 0.2 + (rolledCount / total) * 0.65, color: '#FF5500', x: 0.95 },
    ];
  }, [tasks.length, pendingCount, completedCount, rolledCount]);

  return (
    <group>
      {/* TIER 1: Natural-Language Parser */}
      <group
        position={[0, 2.3, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          setActiveRolloverTier(1);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <cylinderGeometry args={[1.95, 2.15, 0.24, 8]} />
          <meshPhysicalMaterial
            color="#0B0A0E"
            emissive="#00E5FF"
            emissiveIntensity={activeTier === 1 ? 0.26 : 0.09}
            metalness={0.85}
            roughness={0.22}
          />
          <Edges color={activeTier === 1 ? '#FFFFFF' : '#00E5FF'} />
        </mesh>

        <group ref={tier1RingRef} position={[0, 0.38, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25]}
                rotation={[0, -a, 0]}
              >
                <octahedronGeometry args={[0.16, 0]} />
                <meshBasicMaterial
                  color={i % 2 === 0 ? '#00E5FF' : '#7DD3FC'}
                  wireframe={i % 2 === 1}
                />
              </mesh>
            );
          })}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.25, 0.018, 8, 64]} />
            <meshBasicMaterial color="#00E5FF" transparent opacity={0.75} />
          </mesh>
        </group>

        <Html position={[2.55, 0.1, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className={`obsidian-glass font-mono-telemetry rounded-lg border px-2.5 py-1 text-[10px] whitespace-nowrap ${
              activeTier === 1 ? 'border-[#00E5FF] text-[#00E5FF]' : 'border-white/15 text-zinc-300'
            }`}
          >
            01 · NLP PARSER
          </div>
        </Html>
      </group>

      {/* TIER 2: Live Task Execution & Streak Engine */}
      <group
        position={[0, 0, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          setActiveRolloverTier(2);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <boxGeometry args={[3.4, 0.24, 2.3]} />
          <meshPhysicalMaterial
            color="#0B0A0E"
            emissive="#00E5FF"
            emissiveIntensity={activeTier === 2 ? 0.25 : 0.08}
            metalness={0.88}
            roughness={0.2}
          />
          <Edges color={activeTier === 2 ? '#FFFFFF' : '#7DD3FC'} />
        </mesh>

        <mesh ref={tier2CoreRef} position={[0, 0.5, 0]}>
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshBasicMaterial color="#00E5FF" wireframe />
        </mesh>

        {barHeights.map((b) => (
          <mesh key={b.label} position={[b.x, 0.12 + b.h / 2, 0.65]}>
            <boxGeometry args={[0.24, b.h, 0.24]} />
            <meshStandardMaterial
              color={b.color}
              emissive={b.color}
              emissiveIntensity={0.45}
              roughness={0.25}
              metalness={0.6}
            />
          </mesh>
        ))}

        <Html position={[2.65, 0.1, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className={`obsidian-glass font-mono-telemetry rounded-lg border px-2.5 py-1 text-[10px] whitespace-nowrap ${
              activeTier === 2 ? 'border-[#00E5FF] text-[#00E5FF]' : 'border-white/15 text-zinc-300'
            }`}
          >
            02 · STREAK ENGINE
          </div>
        </Html>
      </group>

      {/* TIER 3: Midnight Auto-Rollover Daemon */}
      <group
        position={[0, -2.3, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          setActiveRolloverTier(3);
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh>
          <cylinderGeometry args={[2.15, 1.95, 0.26, 8]} />
          <meshPhysicalMaterial
            color="#100908"
            emissive="#FF5500"
            emissiveIntensity={activeTier === 3 ? 0.32 : 0.12}
            metalness={0.85}
            roughness={0.24}
          />
          <Edges color={activeTier === 3 ? '#FFFFFF' : '#FF5500'} />
        </mesh>

        <group ref={tier3TurbineRef} position={[0, 0.32, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.38, 0.035, 10, 64]} />
            <meshBasicMaterial color="#FF5500" />
          </mesh>
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9]}>
                <boxGeometry args={[0.28, 0.16, 0.28]} />
                <meshStandardMaterial
                  color="#FF5500"
                  emissive="#FF5500"
                  emissiveIntensity={0.55}
                />
              </mesh>
            );
          })}
        </group>

        <Html position={[2.65, 0.1, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            className={`obsidian-glass font-mono-telemetry rounded-lg border px-2.5 py-1 text-[10px] whitespace-nowrap ${
              activeTier === 3 ? 'border-[#FF5500] text-[#FF5500]' : 'border-white/15 text-zinc-300'
            }`}
          >
            03 · ROLLOVER DAEMON
          </div>
        </Html>
      </group>

      {/* Animated Data Splines Connecting Tiers */}
      {splinePoints.map((pts, idx) => (
        <Line
          key={idx}
          points={pts}
          color={idx === 2 ? '#FF5500' : '#00E5FF'}
          lineWidth={1.3}
          transparent
          opacity={idx === 2 ? 0.72 : 0.45}
        />
      ))}

      {splineControlSets.map((controlSet, idx) => (
        <group key={`pulses-${idx}`}>
          <DataPulse
            controlPoints={controlSet}
            speed={idx === 2 ? 0.34 : 0.24}
            offset={0.0}
            color={idx === 2 ? '#FF5500' : '#00E5FF'}
          />
          <DataPulse
            controlPoints={controlSet}
            speed={idx === 2 ? 0.34 : 0.24}
            offset={0.5}
            color={idx === 2 ? '#FF8844' : '#7DD3FC'}
          />
        </group>
      ))}
    </group>
  );
}
