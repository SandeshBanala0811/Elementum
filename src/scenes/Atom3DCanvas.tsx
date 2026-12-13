import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as THREE from 'three';
import type { ElementData, MatterPhase } from '../data/types';
import { getCategoryPalette } from '../data/categories';
import { parseElectronConfiguration } from '../utils/physics';
import { detectSoftwareWebGL, isWebGLAvailable } from './webglGuard';
import { useAdaptiveQuality, useTabVisible } from '../hooks/usePerformanceHooks';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface Atom3DCanvasProps {
  element: ElementData;
  atomViewMode: 'bohr' | 'orbitals';
  temperatureK: number;
  phase: MatterPhase;
  colorblindSafe: boolean;
  reducedMotion: boolean;
}

interface HeroSignature {
  protonHex?: string;
  electronEmissive?: string;
  lightColor?: string;
  metalness?: number;
  roughness?: number;
  coreGlow?: number;
}

function getHeroSignature(atomicNumber: number, fallbackAccent: string): HeroSignature {
  switch (atomicNumber) {
    case 79: // Gold: warm relativistic 24k luster
      return {
        protonHex: '#E8BC58',
        electronEmissive: '#F5D57A',
        lightColor: '#FFE8A6',
        metalness: 0.45,
        roughness: 0.24,
        coreGlow: 1.5,
      };
    case 80: // Mercury: cool liquid silver chrome sheen
      return {
        protonHex: '#B8C9D9',
        electronEmissive: '#9CD4E8',
        lightColor: '#CDE4F5',
        metalness: 0.55,
        roughness: 0.16,
        coreGlow: 1.2,
      };
    case 29: // Copper: warm rose-bronze
      return {
        protonHex: '#D9865B',
        electronEmissive: '#EBA47C',
        lightColor: '#FFD3B6',
        metalness: 0.42,
        roughness: 0.26,
        coreGlow: 1.3,
      };
    case 47: // Silver: mirror-bright specular silver
      return {
        protonHex: '#DCE5F0',
        electronEmissive: '#C4DCF0',
        lightColor: '#EFF6FF',
        metalness: 0.52,
        roughness: 0.18,
        coreGlow: 1.25,
      };
    case 92: // Uranium: subtle emerald actinide aura
      return {
        protonHex: '#63B88C',
        electronEmissive: '#7CE3A6',
        lightColor: '#8DF2B5',
        metalness: 0.22,
        roughness: 0.36,
        coreGlow: 1.7,
      };
    case 2: // Helium: sunlit solar plasma gold
      return {
        protonHex: '#D8B2E8',
        electronEmissive: '#F2D07A',
        lightColor: '#FDE6A4',
        metalness: 0.18,
        roughness: 0.34,
        coreGlow: 1.4,
      };
    default:
      return {
        protonHex: fallbackAccent,
        electronEmissive: fallbackAccent,
        lightColor: fallbackAccent,
        metalness: 0.18,
        roughness: 0.42,
        coreGlow: 1.1,
      };
  }
}

function StudioEnvironment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function AtomCoreAndShells({
  element,
  atomViewMode,
  temperatureK,
  phase,
  colorblindSafe,
  reducedMotion,
  paused,
  qualityTier,
}: Atom3DCanvasProps & { paused: boolean; qualityTier: 'high' | 'balanced' }) {
  const palette = useMemo(
    () => getCategoryPalette(element.category, colorblindSafe),
    [element.category, colorblindSafe]
  );

  const hero = useMemo(
    () => getHeroSignature(element.atomicNumber, palette.accent),
    [element.atomicNumber, palette.accent]
  );

  const nucleusRef = useRef<THREE.InstancedMesh>(null);
  const electronsRef = useRef<THREE.InstancedMesh>(null);
  const orbitalCloudRef = useRef<THREE.InstancedMesh>(null);
  const phaseParticlesRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const elapsedRef = useRef(0);
  const prevPhaseRef = useRef<MatterPhase>(phase);
  const transitionBurstRef = useRef(0);
  const { invalidate } = useThree();
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  // Trigger brief expansion ripple when crossing Solid <-> Liquid <-> Gas thresholds
  useEffect(() => {
    if (prevPhaseRef.current !== phase && !reducedMotion) {
      transitionBurstRef.current = 1;
      prevPhaseRef.current = phase;
    } else {
      prevPhaseRef.current = phase;
    }
  }, [phase, reducedMotion]);

  // Nucleon count (protons + estimated neutrons from rounded atomic mass)
  const nucleonData = useMemo(() => {
    const protons = element.atomicNumber;
    const massNum = Math.round(element.atomicMass ?? element.massNumberFallback ?? protons * 2.4);
    const neutrons = Math.max(0, massNum - protons);
    const total = protons + neutrons;
    const maxSpheres = qualityTier === 'balanced' ? 100 : 140;
    const renderCount = Math.min(total, maxSpheres);
    const nucleonRadius = total === 1 ? 0.3 : Math.max(0.085, 0.21 - total * 0.0005);
    const clusterRadius = total === 1 ? 0 : 0.14 + Math.cbrt(total) * 0.11;

    const items: Array<{ x: number; y: number; z: number; isProton: boolean }> = [];
    for (let i = 0; i < renderCount; i++) {
      const u = (i + 0.5) / renderCount;
      const phi = i * 2.3999632;
      const cosT = 1 - 2 * u;
      const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
      const radialScale = renderCount === 1 ? 0 : Math.cbrt(((i * 37) % renderCount) / renderCount) * clusterRadius;
      items.push({
        x: radialScale * sinT * Math.cos(phi),
        y: radialScale * sinT * Math.sin(phi),
        z: radialScale * cosT,
        isProton: i / renderCount < protons / Math.max(1, total),
      });
    }
    return { items, nucleonRadius, renderCount };
  }, [element, qualityTier]);

  useEffect(() => {
    const mesh = nucleusRef.current;
    if (!mesh) return;
    const protonColor = new THREE.Color(hero.protonHex ?? palette.accent);
    const neutronColor = new THREE.Color('#3E485E');
    nucleonData.items.forEach((n, idx) => {
      _dummy.position.set(n.x, n.y, n.z);
      _dummy.scale.setScalar(nucleonData.nucleonRadius);
      _dummy.updateMatrix();
      mesh.setMatrixAt(idx, _dummy.matrix);
      mesh.setColorAt(idx, n.isProton ? protonColor : neutronColor);
    });
    mesh.count = nucleonData.renderCount;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [nucleonData, hero.protonHex, palette.accent, invalidate]);

  // Bohr electrons metadata
  const shellSpecs = useMemo(() => {
    const count = element.shells.length;
    const baseR = 1.25;
    const stepR = count > 5 ? 0.44 : 0.54;
    const specs: Array<{
      radius: number;
      tiltX: number;
      tiltZ: number;
      electrons: number;
      speed: number;
    }> = [];
    element.shells.forEach((elCount, idx) => {
      specs.push({
        radius: baseR + idx * stepR,
        tiltX: ((idx % 3) - 1) * 0.28 + 0.32,
        tiltZ: ((idx % 2) * 2 - 1) * 0.22,
        electrons: elCount,
        speed: 1.45 / (1 + idx * 0.48),
      });
    });
    return specs;
  }, [element.shells]);

  const electronList = useMemo(() => {
    const list: Array<{
      shellIdx: number;
      radius: number;
      tiltX: number;
      tiltZ: number;
      baseAngle: number;
      speed: number;
    }> = [];
    shellSpecs.forEach((shell, sIdx) => {
      for (let k = 0; k < shell.electrons; k++) {
        list.push({
          shellIdx: sIdx,
          radius: shell.radius,
          tiltX: shell.tiltX,
          tiltZ: shell.tiltZ,
          baseAngle: (k / shell.electrons) * Math.PI * 2,
          speed: shell.speed,
        });
      }
    });
    return list;
  }, [shellSpecs]);

  // Orbital cloud sampling (s, p, d, f) based on real parsed configuration
  const orbitalCloudPoints = useMemo(() => {
    const subshells = parseElectronConfiguration(element.electronConfiguration);
    const maxN = Math.max(...subshells.map((s) => s.n), 1);
    const active = subshells.filter((s) => s.n >= Math.max(1, maxN - 2));
    const totalPoints = qualityTier === 'balanced' ? 320 : 480;
    const pts: Array<{ x: number; y: number; z: number; scale: number; color: string }> = [];

    const totalElectronsActive = active.reduce((acc, s) => acc + s.electrons, 0) || 1;
    let cursor = 0;

    for (const sub of active) {
      const share = Math.max(20, Math.round((sub.electrons / totalElectronsActive) * totalPoints));
      const rBase = 0.85 + sub.n * 0.42;
      const colorHex =
        sub.subshell === 's'
          ? '#9ED9EA'
          : sub.subshell === 'p'
          ? '#6CB8CC'
          : sub.subshell === 'd'
          ? '#E2B857'
          : '#C48A9E';

      for (let i = 0; i < share && pts.length < totalPoints; i++) {
        cursor++;
        const u = (cursor * 0.6180339887) % 1;
        const v = (cursor * 0.3819660113) % 1;
        const theta = Math.acos(1 - 2 * u);
        const phi = v * Math.PI * 2;

        let lobeAmp = 1;
        if (sub.subshell === 'p') {
          const axis = i % 3;
          const dir =
            axis === 0
              ? Math.sin(theta) * Math.cos(phi)
              : axis === 1
              ? Math.sin(theta) * Math.sin(phi)
              : Math.cos(theta);
          lobeAmp = Math.abs(dir) * 1.45;
        } else if (sub.subshell === 'd') {
          const clover = Math.sin(theta) * Math.sin(theta) * Math.sin(2 * phi);
          const dz2 = Math.abs(3 * Math.cos(theta) * Math.cos(theta) - 1) * 0.65;
          lobeAmp = (i % 5 === 0 ? dz2 : Math.abs(clover) * 1.65) + 0.15;
        } else if (sub.subshell === 'f') {
          const oct = Math.sin(theta) * Math.sin(theta) * Math.sin(theta) * Math.cos(3 * phi);
          lobeAmp = Math.abs(oct) * 1.85 + 0.15;
        }

        const r = rBase * (0.45 + 0.55 * Math.pow((i % 13) / 13, 0.6)) * lobeAmp;
        pts.push({
          x: r * Math.sin(theta) * Math.cos(phi),
          y: r * Math.cos(theta),
          z: r * Math.sin(theta) * Math.sin(phi),
          scale: 0.032 + lobeAmp * 0.014,
          color: colorHex,
        });
      }
    }
    return pts;
  }, [element.electronConfiguration, qualityTier]);

  useEffect(() => {
    const mesh = orbitalCloudRef.current;
    if (!mesh) return;
    for (let i = 0; i < orbitalCloudPoints.length; i++) {
      const p = orbitalCloudPoints[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      _color.set(p.color);
      mesh.setColorAt(i, _color);
    }
    mesh.count = orbitalCloudPoints.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [orbitalCloudPoints, atomViewMode, invalidate]);

  // Phase indicator particles (64 instanced atoms showing Solid lattice / Liquid flow / Gas dispersion)
  const phaseParticleCount = 64;
  useEffect(() => {
    const mesh = phaseParticlesRef.current;
    if (!mesh) return;
    _color.set(hero.protonHex ?? palette.accent);
    for (let i = 0; i < phaseParticleCount; i++) {
      mesh.setColorAt(i, _color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    invalidate();
  }, [hero.protonHex, palette.accent, invalidate]);

  // Place Bohr electrons initially
  useEffect(() => {
    const mesh = electronsRef.current;
    if (!mesh) return;
    for (let i = 0; i < electronList.length; i++) {
      const e = electronList[i];
      const lx = Math.cos(e.baseAngle) * e.radius;
      const lz = Math.sin(e.baseAngle) * e.radius;
      const vec = new THREE.Vector3(lx, 0, lz).applyEuler(new THREE.Euler(e.tiltX, 0, e.tiltZ));
      _dummy.position.copy(vec);
      _dummy.scale.setScalar(0.068);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.count = electronList.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [electronList, atomViewMode, invalidate]);

  const _euler = useMemo(() => new THREE.Euler(), []);
  const _vec = useMemo(() => new THREE.Vector3(), []);

  const updateDynamicPositions = (elapsed: number) => {
    if (atomViewMode === 'bohr' && electronsRef.current) {
      const mesh = electronsRef.current;
      for (let i = 0; i < electronList.length; i++) {
        const e = electronList[i];
        const angle = e.baseAngle + elapsed * e.speed;
        _vec.set(Math.cos(angle) * e.radius, 0, Math.sin(angle) * e.radius);
        _euler.set(e.tiltX, 0, e.tiltZ);
        _vec.applyEuler(_euler);
        _dummy.position.copy(_vec);
        _dummy.scale.setScalar(0.068);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    if (phaseParticlesRef.current) {
      const pMesh = phaseParticlesRef.current;
      const thermalNorm = Math.min(1, temperatureK / 6000);
      const maxShellRadius = shellSpecs[shellSpecs.length - 1]?.radius ?? 2;
      const clusterX = -Math.min(2.6, maxShellRadius * 0.85);
      const clusterY = -Math.min(1.5, maxShellRadius * 0.48);
      const burstScale = 1 + transitionBurstRef.current * 0.55;

      for (let i = 0; i < phaseParticleCount; i++) {
        const ix = i % 4;
        const iy = Math.floor(i / 4) % 4;
        const iz = Math.floor(i / 16);

        if (phase === 'Solid') {
          const jitter = (0.015 + thermalNorm * 0.08) * Math.sin(elapsed * (6 + thermalNorm * 12) + i * 1.7);
          const x = clusterX + (ix - 1.5) * 0.22 * burstScale + jitter;
          const y = clusterY + (iy - 1.5) * 0.22 * burstScale + jitter * 0.7;
          const z = (iz - 1.5) * 0.22 * burstScale;
          _dummy.position.set(x, y, z);
          _dummy.scale.setScalar(0.046 * (1 + transitionBurstRef.current * 0.25));
        } else if (phase === 'Liquid') {
          const ang = elapsed * (0.9 + thermalNorm * 1.2) + i * 0.42;
          const r = (0.26 + (i % 5) * 0.1) * burstScale;
          const x = clusterX + Math.cos(ang) * r;
          const y = clusterY + Math.sin(ang * 1.3 + i) * 0.16 * burstScale;
          const z = Math.sin(ang) * r;
          _dummy.position.set(x, y, z);
          _dummy.scale.setScalar(0.044 * (1 + transitionBurstRef.current * 0.28));
        } else if (phase === 'Gas') {
          const speed = 0.6 + thermalNorm * 2.2;
          const ang = elapsed * speed + i * 1.13;
          const r = (0.42 + ((i * 0.37) % 1) * 0.68) * burstScale;
          const x = clusterX + Math.cos(ang) * r;
          const y = clusterY + Math.sin(ang * 1.4 + i) * 0.58 * burstScale;
          const z = Math.sin(ang * 0.8) * r;
          _dummy.position.set(x, y, z);
          _dummy.scale.setScalar(0.036 * (1 + transitionBurstRef.current * 0.3));
        } else {
          const ang = elapsed * 0.3 + i * 0.5;
          _dummy.position.set(
            clusterX + Math.cos(ang) * 0.32,
            clusterY + Math.sin(ang) * 0.1,
            Math.sin(ang) * 0.32
          );
          _dummy.scale.setScalar(0.03);
        }

        _dummy.updateMatrix();
        pMesh.setMatrixAt(i, _dummy.matrix);
      }
      pMesh.instanceMatrix.needsUpdate = true;
    }
  };

  useEffect(() => {
    updateDynamicPositions(elapsedRef.current);
    invalidate();
  });

  useFrame((_, delta) => {
    if (reducedMotion || isSoftwareGl || paused) return;
    const clampedDelta = Math.min(delta, 0.05);
    elapsedRef.current += clampedDelta;
    if (transitionBurstRef.current > 0.001) {
      transitionBurstRef.current = Math.max(0, transitionBurstRef.current - clampedDelta * 2.4);
    }
    updateDynamicPositions(elapsedRef.current);
    if (groupRef.current && atomViewMode === 'orbitals') {
      groupRef.current.rotation.y += clampedDelta * 0.16;
    }
  });

  useEffect(() => {
    if (!isSoftwareGl || reducedMotion || paused) return;
    let tick = 0;
    const id = window.setInterval(() => {
      tick += 0.12;
      if (transitionBurstRef.current > 0.001) {
        transitionBurstRef.current = Math.max(0, transitionBurstRef.current - 0.2);
      }
      updateDynamicPositions(tick);
      invalidate();
    }, 120);
    return () => window.clearInterval(id);
  });

  const maxRadius = shellSpecs[shellSpecs.length - 1]?.radius ?? 2.2;

  return (
    <>
      <StudioEnvironment />
      <ambientLight intensity={0.36} />
      <directionalLight position={[5, 6, 5]} intensity={1.75} color="#FFF4DF" />
      <directionalLight position={[-5, -4, -3]} intensity={0.75} color="#7CB8D8" />
      <pointLight
        position={[0, 0, 0]}
        intensity={hero.coreGlow ?? 1.1}
        color={hero.lightColor ?? palette.accent}
        distance={7.5}
      />

      <group ref={groupRef}>
        {/* Nucleus InstancedMesh */}
        <instancedMesh
          ref={nucleusRef}
          args={[undefined, undefined, nucleonData.renderCount]}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 16, 16]} />
          <meshStandardMaterial
            roughness={hero.roughness ?? 0.42}
            metalness={hero.metalness ?? 0.18}
          />
        </instancedMesh>

        {/* Bohr Rings & Electrons */}
        {atomViewMode === 'bohr' && (
          <>
            {shellSpecs.map((shell, idx) => (
              <mesh
                key={idx}
                rotation={[Math.PI / 2 + shell.tiltX, 0, shell.tiltZ]}
              >
                <torusGeometry args={[shell.radius, 0.011, 10, 96]} />
                <meshBasicMaterial
                  color={hero.protonHex ?? palette.accent}
                  transparent
                  opacity={0.3}
                />
              </mesh>
            ))}

            <instancedMesh
              ref={electronsRef}
              args={[undefined, undefined, Math.max(1, electronList.length)]}
              frustumCulled={false}
            >
              <sphereGeometry args={[1, 14, 14]} />
              <meshStandardMaterial
                color="#F2F6FC"
                emissive={hero.electronEmissive ?? palette.accent}
                emissiveIntensity={1.55}
                roughness={0.15}
                metalness={0.2}
              />
            </instancedMesh>
          </>
        )}

        {/* s/p/d/f Orbital Probability Cloud */}
        {atomViewMode === 'orbitals' && (
          <instancedMesh
            ref={orbitalCloudRef}
            args={[undefined, undefined, 480]}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial
              transparent
              opacity={0.58}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </instancedMesh>
        )}
      </group>

      {/* Thermal Phase Micro-Cluster */}
      <instancedMesh
        ref={phaseParticlesRef}
        args={[undefined, undefined, phaseParticleCount]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial
          roughness={hero.roughness ?? 0.3}
          metalness={hero.metalness ?? 0.45}
        />
      </instancedMesh>

      <OrbitControls
        enablePan={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        minDistance={Math.max(2.6, maxRadius * 0.9)}
        maxDistance={Math.max(9.5, maxRadius * 3.1)}
        onChange={() => invalidate()}
      />
    </>
  );
}

export default function Atom3DCanvas(props: Atom3DCanvasProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglOk = useMemo(() => isWebGLAvailable(), []);
  const tabVisible = useTabVisible();
  const qualityTier = useAdaptiveQuality(tabVisible && !props.reducedMotion && !isSoftwareGl);

  if (!webglOk) {
    const palette = getCategoryPalette(props.element.category, props.colorblindSafe);
    return (
      <div className="w-full h-full flex items-center justify-center relative">
        <div
          className="w-40 h-40 rounded-full border flex items-center justify-center"
          style={{
            borderColor: palette.border,
            background: `radial-gradient(circle, ${palette.glow} 0%, rgba(5,7,13,0.9) 72%)`,
          }}
        >
          <span className="font-display text-4xl font-semibold text-white">
            {props.element.symbol}
          </span>
        </div>
      </div>
    );
  }

  const maxShell = props.element.shells.length;
  const camDist = 3.6 + maxShell * 0.85;

  return (
    <Canvas
      dpr={isSoftwareGl || qualityTier === 'balanced' ? 1 : [1, 2]}
      frameloop={!tabVisible || isSoftwareGl || props.reducedMotion ? 'demand' : 'always'}
      camera={{ position: [0, 1.3, camDist], fov: 44 }}
      gl={{
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      data-testid="atom-3d-canvas"
    >
      <AtomCoreAndShells
        {...props}
        paused={!tabVisible}
        qualityTier={qualityTier}
      />
    </Canvas>
  );
}
