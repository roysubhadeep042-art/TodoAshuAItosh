import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  AdaptiveDpr,
  Grid,
  OrbitControls,
  PerformanceMonitor,
  Sparkles,
} from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useTaskStore } from '../../store/useTaskStore';
import { BlueprintTelemetryHud } from './BlueprintTelemetryHud';
import { OrbitPriorityRing } from './OrbitPriorityRing';
import { RolloverPipeline3D } from './RolloverPipeline3D';
import { RolloverTelemetryOverlay } from './RolloverTelemetryOverlay';

function TelemetrySampler() {
  const { gl } = useThree();
  const setTelemetry = useTaskStore((s) => s.setTelemetry);
  const frameCount = useRef(0);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    frameCount.current += 1;
    elapsed.current += delta;

    if (elapsed.current >= 0.35) {
      const fps = Math.min(144, Math.round(frameCount.current / elapsed.current));
      setTelemetry({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        dpr: gl.getPixelRatio(),
      });
      frameCount.current = 0;
      elapsed.current = 0;
    }
  });

  return null;
}

function CameraRig() {
  const viewMode = useTaskStore((s) => s.viewMode);
  const activeTier = useTaskStore((s) => s.activeRolloverTier);
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 3.8, 9.2));

  useEffect(() => {
    if (viewMode === 'orbit') {
      targetPos.current.set(0, 3.8, 9.4);
    } else if (viewMode === 'rollover') {
      const yOffset = activeTier === 1 ? 2.4 : activeTier === 2 ? 0.3 : -1.8;
      targetPos.current.set(4.6, yOffset, 7.6);
    } else if (viewMode === 'blueprint') {
      targetPos.current.set(5.2, 4.6, 8.8);
    }
  }, [viewMode, activeTier]);

  useFrame((_, delta) => {
    camera.position.lerp(targetPos.current, Math.min(1, delta * 3.2));
  });

  return null;
}

export function SpatialViewport() {
  const viewMode = useTaskStore((s) => s.viewMode);
  const perfTier = useTaskStore((s) => s.telemetry.perfTier);
  const setTelemetry = useTaskStore((s) => s.setTelemetry);
  const selectTask = useTaskStore((s) => s.selectTask);

  const isBlueprint = viewMode === 'blueprint';
  const isRollover = viewMode === 'rollover';
  const isOrbit = viewMode === 'orbit';

  return (
    <div className="relative h-[calc(100vh-140px)] min-h-[500px] w-full overflow-hidden">
      {/* Mode Badge Legend */}
      <div className="pointer-events-none fixed top-36 right-4 z-30 hidden flex-col items-end gap-1.5 sm:right-6 md:flex">
        <div className="obsidian-glass font-mono-telemetry rounded-xl border border-white/10 px-3 py-1.5 text-[10px] text-zinc-300">
          {isOrbit && 'ORBIT RING · DRAG TO INSPECT · CLICK NODE TO EDIT'}
          {isRollover && 'ROLLOVER PIPELINE · CLICK TIER TO FOCUS'}
          {isBlueprint && 'TACTICAL WIREFRAME · CONSTRAINED ORBIT'}
        </div>
      </div>

      {/* Mode-Specific HUD Overlays */}
      {isRollover && <RolloverTelemetryOverlay />}
      {isBlueprint && <BlueprintTelemetryHud />}

      <Canvas
        shadows={false}
        dpr={[1, 2]}
        camera={{ position: [0, 3.8, 9.4], fov: 46, near: 0.1, far: 100 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => selectTask(null)}
      >
        <color attach="background" args={['#040202']} />
        <fog attach="fog" args={['#040202', 14, 28]} />

        <AdaptiveDpr pixelated />
        <PerformanceMonitor
          onIncline={() => setTelemetry({ perfTier: 'high' })}
          onDecline={() => setTelemetry({ perfTier: 'low' })}
          onFallback={() => setTelemetry({ perfTier: 'low' })}
        />

        <TelemetrySampler />
        <CameraRig />

        {/* Lighting */}
        <ambientLight intensity={isBlueprint ? 0.45 : 0.65} />
        <pointLight position={[6, 8, 6]} intensity={28} color="#00E5FF" distance={26} />
        <pointLight position={[-6, -5, -4]} intensity={24} color="#FF5500" distance={24} />
        <directionalLight position={[0, 10, 4]} intensity={1.1} color="#ffffff" />

        {/* Atmospheric Dust */}
        {!isBlueprint && perfTier !== 'low' && (
          <Sparkles
            count={48}
            scale={[14, 8, 14]}
            size={1.4}
            speed={0.25}
            opacity={0.4}
            color="#00E5FF"
          />
        )}

        {/* Active 3D Spatial Scene */}
        {isOrbit && <OrbitPriorityRing wireframeMode={false} />}
        {isRollover && <RolloverPipeline3D />}
        {isBlueprint && (
          <>
            <OrbitPriorityRing wireframeMode />
            <Grid
              position={[0, -2.2, 0]}
              args={[22, 22]}
              cellSize={0.75}
              cellThickness={0.6}
              cellColor="#0c4a58"
              sectionSize={3}
              sectionThickness={1}
              sectionColor="#00E5FF"
              fadeDistance={20}
              fadeStrength={1.5}
              infiniteGrid
            />
          </>
        )}

        {/* Constrained Orbit Controls */}
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={4.5}
          maxDistance={15}
          minPolarAngle={Math.PI * 0.16}
          maxPolarAngle={Math.PI * 0.8}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.68}
        />

        {/* Subtle Selective Postprocessing Bloom on high/balanced tier */}
        {perfTier !== 'low' && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={isBlueprint ? 0.55 : 0.42}
              luminanceThreshold={0.45}
              luminanceSmoothing={0.3}
              mipmapBlur
            />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
