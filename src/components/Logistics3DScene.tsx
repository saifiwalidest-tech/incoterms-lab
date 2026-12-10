import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, RotateCcw } from 'lucide-react';
import { costStage, riskStage } from '../data/terms';
import type { Lang } from '../data/i18n';

type CameraPreset = 'overview' | 'origin' | 'transit' | 'destination';

type Props = {
  code: string;
  stage: number;
  mode: string;
  showMoney: boolean;
  lang: Lang;
  onSelectStage: (idx: number) => void;
};

const NODE_X = [-9, -6, -3, 0, 3, 6, 9];

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function Logistics3DScene({ code, stage, mode, showMoney, lang, onSelectStage }: Props) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('overview');
  const [webglReady, setWebglReady] = useState(true);
  const propsRef = useRef({ code, stage, mode, showMoney, preset });
  propsRef.current = { code, stage, mode, showMoney, preset };

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !supportsWebGL()) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = Math.max(320, host.clientWidth || 720);
    const height = 300;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 7.2, 16.5);
    camera.lookAt(0, 0.5, 0);

    const ambient = new THREE.AmbientLight('#bfe7f5', 0.85);
    const sun = new THREE.DirectionalLight('#fff3d6', 1.3);
    sun.position.set(8, 14, 10);
    scene.add(ambient, sun);

    // Ocean & port deck
    const waterGeo = new THREE.PlaneGeometry(28, 12);
    const waterMat = new THREE.MeshStandardMaterial({ color: '#0a2d3d', roughness: 0.35, metalness: 0.2 });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = -0.35;
    scene.add(water);

    const routeGeo = new THREE.BoxGeometry(19.5, 0.14, 0.7);
    const routeMat = new THREE.MeshStandardMaterial({ color: '#1b3e4f' });
    const routeMesh = new THREE.Mesh(routeGeo, routeMat);
    routeMesh.position.y = 0;
    scene.add(routeMesh);

    // 7 stage stations
    const nodeMeshes: THREE.Mesh[] = [];
    NODE_X.forEach((x, idx) => {
      const h = idx === 0 || idx === 6 ? 1.5 : idx === 2 || idx === 4 ? 1.15 : 0.75;
      const geo = new THREE.BoxGeometry(1.1, h, 1.1);
      const mat = new THREE.MeshStandardMaterial({ color: '#27d4ba', roughness: 0.45 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, h / 2, 0);
      scene.add(mesh);
      nodeMeshes.push(mesh);
    });

    // Moving container / vessel / cargo carrier group
    const carrier = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.45, 0.85),
      new THREE.MeshStandardMaterial({ color: '#f0ad43', roughness: 0.3 })
    );
    hull.position.y = 0.55;
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.52, 0.65),
      new THREE.MeshStandardMaterial({ color: '#27d4ba', roughness: 0.35 })
    );
    crate.position.y = 1.02;
    carrier.add(hull, crate);
    scene.add(carrier);

    // Risk transfer beacon
    const beacon = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.0, 16),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#991b1b', emissiveIntensity: 0.6 })
    );
    beacon.rotation.x = Math.PI;
    scene.add(beacon);

    // Money / cost indicator bar
    const costBar = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.18, 0.3),
      new THREE.MeshStandardMaterial({ color: '#f0ad43', emissive: '#9a6510', emissiveIntensity: 0.45 })
    );
    costBar.position.set(0, 0.18, 1.1);
    scene.add(costBar);

    let dragAngle = 0;
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      dragAngle += (e.clientX - lastX) * 0.008;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(320, host.clientWidth || 720);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let t = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      t += 0.03;
      const cur = propsRef.current;
      const rIdx = riskStage[cur.code] ?? 0;
      const cIdx = costStage[cur.code] ?? 0;

      nodeMeshes.forEach((m, i) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.color.set(i <= cIdx ? '#27d4ba' : '#4b9de8');
        mat.emissive.set(i === cur.stage ? '#f0ad43' : '#000000');
        mat.emissiveIntensity = i === cur.stage ? 0.35 : 0;
      });

      const targetX = NODE_X[cur.stage] ?? 0;
      carrier.position.x += (targetX - carrier.position.x) * 0.12;
      const isAir = cur.mode === 'جوي' || cur.mode.toLowerCase().includes('air');
      carrier.position.y = (isAir && cur.stage >= 2 && cur.stage <= 4 ? 1.65 : 0.1) + Math.sin(t * 2) * 0.08;

      beacon.position.set(NODE_X[rIdx] ?? 0, 2.55 + Math.sin(t * 3) * 0.16, 0);
      beacon.rotation.y = t;

      costBar.visible = cur.showMoney;
      const span = Math.max(1.2, (NODE_X[cIdx] - NODE_X[0]) + 1.2);
      costBar.scale.x = span;
      costBar.position.x = NODE_X[0] + span / 2 - 0.6;

      const camTargets: Record<CameraPreset, [number, number, number, number]> = {
        overview: [0, 7.2, 16.5, 0],
        origin: [-6, 5.2, 10.5, -5.5],
        transit: [0, 5.8, 11.5, 0],
        destination: [6, 5.2, 10.5, 5.5],
      };
      const [cx, cy, cz, lx] = camTargets[cur.preset];
      const rx = cx + Math.sin(dragAngle) * 3.5;
      camera.position.x += (rx - camera.position.x) * 0.08;
      camera.position.y += (cy - camera.position.y) * 0.08;
      camera.position.z += (cz - camera.position.z) * 0.08;
      camera.lookAt(lx, 0.7, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  const labels: Record<Lang, Record<CameraPreset, string>> = {
    ar: { overview: 'منظور شامل', origin: 'منطقة المنشأ', transit: 'العبور والشحن', destination: 'الوجهة والجمارك' },
    fr: { overview: 'Vue globale', origin: 'Origine', transit: 'Transit', destination: 'Destination' },
    en: { overview: 'Overview', origin: 'Origin', transit: 'Transit', destination: 'Destination' },
  };

  return (
    <div className="scene3dWrap">
      <div className="scene3dBar">
        <span>
          <Eye size={15} /> Three.js 3D • {code}
        </span>
        <div className="scene3dPresets">
          {(['overview', 'origin', 'transit', 'destination'] as CameraPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              className={preset === p ? 'on' : ''}
              onClick={() => setPreset(p)}
            >
              {labels[lang][p]}
            </button>
          ))}
          <button
            type="button"
            title="Reset stage"
            onClick={() => {
              setPreset('overview');
              onSelectStage(0);
            }}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>
      {webglReady ? (
        <div ref={hostRef} className="scene3dCanvas" aria-label="3D Incoterms Simulation" />
      ) : (
        <div className="scene3dFallback">
          <span>3D Canvas ({code} • Stage {stage + 1}/7)</span>
        </div>
      )}
    </div>
  );
}
