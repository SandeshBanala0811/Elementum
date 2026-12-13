import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { detectSoftwareWebGL, isWebGLAvailable } from './webglGuard';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useAdaptiveQuality, useTabVisible } from '../hooks/usePerformanceHooks';
import { useElementumStore } from '../store/useElementumStore';

const PARTICLE_COUNT = 180;
const _dummy = new THREE.Object3D();

function StarMotes({
  pointerRef,
  isSoftwareGl,
  reducedMotion,
  activeCount,
  paused,
}: {
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  activeCount: number;
  paused: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const elapsedRef = useRef(0);
  const { invalidate } = useThree();

  const seeds = useMemo(() => {
    const arr: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      speed: number;
      phase: number;
    }> = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = (i + 0.5) / PARTICLE_COUNT;
      const angle = i * 2.3999632;
      const r = 4 + Math.sqrt(t) * 16;
      arr.push({
        x: Math.cos(angle) * r * 1.45,
        y: Math.sin(angle) * r * 0.85,
        z: -4 - (i % 12) * 1.1,
        scale: 0.02 + (i % 5) * 0.008,
        speed: 0.15 + (i % 7) * 0.04,
        phase: i * 0.7,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const color = new THREE.Color();
    for (let i = 0; i < activeCount; i++) {
      const s = seeds[i];
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      color.setHSL(0.58 + (i % 5) * 0.04, 0.25, 0.72);
      mesh.setColorAt(i, color);
    }
    mesh.count = activeCount;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [seeds, activeCount, invalidate]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || reducedMotion || isSoftwareGl || paused) return;
    elapsedRef.current += Math.min(delta, 0.05);
    const t = elapsedRef.current;
    const px = pointerRef.current.x * 0.8;
    const py = pointerRef.current.y * 0.5;
    for (let i = 0; i < activeCount; i++) {
      const s = seeds[i];
      const dx = Math.sin(t * s.speed + s.phase) * 0.18 + px * (1 + s.z * 0.04);
      const dy = Math.cos(t * s.speed * 0.8 + s.phase) * 0.14 + py * (1 + s.z * 0.04);
      _dummy.position.set(s.x + dx, s.y + dy, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial transparent opacity={0.42} depthWrite={false} />
    </instancedMesh>
  );
}

export default function CosmicBackgroundCanvas() {
  const pointerRef = useRef({ x: 0, y: 0 });
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglOk = useMemo(() => isWebGLAvailable(), []);
  const reducedMotion = useReducedMotion();
  const tabVisible = useTabVisible();
  const detailOpen = useElementumStore((s) => s.selectedElementNumber !== null);
  const introStage = useElementumStore((s) => s.introStage);
  const paused = !tabVisible || detailOpen || introStage === 'hydrogen';
  const qualityTier = useAdaptiveQuality(!paused && !reducedMotion && !isSoftwareGl);

  useEffect(() => {
    if (paused) return;
    const onMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerRef.current.y = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [paused]);

  if (!webglOk) return null;

  const activeCount = qualityTier === 'balanced' ? 100 : PARTICLE_COUNT;

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none"
      aria-hidden="true"
      data-testid="cosmic-background-canvas"
    >
      <Canvas
        dpr={isSoftwareGl ? 1 : qualityTier === 'balanced' ? 1 : [1, 1.5]}
        frameloop={paused || isSoftwareGl || reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 0, 12], fov: 50 }}
        gl={{
          antialias: false,
          alpha: true,
          powerPreference: 'low-power',
        }}
      >
        <StarMotes
          pointerRef={pointerRef}
          isSoftwareGl={isSoftwareGl}
          reducedMotion={reducedMotion}
          activeCount={activeCount}
          paused={paused}
        />
      </Canvas>
    </div>
  );
}
