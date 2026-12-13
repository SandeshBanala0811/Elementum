import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { detectSoftwareWebGL, isWebGLAvailable } from './webglGuard';
import { useTabVisible } from '../hooks/usePerformanceHooks';

const CLOUD_COUNT = 240;
const _dummy = new THREE.Object3D();

function HydrogenAtomScene({
  pullingBack,
  paused,
}: {
  pullingBack: boolean;
  paused: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const electronRef = useRef<THREE.Group>(null);
  const cloudRef = useRef<THREE.InstancedMesh>(null);
  const elapsedRef = useRef(0);
  const { camera, invalidate } = useThree();
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const cloudPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const u = (i + 0.5) / CLOUD_COUNT;
      const phi = i * 2.3999632;
      const cosTheta = 1 - 2 * ((i * 0.6180339) % 1);
      const sinTheta = Math.sqrt(Math.max(0, 1 - cosTheta * cosTheta));
      const r = 0.72 + Math.pow(u, 0.7) * 2.15;
      pts.push({
        x: r * sinTheta * Math.cos(phi),
        y: r * sinTheta * Math.sin(phi),
        z: r * cosTheta,
        s: 0.02 + (1 - u) * 0.024,
      });
    }
    return pts;
  }, []);

  useEffect(() => {
    const mesh = cloudRef.current;
    if (!mesh) return;
    for (let i = 0; i < CLOUD_COUNT; i++) {
      const p = cloudPoints[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [cloudPoints, invalidate]);

  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;
    if (electronRef.current) {
      const angle = t * 3.2;
      electronRef.current.position.set(
        Math.cos(angle) * 2.05,
        Math.sin(angle) * 0.55,
        Math.sin(angle) * 2.05
      );
    }
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * 0.36;
      groupRef.current.rotation.z = 0.24;
    }
    const targetZ = pullingBack ? 14.5 : 5.2;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.5, dt);
  });

  useEffect(() => {
    if (!isSoftwareGl || paused) return;
    const id = window.setInterval(() => invalidate(), 50);
    return () => window.clearInterval(id);
  }, [isSoftwareGl, paused, invalidate]);

  return (
    <group ref={groupRef}>
      {/* Proton core */}
      <mesh>
        <sphereGeometry args={[0.31, 32, 32]} />
        <meshBasicMaterial color="#9BE3F4" />
      </mesh>

      {/* Inner core rim glow */}
      <mesh>
        <sphereGeometry args={[0.42, 24, 24]} />
        <meshBasicMaterial
          color="#6CB8CC"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Outer aura halo */}
      <mesh>
        <sphereGeometry args={[0.72, 24, 24]} />
        <meshBasicMaterial
          color="#6CB8CC"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 1s Orbital ring */}
      <mesh rotation={[Math.PI / 2 - 0.26, 0, 0]}>
        <torusGeometry args={[2.05, 0.012, 12, 96]} />
        <meshBasicMaterial color="#8bd4e6" transparent opacity={0.42} />
      </mesh>

      {/* Single 1s electron + glow */}
      <group ref={electronRef} position={[2.05, 0, 0]}>
        <mesh>
          <sphereGeometry args={[0.092, 20, 20]} />
          <meshBasicMaterial color="#F4F8FC" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.2, 16, 16]} />
          <meshBasicMaterial
            color="#8bd4e6"
            transparent
            opacity={0.32}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Luminous 1s probability cloud */}
      <instancedMesh ref={cloudRef} args={[undefined, undefined, CLOUD_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial
          color="#7ECFE2"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}

export default function HydrogenIntroCanvas({ pullingBack }: { pullingBack: boolean }) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglOk = useMemo(() => isWebGLAvailable(), []);
  const tabVisible = useTabVisible();

  if (!webglOk) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-24 h-24 rounded-full bg-cyan-400/20 border border-cyan-300/40 shadow-[0_0_60px_rgba(108,184,204,0.35)]" />
      </div>
    );
  }

  return (
    <Canvas
      dpr={isSoftwareGl ? 1 : [1, 2]}
      frameloop={!tabVisible || isSoftwareGl ? 'demand' : 'always'}
      camera={{ position: [0, 0, 5.2], fov: 44 }}
      gl={{ antialias: !isSoftwareGl, alpha: true, powerPreference: 'high-performance' }}
    >
      <HydrogenAtomScene pullingBack={pullingBack} paused={!tabVisible} />
    </Canvas>
  );
}
