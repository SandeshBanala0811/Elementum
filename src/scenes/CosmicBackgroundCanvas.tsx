import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useElementumStore } from '../store/useElementumStore';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTabVisible } from '../hooks/usePerformanceHooks';
import { detectSoftwareWebGL, isWebGLAvailable } from './webglGuard';

/**
 * Subtle deep-space particle observatory backdrop with soft volumetric glow,
 * gentle lens vignette, and cursor-reactive parallax after intro settles.
 */
export default function CosmicBackgroundCanvas() {
  const mountRef = useRef<HTMLDivElement>(null);
  const introStage = useElementumStore((s) => s.introStage);
  const selectedElementNumber = useElementumStore(
    (s) => s.selectedElementNumber
  );
  const reducedMotion = useReducedMotion();
  const tabVisible = useTabVisible();
  const [webglOk] = useState(() => isWebGLAvailable());

  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pausedRef = useRef(false);
  const settledRef = useRef(introStage === 'settled');

  const paused = !tabVisible || selectedElementNumber !== null;

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    settledRef.current = introStage === 'settled';
  }, [introStage]);

  useEffect(() => {
    if (
      introStage !== 'settled' ||
      reducedMotion ||
      typeof window === 'undefined' ||
      !window.matchMedia?.('(pointer: fine)').matches
    ) {
      return;
    }
    const onMove = (e: PointerEvent) => {
      pointerTargetRef.current.x =
        (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerTargetRef.current.y =
        -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [introStage, reducedMotion]);

  useEffect(() => {
    if (!webglOk) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, window.innerWidth || 1440);
    const height = Math.max(1, window.innerHeight || 900);
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 80);
    camera.position.set(0, 0, 14);

    // Instanced subtle star particles (deep observatory field)
    const count = isSoftwareGl ? 90 : 220;
    const geo = new THREE.SphereGeometry(0.032, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: '#a8c6ff',
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const instanced = new THREE.InstancedMesh(geo, mat, count);
    instanced.instanceMatrix.setUsage(THREE.StaticDrawUsage);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.5) * 20;
      const z = -2 - Math.random() * 20;
      const scale = 0.5 + Math.random() * 1.4;
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    }
    instanced.instanceMatrix.needsUpdate = true;
    scene.add(instanced);

    const onResize = () => {
      const w = Math.max(1, window.innerWidth || 1440);
      const h = Math.max(1, window.innerHeight || 900);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let active = true;
    let prevMs = performance.now();
    let pointerX = 0;
    let pointerY = 0;

    // Render initial static frame cleanly
    renderer.render(scene, camera);

    const tick = (nowMs: number) => {
      if (!active) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(Math.max((nowMs - prevMs) / 1000, 0.001), 0.05);
      prevMs = nowMs;

      if (pausedRef.current || reducedMotion) return;

      pointerX += (pointerTargetRef.current.x - pointerX) * Math.min(1, dt * 3.2);
      pointerY += (pointerTargetRef.current.y - pointerY) * Math.min(1, dt * 3.2);

      instanced.rotation.y += dt * 0.012;
      camera.position.x = settledRef.current ? pointerX * 0.35 : 0;
      camera.position.y = settledRef.current ? pointerY * 0.24 : 0;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reducedMotion, webglOk]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden bg-[#05070D]"
      aria-hidden="true"
      data-testid="cosmic-background"
    >
      {/* Subtle volumetric nebula glow behind the table */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: introStage === 'black' ? 0 : 1,
          background:
            'radial-gradient(ellipse 68% 54% at 50% 48%, rgba(28, 46, 86, 0.32) 0%, rgba(12, 18, 36, 0.16) 52%, transparent 82%)',
        }}
      />

      {/* WebGL particle field */}
      {webglOk && <div ref={mountRef} className="absolute inset-0 w-full h-full" />}

      {/* Gentle lens-style edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 82% 76% at 50% 50%, transparent 55%, rgba(3, 5, 10, 0.65) 100%)',
        }}
      />
    </div>
  );
}
