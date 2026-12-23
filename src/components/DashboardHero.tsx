import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, Eye, Pause, Play, Sparkles } from 'lucide-react';
import { Language } from '../types/fahhemny';
import FALLBACK_BANNER from '../assets/images/student_hub_banner_1795787223878.jpg';

export interface DashboardHeroProps {
  language: Language;
  studentName?: string;
  lessonTitle?: string;
  reducedMotion?: boolean;
  onToggleReducedMotion?: () => void;
  onAskTutor?: () => void;
  onOpenLesson?: () => void;
}

const LOOP_DURATION = 11.5; // Smooth 11.5-second storyboard loop (between 10-12s)

// Pre-allocated scratch helpers (zero GC inside useFrame)
const _camTargetPos = new THREE.Vector3();
const _lookAtTarget = new THREE.Vector3(0.18, 0.72, 0.05);
const _dummy = new THREE.Object3D();

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createWoodTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 84; i++) {
    const y = (i / 84) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(62, 36, 18, 0.16)' : 'rgba(205, 158, 114, 0.11)';
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 5, 340, y - Math.cos(i) * 5, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createNotebookPageTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  for (let y = 52; y < 480; y += 34) {
    ctx.beginPath();
    ctx.moveTo(26, y);
    ctx.lineTo(486, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(76, 20);
  ctx.lineTo(76, 492);
  ctx.stroke();

  // Hand-drawn calm study diagram strokes on page
  ctx.strokeStyle = '#0d9488';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(310, 175, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(210, 270);
  ctx.lineTo(420, 270);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Studio Environment Map (RoomEnvironment + PMREMGenerator) for PBR metals & glass
const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envTarget = pmrem.fromScene(room, 0.04);
    scene.environment = envTarget.texture;
    room.dispose();
    pmrem.dispose();

    return () => {
      if (scene.environment === envTarget.texture) {
        scene.environment = null;
      }
      envTarget.dispose();
    };
  }, [gl, scene]);

  return null;
};

interface StoryboardSceneProps {
  pausedRef: React.MutableRefObject<boolean>;
  manualTimeRef: React.MutableRefObject<number | null>;
  onStageChange: (stage: number) => void;
  isSoftwareGl: boolean;
}

const StoryboardScene: React.FC<StoryboardSceneProps> = ({
  pausedRef,
  manualTimeRef,
  onStageChange,
  isSoftwareGl,
}) => {
  const { gl } = useThree();
  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);

  // Procedural Textures (properly disposed on unmount)
  const woodTex = useMemo(() => createWoodTexture(maxAniso), [maxAniso]);
  const pageTex = useMemo(() => createNotebookPageTexture(maxAniso), [maxAniso]);

  useEffect(() => {
    return () => {
      woodTex.dispose();
      pageTex.dispose();
    };
  }, [woodTex, pageTex]);

  // Procedural custom geometries (beveled desk, concept blocks, tube crests)
  const geometries = useMemo(() => {
    const deskShape = new THREE.Shape();
    deskShape.moveTo(-1.95, -1.02);
    deskShape.lineTo(1.95, -1.02);
    deskShape.lineTo(1.95, 1.02);
    deskShape.lineTo(-1.95, 1.02);
    deskShape.closePath();
    const deskTop = new THREE.ExtrudeGeometry(deskShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    deskTop.rotateX(Math.PI / 2);

    const makeConceptBlock = () => {
      const s = new THREE.Shape();
      s.moveTo(-0.18, -0.11);
      s.lineTo(0.18, -0.11);
      s.lineTo(0.24, 0);
      s.lineTo(0.18, 0.11);
      s.lineTo(-0.18, 0.11);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.022,
        bevelSegments: 2,
      });
      geo.center();
      return geo;
    };

    const qCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.07, 0.05, 0),
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(0.08, 0.09, 0),
      new THREE.Vector3(0.02, 0.01, 0),
      new THREE.Vector3(0, -0.05, 0),
    ]);
    const qTube = new THREE.TubeGeometry(qCurve, 22, 0.024, 10, false);

    const checkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.12, -0.02, 0),
      new THREE.Vector3(-0.02, -0.11, 0),
      new THREE.Vector3(0.14, 0.1, 0),
    ]);
    const checkTube = new THREE.TubeGeometry(checkCurve, 20, 0.028, 10, false);

    return {
      deskTop,
      block1: makeConceptBlock(),
      block2: makeConceptBlock(),
      block3: makeConceptBlock(),
      qTube,
      checkTube,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  // Animated Group Refs
  const studentTorsoRef = useRef<THREE.Group>(null);
  const studentHeadRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);

  const aiGuideRef = useRef<THREE.Group>(null);
  const aiCoreRef = useRef<THREE.Mesh>(null);
  const aiRing1Ref = useRef<THREE.Mesh>(null);
  const aiRing2Ref = useRef<THREE.Mesh>(null);
  const tabletScreenMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const diagramGroupRef = useRef<THREE.Group>(null);
  const piece1Ref = useRef<THREE.Mesh>(null);
  const piece2Ref = useRef<THREE.Mesh>(null);
  const piece3Ref = useRef<THREE.Mesh>(null);
  const piece1MatRef = useRef<THREE.MeshStandardMaterial>(null);
  const piece2MatRef = useRef<THREE.MeshStandardMaterial>(null);
  const piece3MatRef = useRef<THREE.MeshStandardMaterial>(null);

  const questionGroupRef = useRef<THREE.Group>(null);
  const checkGroupRef = useRef<THREE.Group>(null);
  const motesRef = useRef<THREE.InstancedMesh>(null);

  const moteSeeds = useMemo(
    () =>
      Array.from({ length: 32 }, (_, i) => ({
        x: -1.45 + ((i * 37) % 100) / 30,
        y: 0.45 + ((i * 53) % 100) / 52,
        z: -0.95 + ((i * 29) % 100) / 55,
        phase: (i / 32) * Math.PI * 2,
        scale: 0.65 + ((i * 19) % 10) * 0.055,
      })),
    [],
  );

  const elapsedRef = useRef(0);
  const lastStageRef = useRef(-1);

  useFrame((state, delta) => {
    const dt = Math.min(0.08, delta);
    if (manualTimeRef.current !== null) {
      elapsedRef.current = manualTimeRef.current;
      manualTimeRef.current = null;
    } else if (!pausedRef.current) {
      elapsedRef.current = (elapsedRef.current + dt) % LOOP_DURATION;
    }

    const t = elapsedRef.current;
    const phase = (t / LOOP_DURATION) * Math.PI * 2;

    // 4-stage storyboard indicator
    const curStage = t < 2.5 ? 0 : t < 5.2 ? 1 : t < 8.2 ? 2 : 3;
    if (curStage !== lastStageRef.current) {
      lastStageRef.current = curStage;
      onStageChange(curStage);
    }

    // Periodic envelopes (smoothly return to t=0 at t=11.5s)
    const curiosity = smoothstep(0.2, 1.4, t) * (1 - smoothstep(4.2, 5.5, t));
    const guideActive = smoothstep(2.0, 3.6, t) * (1 - smoothstep(10.0, 11.4, t) * 0.4);
    const splitAmount = smoothstep(4.6, 6.2, t) * (1 - smoothstep(7.8, 9.1, t));
    const understood = smoothstep(7.8, 8.9, t) * (1 - smoothstep(10.4, 11.45, t));
    const writing = smoothstep(8.1, 8.9, t) * (1 - smoothstep(10.3, 11.4, t));

    // 1. Articulated Student Kinematics
    if (studentTorsoRef.current) {
      // Leans slightly forward in thought (0-3s), straightens as clarity hits
      studentTorsoRef.current.rotation.x = 0.08 + curiosity * 0.1 - understood * 0.06;
      studentTorsoRef.current.position.y = Math.sin(phase * 2) * 0.008;
    }
    if (studentHeadRef.current) {
      // Turns gently toward AI guide during explanation, nods on understanding
      const lookAtGuide = smoothstep(2.4, 3.6, t) * (1 - smoothstep(8.0, 9.2, t));
      studentHeadRef.current.rotation.y = -0.18 + lookAtGuide * 0.48;
      studentHeadRef.current.rotation.x = 0.14 - lookAtGuide * 0.2 + Math.sin(t * 5) * 0.04 * understood;
      studentHeadRef.current.rotation.z = Math.sin(phase) * 0.04;
    }
    if (rightArmRef.current) {
      // Right arm holds stylus and writes smoothly over the open notebook during stage 4
      rightArmRef.current.rotation.x = -0.58 - writing * (0.12 + Math.sin(t * 8) * 0.05);
      rightArmRef.current.rotation.z = 0.16 + writing * Math.cos(t * 6) * 0.07;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = -0.45 + curiosity * 0.08;
    }

    // 2. Fahhemny AI Guide Companion Kinematics
    if (aiGuideRef.current) {
      aiGuideRef.current.position.set(
        1.15 - guideActive * 0.15 + Math.sin(phase) * 0.08,
        0.58 + guideActive * 0.42 + Math.sin(phase * 2) * 0.045,
        -0.12 + Math.cos(phase) * 0.06,
      );
      aiGuideRef.current.scale.setScalar(0.74 + guideActive * 0.32);
    }
    if (aiCoreRef.current) {
      aiCoreRef.current.rotation.y = phase;
      aiCoreRef.current.rotation.x = Math.sin(phase) * 0.25;
    }
    if (aiRing1Ref.current) {
      aiRing1Ref.current.rotation.z = phase * 2;
      aiRing1Ref.current.rotation.x = Math.PI / 3 + Math.sin(phase) * 0.2;
    }
    if (aiRing2Ref.current) {
      aiRing2Ref.current.rotation.y = -phase * 1.5;
    }
    if (tabletScreenMatRef.current) {
      tabletScreenMatRef.current.emissiveIntensity = 0.28 + guideActive * 0.62;
    }

    // 3. Three Interlocking Concept Blocks — enhanced breakdown motion
    const spread = 0.12 + splitAmount * 0.42;
    const splitPulse = 0.6 + splitAmount * 0.4;
    if (diagramGroupRef.current) {
      diagramGroupRef.current.rotation.y = Math.sin(phase) * 0.32 + splitAmount * 0.35;
      diagramGroupRef.current.position.y = 0.96 + guideActive * 0.08 + splitAmount * 0.06;
      diagramGroupRef.current.scale.setScalar(1 + splitAmount * 0.08);
    }
    if (piece1Ref.current) {
      piece1Ref.current.position.set(-spread * 1.1, Math.sin(phase) * 0.04 + splitAmount * 0.12, 0);
      piece1Ref.current.rotation.y = splitAmount * 0.9 + phase * 0.4;
      piece1Ref.current.rotation.z = -splitAmount * 0.25;
      piece1Ref.current.scale.setScalar(splitPulse);
    }
    if (piece2Ref.current) {
      piece2Ref.current.position.set(spread * 0.95, 0.18 * splitAmount + Math.cos(phase) * 0.04, 0.09 * splitAmount);
      piece2Ref.current.rotation.y = splitAmount * -0.7 + phase * 0.35;
      piece2Ref.current.rotation.x = splitAmount * 0.2;
      piece2Ref.current.scale.setScalar(splitPulse);
    }
    if (piece3Ref.current) {
      piece3Ref.current.position.set(0, -spread * 0.85, -0.07 * splitAmount);
      piece3Ref.current.rotation.y = splitAmount * 0.5 + phase * 0.45;
      piece3Ref.current.rotation.z = splitAmount * 0.3;
      piece3Ref.current.scale.setScalar(splitPulse);
    }
    // Boost glow during breakdown (step 3)
    const glow = 0.24 + splitAmount * 0.85;
    if (piece1MatRef.current) piece1MatRef.current.emissiveIntensity = glow;
    if (piece2MatRef.current) piece2MatRef.current.emissiveIntensity = glow;
    if (piece3MatRef.current) piece3MatRef.current.emissiveIntensity = glow;

    // 4. Question Crest -> Understanding Checkmark Morph
    if (questionGroupRef.current) {
      const qScale = Math.max(0.001, 1 - understood);
      questionGroupRef.current.scale.setScalar(qScale);
      questionGroupRef.current.visible = qScale > 0.04;
      questionGroupRef.current.rotation.y = Math.sin(phase * 2) * 0.25;
    }
    if (checkGroupRef.current) {
      const cScale = Math.max(0.001, understood);
      checkGroupRef.current.scale.setScalar(cScale);
      checkGroupRef.current.visible = cScale > 0.04;
    }

    // 5. Instanced Atmospheric Motes (periodic in phase)
    if (motesRef.current) {
      for (let i = 0; i < moteSeeds.length; i++) {
        const s = moteSeeds[i];
        _dummy.position.set(
          s.x + Math.sin(phase + s.phase) * 0.14,
          s.y + Math.cos(phase + s.phase) * 0.15,
          s.z + Math.sin(phase * 2 + s.phase) * 0.08,
        );
        _dummy.rotation.set(phase + s.phase, phase * 0.5, 0);
        _dummy.scale.setScalar(s.scale * (0.85 + Math.sin(phase + s.phase) * 0.15));
        _dummy.updateMatrix();
        motesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      motesRef.current.instanceMatrix.needsUpdate = true;
    }

    // 6. Smooth Exponentially Damped Camera Framing
    _camTargetPos.set(
      0.55 + Math.sin(phase) * 0.34,
      2.18 + Math.sin(phase * 2) * 0.07,
      4.85 - (1 - Math.cos(phase)) * 0.25,
    );
    const dampAlpha = 1 - Math.exp(-4.5 * dt);
    state.camera.position.lerp(_camTargetPos, dampAlpha);
    state.camera.lookAt(_lookAtTarget);
  });

  return (
    <>
      <color attach="background" args={['#0d1b36']} />
      <fogExp2 attach="fog" args={['#0d1b36', 0.048]} />
      <StudioEnvironment />

      {/* 3-Point Studio Lighting Rig */}
      <hemisphereLight args={['#93c5fd', '#0f172a', 0.9]} />
      <directionalLight
        position={[4.2, 6.2, 4.4]}
        intensity={2.25}
        color="#fff3e0"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
      />
      <directionalLight position={[-4.2, 3.4, -3.2]} intensity={1.15} color="#38bdf8" />

      {/* Studio Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial color="#0b162d" roughness={0.92} metalness={0.05} />
      </mesh>

      {/* Contact Grounding Shadow Disc under Desk & Chair */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, -0.88, 0.1]}>
        <circleGeometry args={[2.5, 32]} />
        <meshBasicMaterial color="#040812" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      {/* ─── 1. Composite Study Desk Sanctuary (6 parts) ─── */}
      <group position={[0.28, 0, 0.1]}>
        <mesh geometry={geometries.deskTop} position={[0, 0.06, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={woodTex} roughness={0.62} metalness={0.05} />
        </mesh>
        <mesh position={[0, -0.055, 0]}>
          <boxGeometry args={[3.94, 0.055, 2.08]} />
          <meshStandardMaterial color="#1e3a5f" roughness={0.3} metalness={0.74} />
        </mesh>
        {[
          [-1.72, -0.49, -0.82],
          [1.72, -0.49, -0.82],
          [-1.72, -0.49, 0.82],
          [1.72, -0.49, 0.82],
        ].map(([lx, ly, lz], idx) => (
          <mesh key={idx} position={[lx, ly, lz]} castShadow>
            <cylinderGeometry args={[0.052, 0.038, 0.84, 16]} />
            <meshStandardMaterial color="#1e3a5f" roughness={0.28} metalness={0.76} />
          </mesh>
        ))}

        {/* Pencil Holder Accent */}
        <group position={[-1.42, 0.19, -0.45]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.09, 0.078, 0.22, 18]} />
            <meshStandardMaterial color="#0f766e" roughness={0.38} metalness={0.18} />
          </mesh>
          <mesh position={[0.02, 0.12, 0]} rotation={[0.1, 0, -0.15]}>
            <cylinderGeometry args={[0.014, 0.014, 0.26, 10]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.45} metalness={0.1} />
          </mesh>
        </group>
      </group>

      {/* ─── 2. Articulated Stylized Student & Chair (11 composite parts, bottom-center grounded) ─── */}
      <group position={[-0.78, -0.9, 0.28]} rotation={[0, 0.42, 0]}>
        {/* Study Chair (4 parts) */}
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.34, 0.36, 0.05, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.25} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.055, 0.06, 0.42, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.28} metalness={0.78} />
        </mesh>
        <mesh position={[0, 0.49, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.07, 0.52]} />
          <meshStandardMaterial color="#0f294a" roughness={0.68} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.82, -0.25]} castShadow>
          <boxGeometry args={[0.52, 0.56, 0.07]} />
          <meshStandardMaterial color="#0f294a" roughness={0.68} metalness={0.08} />
        </mesh>

        {/* Seated Student Torso & Limbs */}
        <group ref={studentTorsoRef} position={[0, 0.54, 0.03]}>
          {/* Main Jacket / Tunic */}
          <mesh position={[0, 0.34, 0]} castShadow>
            <capsuleGeometry args={[0.21, 0.34, 8, 18]} />
            <meshStandardMaterial color="#0d9488" roughness={0.65} metalness={0.05} />
          </mesh>
          {/* Collar Scarf Accent */}
          <mesh position={[0, 0.56, 0.02]}>
            <torusGeometry args={[0.145, 0.036, 12, 24]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.72} metalness={0.02} />
          </mesh>

          {/* Articulated Head Group */}
          <group ref={studentHeadRef} position={[0, 0.77, 0.02]}>
            {/* Head */}
            <mesh castShadow>
              <sphereGeometry args={[0.195, 24, 24]} />
              <meshStandardMaterial color="#e8b896" roughness={0.58} metalness={0.02} />
            </mesh>
            {/* Sculpted Hair Cap */}
            <mesh position={[0, 0.055, -0.025]} castShadow>
              <sphereGeometry args={[0.206, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color="#1e1b2e" roughness={0.78} metalness={0.05} />
            </mesh>
            {/* Friendly Glasses Frame */}
            <group position={[0, 0.02, 0.185]}>
              <mesh position={[-0.065, 0, 0]}>
                <torusGeometry args={[0.044, 0.008, 10, 24]} />
                <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.85} />
              </mesh>
              <mesh position={[0.065, 0, 0]}>
                <torusGeometry args={[0.044, 0.008, 10, 24]} />
                <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.85} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.045, 0.008, 0.008]} />
                <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.85} />
              </mesh>
            </group>
          </group>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.24, 0.45, 0.04]}>
            <mesh position={[0, -0.16, 0.12]} rotation={[-0.6, 0, -0.1]} castShadow>
              <capsuleGeometry args={[0.058, 0.28, 6, 12]} />
              <meshStandardMaterial color="#0f766e" roughness={0.62} metalness={0.05} />
            </mesh>
          </group>

          {/* Right Arm + Stylus Hand */}
          <group ref={rightArmRef} position={[0.24, 0.45, 0.04]}>
            <mesh position={[0.02, -0.15, 0.16]} rotation={[-0.75, 0, 0.15]} castShadow>
              <capsuleGeometry args={[0.058, 0.28, 6, 12]} />
              <meshStandardMaterial color="#0f766e" roughness={0.62} metalness={0.05} />
            </mesh>
            {/* Stylus Pen in Hand */}
            <group position={[0.05, -0.28, 0.34]} rotation={[0.4, 0.2, 0.5]}>
              <mesh>
                <cylinderGeometry args={[0.015, 0.015, 0.34, 12]} />
                <meshStandardMaterial color="#0ea5e9" roughness={0.28} metalness={0.45} />
              </mesh>
              <mesh position={[0, -0.19, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.015, 0.055, 12]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.22} metalness={0.88} />
              </mesh>
            </group>
          </group>
        </group>
      </group>

      {/* ─── 3. Open Lined Notebook on Desk (4 parts) ─── */}
      <group position={[-0.2, 0.1, 0.36]} rotation={[0, 0.22, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.028, 0.78]} />
          <meshStandardMaterial color="#0f294a" roughness={0.55} metalness={0.1} />
        </mesh>
        <mesh position={[-0.255, 0.022, 0]} rotation={[0, 0, 0.03]} receiveShadow>
          <boxGeometry args={[0.48, 0.026, 0.72]} />
          <meshStandardMaterial map={pageTex} roughness={0.88} metalness={0} />
        </mesh>
        <mesh position={[0.255, 0.022, 0]} rotation={[0, 0, -0.03]} receiveShadow>
          <boxGeometry args={[0.48, 0.026, 0.72]} />
          <meshStandardMaterial map={pageTex} roughness={0.88} metalness={0} />
        </mesh>
        <mesh position={[0, 0.038, 0.04]}>
          <boxGeometry args={[0.032, 0.008, 0.84]} />
          <meshStandardMaterial color="#f97316" roughness={0.7} />
        </mesh>
      </group>

      {/* ─── 4. Interactive Tablet beside Notebook (3 parts) ─── */}
      <group position={[0.98, 0.13, 0.14]} rotation={[-0.16, -0.26, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.96, 0.042, 0.7]} />
          <meshStandardMaterial color="#1e293b" roughness={0.22} metalness={0.86} />
        </mesh>
        <mesh position={[0, 0.023, 0]}>
          <boxGeometry args={[0.86, 0.01, 0.6]} />
          <meshStandardMaterial
            ref={tabletScreenMatRef}
            color="#0f3d4c"
            emissive="#0d9488"
            emissiveIntensity={0.4}
            roughness={0.12}
            metalness={0.22}
          />
        </mesh>
        <mesh position={[0, 0.024, -0.325]}>
          <cylinderGeometry args={[0.013, 0.013, 0.012, 12]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.65} />
        </mesh>
      </group>

      {/* ─── 5. Fahhemny AI Guide Companion Orb (4 parts) ─── */}
      <group ref={aiGuideRef} position={[1.15, 0.78, -0.12]}>
        <mesh ref={aiCoreRef}>
          <icosahedronGeometry args={[0.19, 1]} />
          <meshPhysicalMaterial
            color="#2dd4bf"
            emissive="#14b8a6"
            emissiveIntensity={0.9}
            roughness={0.15}
            metalness={0.1}
            clearcoat={1}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[0.245, 0]} />
          <meshStandardMaterial color="#7dd3fc" wireframe roughness={0.25} metalness={0.62} />
        </mesh>
        <mesh ref={aiRing1Ref} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.31, 0.013, 12, 40]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.4}
            roughness={0.2}
            metalness={0.88}
          />
        </mesh>
        <mesh ref={aiRing2Ref} rotation={[0, Math.PI / 4, 0]}>
          <torusGeometry args={[0.355, 0.009, 12, 40]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            roughness={0.2}
            metalness={0.88}
          />
        </mesh>
      </group>

      {/* ─── 6. Three-Part Decomposable Concept Blocks ─── */}
      <group ref={diagramGroupRef} position={[0.42, 0.96, 0.04]}>
        <mesh ref={piece1Ref} geometry={geometries.block1} castShadow>
          <meshStandardMaterial ref={piece1MatRef} color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.24} roughness={0.34} metalness={0.25} />
        </mesh>
        <mesh ref={piece2Ref} geometry={geometries.block2} rotation={[0, 0, (Math.PI * 2) / 3]} castShadow>
          <meshStandardMaterial ref={piece2MatRef} color="#14b8a6" emissive="#0d9488" emissiveIntensity={0.24} roughness={0.34} metalness={0.25} />
        </mesh>
        <mesh ref={piece3Ref} geometry={geometries.block3} rotation={[0, 0, (Math.PI * 4) / 3]} castShadow>
          <meshStandardMaterial ref={piece3MatRef} color="#fb7185" emissive="#e11d48" emissiveIntensity={0.24} roughness={0.34} metalness={0.25} />
        </mesh>
      </group>

      {/* ─── 7. Question Crest -> Understanding Checkmark Crest ─── */}
      <group position={[0.42, 1.54, 0.04]}>
        <group ref={questionGroupRef}>
          <mesh geometry={geometries.qTube}>
            <meshStandardMaterial color="#fb7185" emissive="#f43f5e" emissiveIntensity={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.125, 0]}>
            <sphereGeometry args={[0.028, 14, 14]} />
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.75} />
          </mesh>
        </group>

        <group ref={checkGroupRef}>
          <mesh geometry={geometries.checkTube}>
            <meshStandardMaterial color="#2dd4bf" emissive="#14b8a6" emissiveIntensity={0.88} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* ─── 8. Instanced Light Motes ─── */}
      <instancedMesh ref={motesRef} args={[undefined, undefined, moteSeeds.length]} frustumCulled={false}>
        <octahedronGeometry args={[0.022, 0]} />
        <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={0.8} roughness={0.2} />
      </instancedMesh>
    </>
  );
};

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  language,
  studentName,
  lessonTitle,
  reducedMotion = false,
  onToggleReducedMotion,
  onAskTutor,
  onOpenLesson,
}) => {
  const [webglFailed, setWebglFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const pausedRef = useRef(false);
  const manualTimeRef = useRef<number | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const stageLabels =
    language === 'ar'
      ? ['١. التساؤل', '٢. المرشد الذكي', '٣. التبسيط', '٤. الفهم والحل']
      : ['1. Curiosity', '2. AI Guide', '3. Breakdown', '4. Clarity'];

  const stageDescriptions =
    language === 'ar'
      ? [
          'يبدأ الطالب بتأمل الفكرة وطرح سؤاله بهدوء',
          'ينضم مرشد فهمني الذكي لإضاءة خطوات الدرس',
          'تتفكك الفكرة إلى خطوات صغيرة واضحة ومبسطة',
          'تترابط الأفكار ويكتسب الطالب ثقة الحل بنفسه',
        ]
      : [
          'The student pauses calmly with a thoughtful question',
          'Fahhemny’s AI guide rises to illuminate the concept',
          'Complex parts separate into clear, digestible steps',
          'Ideas click together as the student notes the insight',
        ];

  const jumpToStage = (idx: number) => {
    const stageTimes = [0.9, 3.2, 6.2, 9.2];
    manualTimeRef.current = stageTimes[idx] ?? 0.9;
    setStageIndex(idx);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0d1b36] text-white shadow-sm"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left/Start Narrative Column */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-gradient-to-br from-[#0f172a] via-[#0d1b36] to-[#0f294a] border-b lg:border-b-0 lg:border-e border-slate-800/80">
          <div className="space-y-3.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {language === 'ar' ? 'مرشدك التفاعلي ثلاثي الأبعاد' : 'Interactive 3D Study Companion'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {language === 'ar'
                ? `خطوة بخطوة نحو الفهم يا ${studentName || 'بطل'}`
                : `Step-by-step clarity, ${studentName || 'Learner'}`}
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed min-h-[44px]">
              {stageDescriptions[stageIndex]}
            </p>

            {lessonTitle && (
              <div className="p-3.5 rounded-2xl bg-slate-900/85 border border-slate-700/80 space-y-1">
                <div className="text-[11px] font-semibold text-teal-300">
                  {language === 'ar' ? 'درسك النشط الآن:' : 'Active Lesson:'}
                </div>
                <div className="text-xs sm:text-sm font-bold text-white truncate">{lessonTitle}</div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenLesson && (
              <button
                type="button"
                onClick={onOpenLesson}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                {language === 'ar' ? 'ابدأ شرح الدرس' : 'Open Lesson'}
              </button>
            )}
            {onAskTutor && (
              <button
                type="button"
                onClick={onAskTutor}
                className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-slate-100 text-xs sm:text-sm font-semibold transition-colors"
              >
                {language === 'ar' ? 'تحدث مع مرشد فهمني' : 'Ask AI Guide'}
              </button>
            )}
          </div>
        </div>

        {/* Right/End React Three Fiber Stage */}
        <div className="lg:col-span-7 relative min-h-[320px] sm:min-h-[360px] lg:min-h-[390px] bg-[#0d1b36]">
          <AnimatePresence mode="wait">
            {reducedMotion || webglFailed ? (
              <motion.div
                key="static-fallback"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
                className="relative w-full h-full min-h-[320px] sm:min-h-[360px] lg:min-h-[390px]"
              >
                <img
                  src={FALLBACK_BANNER}
                  alt={language === 'ar' ? 'مكتب دراسة الطالب ومرشد فهمني' : 'Student desk and Fahhemny guide'}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 bg-slate-950/90 text-slate-100 px-3.5 py-2 rounded-xl text-xs border border-slate-800">
                  <span>
                    {language === 'ar'
                      ? 'وضع الحركة الهادئة (عرض ثابت)'
                      : 'Reduced-motion static view'}
                  </span>
                  {onToggleReducedMotion && !webglFailed && (
                    <button
                      type="button"
                      onClick={onToggleReducedMotion}
                      className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold whitespace-nowrap"
                    >
                      {language === 'ar' ? 'تشغيل العرض 3D' : 'Enable 3D'}
                    </button>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="r3f-canvas"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="relative w-full h-full min-h-[320px] sm:min-h-[360px] lg:min-h-[390px]"
              >
                <Canvas
                  shadows={!isSoftwareGl}
                  dpr={isSoftwareGl ? 1 : [1, 2]}
                  camera={{ fov: 39, position: [0.55, 2.18, 4.85], near: 0.1, far: 60 }}
                  gl={{
                    antialias: !isSoftwareGl,
                    powerPreference: 'high-performance',
                    toneMapping: THREE.ACESFilmicToneMapping,
                    toneMappingExposure: 1.08,
                  }}
                  onCreated={({ gl }) => {
                    gl.domElement.addEventListener('webglcontextlost', (e) => {
                      e.preventDefault();
                      setWebglFailed(true);
                    });
                  }}
                >
                  <StoryboardScene
                    pausedRef={pausedRef}
                    manualTimeRef={manualTimeRef}
                    onStageChange={setStageIndex}
                    isSoftwareGl={isSoftwareGl}
                  />
                </Canvas>

                {/* Collapsible Compact Bottom Control Dock (zero backdrop-filter over WebGL) */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-lg flex flex-col items-center pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => setDockCollapsed((v) => !v)}
                    className="mb-1 px-3 py-1 rounded-t-lg bg-[#0f172a]/92 text-slate-200 text-[11px] font-medium flex items-center gap-1 border border-slate-700/80 hover:text-white transition-colors"
                  >
                    {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    <span>
                      {dockCollapsed
                        ? language === 'ar'
                          ? 'إظهار التحكم'
                          : 'Show controls'
                        : language === 'ar'
                          ? 'إخفاء التحكم'
                          : 'Hide controls'}
                    </span>
                  </button>

                  {!dockCollapsed && (
                    <div className="w-full bg-[#0f172a]/92 border border-slate-700/80 rounded-xl px-2.5 py-2 flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-100">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setPaused((p) => !p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 transition-colors"
                          aria-label={paused ? 'Play 3D loop' : 'Pause 3D loop'}
                        >
                          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                        </button>
                        <div className="flex items-center gap-1 flex-wrap">
                          {stageLabels.map((lbl, idx) => (
                            <button
                              key={lbl}
                              type="button"
                              onClick={() => jumpToStage(idx)}
                              className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                                stageIndex === idx
                                  ? 'bg-teal-600 text-white'
                                  : 'text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>

                      {onToggleReducedMotion && (
                        <button
                          type="button"
                          onClick={onToggleReducedMotion}
                          className="flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{language === 'ar' ? 'ثابت' : 'Static'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
};
