import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { detectSoftwareWebGL, isWebGLAvailable } from './webglGuard';

interface HydrogenIntroCanvasProps {
  active: boolean;
  pullingBack: boolean;
}

/**
 * Continuous 3D Hydrogen atom (1 proton, 1 orbiting electron, faint 1s probability cloud).
 * Uses a single persistent WebGL scene + ref-tracked active/pullback flags so initializing
 * during the 0.0s-0.5s point fade-in and transitioning to pull-back (1.5s+) never pauses or blanks.
 */
export default function HydrogenIntroCanvas({
  active,
  pullingBack,
}: HydrogenIntroCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const pullingBackRef = useRef(pullingBack);
  const [webglOk] = useState(() => isWebGLAvailable());

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    pullingBackRef.current = pullingBack;
  }, [pullingBack]);

  useEffect(() => {
    if (!webglOk) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    const height = Math.max(1, container.clientHeight || window.innerHeight || 720);
    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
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
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0, 4.3);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Subtle lighting
    const ambient = new THREE.AmbientLight('#8fb6e8', 0.8);
    scene.add(ambient);

    const keyLight = new THREE.PointLight('#9fe0ff', 3.4, 24);
    keyLight.position.set(2.4, 2.0, 3.2);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#6CB8CC', 2.0, 20);
    rimLight.position.set(-2.5, -1.6, -2.0);
    scene.add(rimLight);

    // 1. Single Proton Core + soft inner aura
    const protonGeo = new THREE.SphereGeometry(0.16, 32, 32);
    const protonMat = new THREE.MeshStandardMaterial({
      color: '#eaf3ff',
      emissive: '#6CB8CC',
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.15,
    });
    const protonMesh = new THREE.Mesh(protonGeo, protonMat);
    rootGroup.add(protonMesh);

    const auraGeo = new THREE.SphereGeometry(0.32, 24, 24);
    const auraMat = new THREE.MeshBasicMaterial({
      color: '#7ed2e6',
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    rootGroup.add(auraMesh);

    // 2. 1s Probability-cloud glow (soft spherical point shell)
    const cloudCount = isSoftwareGl ? 320 : 900;
    const cloudPositions = new Float32Array(cloudCount * 3);
    for (let i = 0; i < cloudCount; i++) {
      // Exponential-like radial distribution for 1s orbital
      const u = Math.random();
      const r = 0.35 + Math.pow(u, 1.35) * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      cloudPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      cloudPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      cloudPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const cloudGeo = new THREE.BufferGeometry();
    cloudGeo.setAttribute('position', new THREE.BufferAttribute(cloudPositions, 3));

    const cloudMat = new THREE.PointsMaterial({
      color: '#88d4eb',
      size: 0.036,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const cloudPoints = new THREE.Points(cloudGeo, cloudMat);
    rootGroup.add(cloudPoints);

    // 3. Orbital Ring + 1 Orbiting Electron
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.x = 0.42;
    orbitGroup.rotation.z = -0.26;
    rootGroup.add(orbitGroup);

    const orbitRadius = 1.28;
    const ringGeo = new THREE.RingGeometry(orbitRadius - 0.008, orbitRadius + 0.008, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#8fc5db',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    orbitGroup.add(ringMesh);

    const electronGeo = new THREE.SphereGeometry(0.068, 24, 24);
    const electronMat = new THREE.MeshBasicMaterial({
      color: '#f0f7ff',
    });
    const electronMesh = new THREE.Mesh(electronGeo, electronMat);
    orbitGroup.add(electronMesh);

    const electronHaloGeo = new THREE.SphereGeometry(0.145, 16, 16);
    const electronHaloMat = new THREE.MeshBasicMaterial({
      color: '#7fe2ff',
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const electronHaloMesh = new THREE.Mesh(electronHaloGeo, electronHaloMat);
    electronMesh.add(electronHaloMesh);

    const onResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth || 1280);
      const h = Math.max(1, container.clientHeight || window.innerHeight || 720);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    renderer.compile(scene, camera);

    let rafId = 0;
    let isMounted = true;
    let prevMs = performance.now();
    let orbitAngle = 0.4;
    let elapsed = 0;
    let emergeProgress = activeRef.current ? 1 : 0;
    let pullProgress = 0;

    const tick = (nowMs: number) => {
      if (!isMounted) return;
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(Math.max((nowMs - prevMs) / 1000, 0.001), 0.05);
      prevMs = nowMs;
      elapsed += dt;

      // Single continuous orbit + cloud rotation (never pauses or resets)
      orbitAngle += dt * 2.65;
      electronMesh.position.set(
        Math.cos(orbitAngle) * orbitRadius,
        0,
        Math.sin(orbitAngle) * orbitRadius
      );

      cloudPoints.rotation.y += dt * 0.24;
      cloudPoints.rotation.x += dt * 0.1;
      protonMesh.scale.setScalar(1 + Math.sin(elapsed * 4.0) * 0.045);
      auraMesh.scale.setScalar(1 + Math.sin(elapsed * 3.2) * 0.09);

      if (activeRef.current) {
        emergeProgress = Math.min(1, emergeProgress + dt * 4.5);
      } else {
        emergeProgress = 0;
      }

      let fade = emergeProgress;
      if (pullingBackRef.current) {
        pullProgress = Math.min(1, pullProgress + dt * 0.68);
        const eased = 1 - Math.pow(1 - pullProgress, 3);
        camera.position.z = 4.3 + eased * 9.8;
        fade = Math.max(0, 1 - eased * 1.15) * emergeProgress;
      } else {
        camera.position.z = 4.3;
      }

      protonMat.transparent = true;
      protonMat.opacity = fade;
      auraMat.opacity = 0.22 * fade;
      cloudMat.opacity = 0.28 * fade;
      ringMat.opacity = 0.3 * fade;
      electronMat.transparent = true;
      electronMat.opacity = fade;
      electronHaloMat.opacity = 0.36 * fade;

      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isMounted = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      protonGeo.dispose();
      protonMat.dispose();
      auraGeo.dispose();
      auraMat.dispose();
      cloudGeo.dispose();
      cloudMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      electronGeo.dispose();
      electronMat.dispose();
      electronHaloGeo.dispose();
      electronHaloMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglOk]);

  if (!webglOk) {
    return (
      <div
        className="w-full h-full flex items-center justify-center pointer-events-none"
        aria-hidden="true"
      >
        <div
          className={`w-28 h-28 rounded-full border border-cyan-300/35 flex items-center justify-center transition-all duration-700 ${
            !active || pullingBack ? 'scale-50 opacity-0' : 'scale-100 opacity-100'
          }`}
          style={{
            boxShadow: '0 0 42px rgba(108, 184, 204, 0.3)',
          }}
        >
          <div className="w-4 h-4 rounded-full bg-cyan-200 shadow-[0_0_20px_#6CB8CC]" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full pointer-events-none"
      style={{ opacity: active ? 1 : 0, transition: 'opacity 180ms ease-out' }}
      aria-hidden="true"
      data-testid={active ? 'hydrogen-intro-canvas' : undefined}
    />
  );
}
