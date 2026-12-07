import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Edges, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { formatDateLabel, formatTime, getLocalDateString } from '../../lib/dateUtils';
import { getTaskOrbitGroup, useTaskStore } from '../../store/useTaskStore';
import type { Task, TaskOrbitGroup } from '../../types/task';

interface OrbitPriorityRingProps {
  wireframeMode?: boolean;
}

const GROUP_CONFIG: Record<
  TaskOrbitGroup,
  { radius: number; y: number; color: string; speed: number; label: string }
> = {
  rolled: {
    radius: 2.8,
    y: 0.55,
    color: '#FF5500',
    speed: 0.24,
    label: 'ROLLED / URGENT',
  },
  today: {
    radius: 3.9,
    y: 0.0,
    color: '#00E5FF',
    speed: 0.16,
    label: 'TODAY',
  },
  upcoming: {
    radius: 5.0,
    y: -0.45,
    color: '#7DD3FC',
    speed: 0.11,
    label: 'UPCOMING',
  },
  completed: {
    radius: 6.0,
    y: -0.9,
    color: '#2DD4BF',
    speed: 0.07,
    label: 'COMPLETED',
  },
};

interface TaskMonolithProps {
  task: Task;
  group: TaskOrbitGroup;
  angle: number;
  wireframeMode: boolean;
}

function TaskMonolith({ task, group, angle, wireframeMode }: TaskMonolithProps) {
  const meshRef = useRef<THREE.Group>(null);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);
  const hoveredTaskId = useTaskStore((s) => s.hoveredTaskId);
  const selectTask = useTaskStore((s) => s.selectTask);
  const hoverTask = useTaskStore((s) => s.hoverTask);
  const toggleTask = useTaskStore((s) => s.toggleTask);

  const cfg = GROUP_CONFIG[group];
  const isSelected = selectedTaskId === task.id;
  const isHovered = hoveredTaskId === task.id;
  const isCompleted = task.completed === 1;

  const targetScale = isSelected ? 1.28 : isHovered ? 1.18 : 1;

  useFrame((state, delta) => {
    const node = meshRef.current;
    if (!node) return;
    const t = state.clock.elapsedTime;
    const liveAngle = angle + t * cfg.speed * 0.45;
    const bob = Math.sin(t * 1.4 + angle) * 0.08;

    node.position.set(
      Math.cos(liveAngle) * cfg.radius,
      cfg.y + bob,
      Math.sin(liveAngle) * cfg.radius
    );
    node.lookAt(0, cfg.y + bob, 0);

    const s = THREE.MathUtils.lerp(node.scale.x, targetScale, Math.min(1, delta * 10));
    node.scale.setScalar(s);
  });

  const accentColor = cfg.color;
  const linePoints = useMemo<[number, number, number][]>(
    () => [
      [0, 0, 0],
      [0, 0, cfg.radius * 0.35],
    ],
    [cfg.radius]
  );

  return (
    <group
      ref={meshRef}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        hoverTask(task.id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (hoveredTaskId === task.id) hoverTask(null);
        document.body.style.cursor = 'auto';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        selectTask(isSelected ? null : task.id);
      }}
      onDoubleClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        toggleTask(task.id);
      }}
    >
      {/* Main Monolith Body */}
      <mesh castShadow={!wireframeMode} receiveShadow={!wireframeMode}>
        <boxGeometry args={[0.62, 0.96, 0.16]} />
        {wireframeMode ? (
          <meshBasicMaterial
            color={accentColor}
            wireframe
            transparent
            opacity={isCompleted ? 0.35 : 0.85}
          />
        ) : (
          <meshPhysicalMaterial
            color={isCompleted ? '#091518' : '#0B090E'}
            emissive={accentColor}
            emissiveIntensity={isSelected || isHovered ? 0.42 : isCompleted ? 0.06 : 0.16}
            metalness={0.82}
            roughness={0.22}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
            transparent
            opacity={isCompleted ? 0.58 : 0.94}
          />
        )}
        <Edges
          scale={1.01}
          threshold={15}
          color={isSelected || isHovered ? '#FFFFFF' : accentColor}
        />
      </mesh>

      {/* Priority Core Strip */}
      <mesh position={[0, 0.34, 0.09]}>
        <boxGeometry args={[0.42, 0.06, 0.03]} />
        <meshBasicMaterial color={accentColor} />
      </mesh>

      {/* Schematic / Orbital Tether Stub */}
      <Line
        points={linePoints}
        color={accentColor}
        lineWidth={wireframeMode ? 1.2 : 0.8}
        transparent
        opacity={isSelected || isHovered ? 0.85 : 0.25}
      />

      {/* Hover / Selected Floating Spatial Tag */}
      {(isHovered || isSelected) && (
        <Html position={[0, 0.78, 0]} center distanceFactor={8} style={{ pointerEvents: 'none' }}>
          <div className="obsidian-glass font-mono-telemetry min-w-[170px] max-w-[220px] rounded-xl border border-white/15 px-3 py-2 text-left shadow-xl">
            <div
              className="text-[9px] font-semibold uppercase tracking-wider"
              style={{ color: accentColor }}
            >
              {cfg.label}
              {task.rolled_over === 1 ? ` · ROLLED ${task.rollover_count}x` : ''}
            </div>
            <div className="mt-0.5 truncate text-[11px] font-semibold text-zinc-100">
              {task.title}
            </div>
            <div className="mt-0.5 text-[9px] text-zinc-400">
              {task.due_date
                ? `${formatDateLabel(task.due_date)}${task.due_time ? ` @ ${formatTime(task.due_time)}` : ''}`
                : 'No deadline'}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

export function OrbitPriorityRing({ wireframeMode = false }: OrbitPriorityRingProps) {
  const tasks = useTaskStore((s) => s.tasks);
  const coreRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  const todayStr = getLocalDateString();

  const groupedTasks = useMemo(() => {
    const groups: Record<TaskOrbitGroup, Task[]> = {
      rolled: [],
      today: [],
      upcoming: [],
      completed: [],
    };
    tasks.forEach((task) => {
      const g = getTaskOrbitGroup(task, todayStr);
      groups[g].push(task);
    });
    return groups;
  }, [tasks, todayStr]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.38;
      coreRef.current.rotation.x = Math.sin(t * 0.4) * 0.14;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.22;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.34;
    }
  });

  const orbitRingSegments = useMemo(() => {
    return (Object.keys(GROUP_CONFIG) as TaskOrbitGroup[]).map((groupKey) => {
      const cfg = GROUP_CONFIG[groupKey];
      const pts: [number, number, number][] = [];
      const segments = 72;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        pts.push([Math.cos(theta) * cfg.radius, cfg.y, Math.sin(theta) * cfg.radius]);
      }
      return { key: groupKey, points: pts, color: cfg.color };
    });
  }, []);

  return (
    <group>
      {/* Central Glowing Chronometer Core */}
      <group ref={coreRef}>
        <mesh>
          <icosahedronGeometry args={[0.85, wireframeMode ? 1 : 0]} />
          {wireframeMode ? (
            <meshBasicMaterial color="#00E5FF" wireframe />
          ) : (
            <meshPhysicalMaterial
              color="#081218"
              emissive="#00E5FF"
              emissiveIntensity={0.65}
              metalness={0.9}
              roughness={0.12}
              clearcoat={1}
            />
          )}
          <Edges color="#00E5FF" />
        </mesh>

        {/* Inner Chronometer Core Amber Nucleus */}
        <mesh>
          <octahedronGeometry args={[0.45, 0]} />
          <meshBasicMaterial color="#FF5500" wireframe={wireframeMode} />
        </mesh>
      </group>

      {/* Precision Chronometer Rings */}
      <mesh ref={outerRingRef} rotation={[Math.PI / 2.2, 0.2, 0]}>
        <torusGeometry args={[1.65, 0.025, 12, 96]} />
        <meshBasicMaterial color="#00E5FF" wireframe={wireframeMode} transparent opacity={0.85} />
      </mesh>

      <mesh ref={innerRingRef} rotation={[Math.PI / 2.6, -0.35, 0]}>
        <torusGeometry args={[1.3, 0.028, 12, 84]} />
        <meshBasicMaterial color="#FF5500" wireframe={wireframeMode} transparent opacity={0.9} />
      </mesh>

      {/* Orbital Track Rings */}
      {orbitRingSegments.map((ring) => (
        <Line
          key={ring.key}
          points={ring.points}
          color={ring.color}
          lineWidth={wireframeMode ? 1.2 : 0.9}
          transparent
          opacity={wireframeMode ? 0.55 : 0.28}
        />
      ))}

      {/* Task Monoliths per Group */}
      {(Object.keys(groupedTasks) as TaskOrbitGroup[]).map((groupKey) => {
        const list = groupedTasks[groupKey];
        const count = Math.max(list.length, 1);
        const phaseOffset =
          groupKey === 'rolled' ? 0 : groupKey === 'today' ? 0.6 : groupKey === 'upcoming' ? 1.2 : 1.9;

        return list.map((task, idx) => {
          const angle = phaseOffset + (idx / count) * Math.PI * 2;
          return (
            <TaskMonolith
              key={task.id}
              task={task}
              group={groupKey}
              angle={angle}
              wireframeMode={wireframeMode}
            />
          );
        });
      })}
    </group>
  );
}
