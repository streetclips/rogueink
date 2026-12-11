import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { DieKind, DiceRollRequest, DiceRollResult } from '../game/types';
import { BOX_FACE_VALUES, getDiceMaterials, getTrayFloorTexture } from './diceTextures';
import { soundEngine } from '../audio/soundEngine';

interface DiceTray3DProps {
  /** Idle preview dice shown resting in the tray before a roll */
  previewDice: Array<{ id: string; kind: DieKind }>;
  /** Incrementing roll request triggers an active physics throw */
  rollRequest: DiceRollRequest | null;
  /** Called once all dice in rollRequest have physically settled */
  onRollSettled: (result: DiceRollResult) => void;
  /** Called when the user swipes/flicks inside the tray to launch a roll */
  onSwipeRoll?: (impulse: { x: number; y: number }) => void;
  /** Whether swiping to roll is currently allowed */
  canSwipeRoll: boolean;
  /** Visual flash feedback ('crit' | 'miss' | null) */
  impactFlash?: 'crit' | 'miss' | null;
  /** Optional contextual prompt shown inside the tray when ready to roll */
  hintText?: string;
  /** Current dungeon floor (1..4) to tint dynamic torchlight & tray atmosphere */
  floor?: 1 | 2 | 3 | 4;
}

interface ActiveDieBody {
  id: string;
  kind: DieKind;
  mesh: THREE.Mesh;
  body: CANNON.Body;
}

// Local face normals corresponding 1:1 with BOX_FACE_VALUES = [3, 4, 6, 1, 2, 5]
const LOCAL_NORMALS: THREE.Vector3[] = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
];

function readTopFace(quaternion: CANNON.Quaternion): number {
  const q = new THREE.Quaternion(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
  let bestDot = -Infinity;
  let bestIndex = 2; // +Y -> 6
  const v = new THREE.Vector3();
  for (let i = 0; i < LOCAL_NORMALS.length; i++) {
    v.copy(LOCAL_NORMALS[i]).applyQuaternion(q);
    if (v.y > bestDot) {
      bestDot = v.y;
      bestIndex = i;
    }
  }
  return BOX_FACE_VALUES[bestIndex];
}

const DIE_SIZE = 1.15;
const TRAY_W = 8.4;
const TRAY_D = 5.6;

const FLOOR_TRAY_THEMES: Record<
  1 | 2 | 3 | 4,
  { bg: string; torch: string; intensity: number }
> = {
  1: { bg: '#1a1c15', torch: '#d49a4c', intensity: 0.65 },
  2: { bg: '#1c1814', torch: '#e08943', intensity: 0.72 },
  3: { bg: '#1a1620', torch: '#9d76cf', intensity: 0.78 },
  4: { bg: '#221412', torch: '#e04a2b', intensity: 0.88 },
};

export const DiceTray3D: React.FC<DiceTray3DProps> = ({
  previewDice,
  rollRequest,
  onRollSettled,
  onSwipeRoll,
  canSwipeRoll,
  impactFlash,
  hintText,
  floor = 1,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onRollSettledRef = useRef(onRollSettled);
  onRollSettledRef.current = onRollSettled;
  const floorRef = useRef<1 | 2 | 3 | 4>(floor);
  floorRef.current = floor;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const worldRef = useRef<CANNON.World | null>(null);
  const diceMaterialPhysRef = useRef<CANNON.Material | null>(null);
  const activeDiceRef = useRef<ActiveDieBody[]>([]);
  const pendingRequestRef = useRef<{
    id: number;
    startedAt: number;
    stableFrames: number;
    settled: boolean;
  } | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const shakeRef = useRef(0);

  // Swipe-to-roll gesture UI state
  const dragStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const [dragLine, setDragLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  // Initialize Three.js + Cannon-es scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(200, container.clientWidth);
    const height = Math.max(150, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1d1813');
    sceneRef.current = scene;

    // Top-down angled tabletop camera
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 11.4, 3.6);
    camera.lookAt(0, 0, 0.25);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Warm candlelight + crisp key light
    const ambient = new THREE.AmbientLight('#fff4de', 0.85);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight('#fff0d2', 1.35);
    dirLight.position.set(3.5, 12, 4.5);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -6;
    dirLight.shadow.camera.right = 6;
    dirLight.shadow.camera.top = 5;
    dirLight.shadow.camera.bottom = -5;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    const rimLight = new THREE.PointLight('#d9884a', 0.68, 24);
    rimLight.position.set(-4.5, 5.2, -2.8);
    scene.add(rimLight);
    const targetTorchColor = new THREE.Color(FLOOR_TRAY_THEMES[floorRef.current].torch);
    const targetBgColor = new THREE.Color(FLOOR_TRAY_THEMES[floorRef.current].bg);

    // Tray floor mesh
    const floorGeo = new THREE.PlaneGeometry(TRAY_W, TRAY_D);
    const floorMat = new THREE.MeshStandardMaterial({
      map: getTrayFloorTexture(),
      roughness: 0.88,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Wooden/inked tray walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#2c231b',
      roughness: 0.8,
      metalness: 0.08,
    });
    const wallHeight = 1.1;
    const wallThick = 0.4;
    const wallSpecs: Array<[number, number, number, number, number, number]> = [
      [TRAY_W + wallThick * 2, wallHeight, wallThick, 0, wallHeight / 2, -TRAY_D / 2 - wallThick / 2],
      [TRAY_W + wallThick * 2, wallHeight, wallThick, 0, wallHeight / 2, TRAY_D / 2 + wallThick / 2],
      [wallThick, wallHeight, TRAY_D, -TRAY_W / 2 - wallThick / 2, wallHeight / 2, 0],
      [wallThick, wallHeight, TRAY_D, TRAY_W / 2 + wallThick / 2, wallHeight / 2, 0],
    ];
    for (const [w, h, d, x, y, z] of wallSpecs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      scene.add(m);
    }

    // Cannon-es Physics World
    const world = new CANNON.World();
    world.gravity.set(0, -34, 0);
    world.broadphase = new CANNON.NaiveBroadphase();
    world.allowSleep = false;
    worldRef.current = world;

    const floorPhysMat = new CANNON.Material('floor');
    const diePhysMat = new CANNON.Material('die');
    diceMaterialPhysRef.current = diePhysMat;

    world.addContactMaterial(
      new CANNON.ContactMaterial(floorPhysMat, diePhysMat, {
        friction: 0.36,
        restitution: 0.42,
      })
    );
    world.addContactMaterial(
      new CANNON.ContactMaterial(diePhysMat, diePhysMat, {
        friction: 0.25,
        restitution: 0.48,
      })
    );

    // Ground plane
    const groundBody = new CANNON.Body({ mass: 0, material: floorPhysMat });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);

    // 4 invisible high enclosure planes so dice never escape the tray
    const addBoundary = (pos: [number, number, number], rot: [number, number, number]) => {
      const b = new CANNON.Body({ mass: 0, material: floorPhysMat });
      b.addShape(new CANNON.Plane());
      b.position.set(...pos);
      b.quaternion.setFromEuler(...rot);
      world.addBody(b);
    };
    addBoundary([0, 0, -TRAY_D / 2 + 0.12], [0, 0, 0]);
    addBoundary([0, 0, TRAY_D / 2 - 0.12], [0, Math.PI, 0]);
    addBoundary([-TRAY_W / 2 + 0.12, 0, 0], [0, Math.PI / 2, 0]);
    addBoundary([TRAY_W / 2 - 0.12, 0, 0], [0, -Math.PI / 2, 0]);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, entry.contentRect.width);
        const h = Math.max(140, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    // Animation loop
    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      world.step(1 / 60, dt, 4);

      let maxSpeed = 0;
      for (const d of activeDiceRef.current) {
        d.mesh.position.set(d.body.position.x, d.body.position.y, d.body.position.z);
        d.mesh.quaternion.set(
          d.body.quaternion.x,
          d.body.quaternion.y,
          d.body.quaternion.z,
          d.body.quaternion.w
        );
        const lin = d.body.velocity.length();
        const ang = d.body.angularVelocity.length();
        maxSpeed = Math.max(maxSpeed, lin, ang);
      }

      // Dynamic flickering torchlight & smooth floor palette blend
      const tSec = now * 0.001;
      const theme = FLOOR_TRAY_THEMES[floorRef.current];
      targetTorchColor.set(theme.torch);
      targetBgColor.set(theme.bg);
      rimLight.color.lerp(targetTorchColor, 0.04);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(targetBgColor, 0.04);
      }
      const flicker =
        Math.sin(tSec * 4.8) * 0.11 +
        Math.sin(tSec * 11.3) * 0.055 +
        Math.cos(tSec * 7.1) * 0.045;
      rimLight.intensity = theme.intensity + flicker;
      rimLight.position.x = -4.3 + Math.sin(tSec * 2.1) * 0.35;
      rimLight.position.z = -2.7 + Math.cos(tSec * 1.7) * 0.3;

      // Camera micro-shake decay on Crit/Miss impacts
      if (shakeRef.current > 0.005) {
        const s = shakeRef.current;
        camera.position.set(
          (Math.random() - 0.5) * s,
          11.4 + (Math.random() - 0.5) * s * 0.4,
          3.6 + (Math.random() - 0.5) * s
        );
        camera.lookAt(0, 0, 0.25);
        shakeRef.current *= 0.85;
      } else if (shakeRef.current !== 0) {
        shakeRef.current = 0;
        camera.position.set(0, 11.4, 3.6);
        camera.lookAt(0, 0, 0.25);
      }

      // Check settle for active roll
      const req = pendingRequestRef.current;
      if (req && !req.settled && activeDiceRef.current.length > 0) {
        const elapsed = now - req.startedAt;
        if (elapsed > 350 && maxSpeed < 0.16) {
          req.stableFrames += 1;
        } else {
          req.stableFrames = 0;
        }

        // Gentle nudge if cocked after 1.5s
        if (elapsed > 1500 && elapsed < 1650 && maxSpeed > 0.05 && maxSpeed < 0.8) {
          for (const d of activeDiceRef.current) {
            d.body.angularVelocity.x += (Math.random() - 0.5) * 1.5;
          }
        }

        if (req.stableFrames >= 10 || elapsed > 2600) {
          req.settled = true;
          const results = activeDiceRef.current.map((d) => ({
            id: d.id,
            kind: d.kind,
            face: readTopFace(d.body.quaternion),
          }));
          // Audio + shake polish based on character dice faces
          const hasCrit = results.some((r) => r.kind === 'character' && r.face === 6);
          const allMiss =
            results.some((r) => r.kind === 'character') &&
            results.filter((r) => r.kind === 'character').every((r) => r.face === 1);
          if (hasCrit) {
            shakeRef.current = 0.35;
            soundEngine.playCrit();
          } else if (allMiss) {
            shakeRef.current = 0.2;
            soundEngine.playMiss();
          }
          onRollSettledRef.current({ requestId: req.id, results });
        }
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      for (const d of activeDiceRef.current) {
        scene.remove(d.mesh);
        world.removeBody(d.body);
      }
      activeDiceRef.current = [];
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Helper to clear & spawn dice
  const spawnDice = (
    specs: Array<{ id: string; kind: DieKind }>,
    throwImpulse?: { x: number; y: number },
    isDynamicThrow = false
  ) => {
    const scene = sceneRef.current;
    const world = worldRef.current;
    const diePhysMat = diceMaterialPhysRef.current;
    if (!scene || !world || !diePhysMat) return;

    // Remove previous dice
    for (const d of activeDiceRef.current) {
      scene.remove(d.mesh);
      d.mesh.geometry.dispose();
      world.removeBody(d.body);
    }
    activeDiceRef.current = [];

    const count = specs.length;
    const spacing = Math.min(1.65, (TRAY_W - 2.2) / Math.max(1, count));

    specs.forEach((spec, idx) => {
      const geo = new THREE.BoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE);
      const mats = getDiceMaterials(spec.kind);
      const mesh = new THREE.Mesh(geo, mats);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Hand-inked crisp edge outline around each 3D die!
      const edges = new THREE.EdgesGeometry(geo);
      const edgeLine = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: spec.kind === 'character' ? '#1a140f' : '#e7dbc0',
          transparent: true,
          opacity: 0.45,
        })
      );
      mesh.add(edgeLine);
      scene.add(mesh);

      const half = DIE_SIZE / 2;
      const body = new CANNON.Body({
        mass: 1.15,
        material: diePhysMat,
        linearDamping: 0.14,
        angularDamping: 0.18,
      });
      body.addShape(new CANNON.Box(new CANNON.Vec3(half, half, half)));

      const offsetX = (idx - (count - 1) / 2) * spacing;

      if (isDynamicThrow) {
        // Launch from bottom or swipe origin into the tray with juicy spin!
        const ix = throwImpulse?.x ?? (Math.random() - 0.5) * 8;
        const iy = throwImpulse?.y ?? -1; // screen-up swipe -> negative Z in world
        const startX = Math.max(-2.6, Math.min(2.6, offsetX - ix * 0.2));
        const startZ = Math.max(-1.6, Math.min(1.9, 1.35 + (Math.random() - 0.5) * 0.5));
        body.position.set(startX, 3.0 + idx * 0.45, startZ);

        // Random initial orientation
        body.quaternion.setFromEuler(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        );

        const vx = Math.max(-11, Math.min(11, ix * 1.15 + (Math.random() - 0.5) * 4.5));
        const vz = Math.max(-11, Math.min(8, iy * 5.2 - 3.2 + (Math.random() - 0.5) * 2.5));
        body.velocity.set(vx, -2.5 - Math.random() * 2.5, vz);
        body.angularVelocity.set(
          (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 22,
          (Math.random() - 0.5) * 22
        );

        body.addEventListener('collide', (ev: { contact: CANNON.ContactEquation; body: CANNON.Body }) => {
          const impact = Math.abs(ev.contact.getImpactVelocityAlongNormal());
          if (impact > 1.35) {
            const isDieHit = ev.body.mass > 0;
            soundEngine.playDiceClack(Math.min(1, impact / 13), isDieHit);
          }
        });
      } else {
        // Gentle idle display resting neatly in center
        body.position.set(offsetX, half + 0.02, 0.15);
        body.quaternion.setFromEuler(0, (Math.random() - 0.5) * 0.45, 0);
      }

      world.addBody(body);
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);

      activeDiceRef.current.push({ id: spec.id, kind: spec.kind, mesh, body });
    });
  };

  // Trigger physical throw whenever rollRequest changes
  useEffect(() => {
    if (!rollRequest) return;
    soundEngine.playDiceThrow();
    pendingRequestRef.current = {
      id: rollRequest.id,
      startedAt: performance.now(),
      stableFrames: 0,
      settled: false,
    };
    spawnDice(rollRequest.dice, rollRequest.impulse, true);
  }, [rollRequest]);

  // Show idle preview dice when no active roll is in flight
  const previewKey = previewDice.map((d) => `${d.id}:${d.kind}`).join(',');
  useEffect(() => {
    if (pendingRequestRef.current && !pendingRequestRef.current.settled) return;
    if (!rollRequest) {
      spawnDice(previewDice, undefined, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey]);

  // Impact flash shake trigger
  useEffect(() => {
    if (impactFlash === 'crit') shakeRef.current = 0.35;
    if (impactFlash === 'miss') shakeRef.current = 0.2;
  }, [impactFlash]);

  // Pointer swipe-to-throw handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    soundEngine.unlock();
    if (!canSwipeRoll) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    dragStartRef.current = { x, y, t: performance.now() };
    setDragLine({ x1: x, y1: y, x2: x, y2: y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || !canSwipeRoll) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDragLine({
      x1: dragStartRef.current.x,
      y1: dragStartRef.current.y,
      x2: x,
      y2: y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setDragLine(null);
    if (!start || !canSwipeRoll || !onSwipeRoll) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - start.x;
    const dy = y - start.y;
    const dist = Math.hypot(dx, dy);

    // Tap or flick inside tray launches dice!
    if (dist < 14) {
      onSwipeRoll({ x: (Math.random() - 0.5) * 6, y: -1.1 });
    } else {
      const dt = Math.max(40, performance.now() - start.t);
      const speed = Math.min(2.2, dist / dt);
      onSwipeRoll({
        x: Math.max(-9, Math.min(9, (dx / 38) * (1 + speed))),
        y: Math.max(-2.2, Math.min(1.5, (dy / 90) * (1 + speed))),
      });
    }
  };

  return (
    <div
      className={`dice-tray-shell ${impactFlash ? `flash-${impactFlash}` : ''} ${canSwipeRoll ? 'can-swipe' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        dragStartRef.current = null;
        setDragLine(null);
      }}
    >
      <div ref={containerRef} className="dice-tray-canvas" />

      {/* Hand-drawn ink swipe vector indicator */}
      {dragLine && Math.hypot(dragLine.x2 - dragLine.x1, dragLine.y2 - dragLine.y1) > 12 && (
        <svg className="dice-swipe-svg" aria-hidden="true">
          <line
            x1={dragLine.x1}
            y1={dragLine.y1}
            x2={dragLine.x2}
            y2={dragLine.y2}
            stroke="#9e201b"
            strokeWidth="3.5"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
          <circle cx={dragLine.x2} cy={dragLine.y2} r="6" fill="#9e201b" />
        </svg>
      )}

      {canSwipeRoll && (
        <div className="dice-tray-hint">
          {hintText ?? 'Desliza o toca la bandeja para lanzar'}
        </div>
      )}
    </div>
  );
};
