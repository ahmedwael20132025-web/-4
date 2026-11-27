import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Pause, Play, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import { Language } from '../types/fahhemny';

interface HeroScene3DProps {
  language: Language;
  reducedMotion: boolean;
  onToggleReducedMotion?: () => void;
}

const POSTER_URL = '/src/assets/images/hero_fahhemny_poster_1795783097031.jpg';
const LOOP_DURATION = 12.0; // Seamless 12-second storyboard loop

// Pre-allocated scratch helpers (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _mat = new THREE.Matrix4();
const _dummy = new THREE.Object3D();

function createWoodCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(65, 40, 22, 0.14)' : 'rgba(190, 145, 102, 0.1)';
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + Math.sin(i) * 6, 340, y - Math.cos(i) * 6, 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPaperCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  for (let y = 56; y < 480; y += 34) {
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(484, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(74, 24);
  ctx.lineTo(74, 492);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export const HeroScene3D: React.FC<HeroScene3DProps> = ({
  language,
  reducedMotion,
  onToggleReducedMotion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);

  const pausedRef = useRef(false);
  const manualTimeRef = useRef<number | null>(null);
  const stageSetterRef = useRef(setStageIndex);
  stageSetterRef.current = setStageIndex;

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (reducedMotion || webglFailed) return;
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe (renderer string only)
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#0d1b36');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#0d1b36', 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    // Keep main subject composed on right-center so Arabic/English copy sits cleanly beside it
    const baseCamPos = new THREE.Vector3(-1.35, 2.55, 5.4);
    const baseTarget = new THREE.Vector3(0.45, 0.72, 0.0);
    camera.position.copy(baseCamPos);
    camera.lookAt(baseTarget);

    // 3-Point Studio Lighting: warm key + cool Hemisphere fill + subtle rim
    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#0f172a', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff3e0', 2.2);
    keyLight.position.set(4.5, 6.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.15);
    rimLight.position.set(-4.0, 3.2, -3.5);
    scene.add(rimLight);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodCanvasTexture();
    woodTex.anisotropy = maxAniso;
    const paperTex = createPaperCanvasTexture();
    paperTex.anisotropy = maxAniso;

    // Materials (varied roughness/metalness >= 0.25 between adjacent parts)
    const deskWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 });
    const deskTrimMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.32, metalness: 0.7 });
    const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.88, metalness: 0.0 });
    const coverMat = new THREE.MeshStandardMaterial({ color: '#0f294a', roughness: 0.55, metalness: 0.1 });
    const tabletMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.22, metalness: 0.85 });
    const tabletScreenMat = new THREE.MeshStandardMaterial({
      color: '#0f3d4c',
      emissive: '#0d9488',
      emissiveIntensity: 0.45,
      roughness: 0.1,
      metalness: 0.2,
    });
    const orbCoreMat = new THREE.MeshPhysicalMaterial({
      color: '#2dd4bf',
      emissive: '#14b8a6',
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 1.0,
    });
    const orbRingMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.88,
    });

    // Ground backdrop studio plane
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#0b162d', roughness: 0.92, metalness: 0.05 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.9;
    floor.receiveShadow = true;
    scene.add(floor);

    // 1. Composite Study Desk Group (5 parts: beveled top, trim rail, 2 legs, pencil tray)
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0.6, 0, 0);
    const deskShape = new THREE.Shape();
    deskShape.moveTo(-2.1, -1.15);
    deskShape.lineTo(2.1, -1.15);
    deskShape.lineTo(2.1, 1.15);
    deskShape.lineTo(-2.1, 1.15);
    deskShape.closePath();
    const deskTopGeo = new THREE.ExtrudeGeometry(deskShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    deskTopGeo.rotateX(Math.PI / 2);
    const deskTop = new THREE.Mesh(deskTopGeo, deskWoodMat);
    deskTop.position.y = 0.06;
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    deskGroup.add(deskTop);

    const railGeo = new THREE.BoxGeometry(4.24, 0.06, 2.34);
    const rail = new THREE.Mesh(railGeo, deskTrimMat);
    rail.position.y = -0.06;
    deskGroup.add(rail);

    const legGeo = new THREE.CylinderGeometry(0.055, 0.04, 0.85, 16);
    [
      [-1.85, -0.5, -0.9],
      [1.85, -0.5, -0.9],
      [-1.85, -0.5, 0.9],
      [1.85, -0.5, 0.9],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, deskTrimMat);
      leg.position.set(lx, ly, lz);
      deskGroup.add(leg);
    });
    scene.add(deskGroup);

    // 2. Composite Open Notebook Group (4 parts: cover, left page, right page, ribbon)
    const notebookGroup = new THREE.Group();
    notebookGroup.position.set(-0.08, 0.095, 0.25);
    notebookGroup.rotation.y = 0.14;

    const nbCover = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.86), coverMat);
    nbCover.castShadow = true;
    nbCover.receiveShadow = true;
    notebookGroup.add(nbCover);

    const pageGeo = new THREE.BoxGeometry(0.55, 0.03, 0.8);
    const leftPage = new THREE.Mesh(pageGeo, paperMat);
    leftPage.position.set(-0.29, 0.025, 0);
    leftPage.rotation.z = 0.03;
    leftPage.receiveShadow = true;
    notebookGroup.add(leftPage);

    const rightPage = new THREE.Mesh(pageGeo, paperMat);
    rightPage.position.set(0.29, 0.025, 0);
    rightPage.rotation.z = -0.03;
    rightPage.receiveShadow = true;
    notebookGroup.add(rightPage);

    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.01, 0.92),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.7 }),
    );
    ribbon.position.set(0, 0.042, 0.05);
    notebookGroup.add(ribbon);
    scene.add(notebookGroup);

    // 3. Composite Tablet Group (4 parts: metallic chassis, glass screen, camera dot, stand)
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(1.22, 0.12, 0.12);
    tabletGroup.rotation.y = -0.25;
    tabletGroup.rotation.x = -0.18;

    const tabFrame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.045, 0.76), tabletMetalMat);
    tabFrame.castShadow = true;
    tabletGroup.add(tabFrame);

    const tabScreen = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.01, 0.66), tabletScreenMat);
    tabScreen.position.y = 0.024;
    tabletGroup.add(tabScreen);

    const camBezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 0.6 }),
    );
    camBezel.position.set(0, 0.024, -0.355);
    tabletGroup.add(camBezel);
    scene.add(tabletGroup);

    // 4. Stylus Pen (3 parts: body, grip collar, nib)
    const penGroup = new THREE.Group();
    const penBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.56, 14),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3, metalness: 0.4 }),
    );
    penBody.rotation.z = Math.PI / 2;
    penGroup.add(penBody);
    const penGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 }),
    );
    penGrip.rotation.z = Math.PI / 2;
    penGrip.position.x = -0.14;
    penGroup.add(penGrip);
    const penNib = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.08, 14),
      new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.85 }),
    );
    penNib.rotation.z = Math.PI / 2;
    penNib.position.x = -0.32;
    penGroup.add(penNib);
    penGroup.position.set(0.28, 0.16, 0.42);
    penGroup.rotation.y = 0.6;
    penGroup.rotation.z = -0.35;
    scene.add(penGroup);

    // 5. Friendly Abstract AI Companion Orb (4 parts: core icosahedron, wireframe cage, 2 orbital rings)
    const orbGroup = new THREE.Group();
    orbGroup.position.set(1.62, 0.92, -0.2);

    const orbCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), orbCoreMat);
    orbGroup.add(orbCore);

    const orbCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.26, 0),
      new THREE.MeshStandardMaterial({
        color: '#7dd3fc',
        wireframe: true,
        roughness: 0.25,
        metalness: 0.6,
      }),
    );
    orbGroup.add(orbCage);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 12, 42), orbRingMat);
    ring1.rotation.x = Math.PI / 3;
    orbGroup.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.01, 12, 42), orbRingMat);
    ring2.rotation.y = Math.PI / 4;
    orbGroup.add(ring2);
    scene.add(orbGroup);

    // 6. 3-Part Lesson Diagram (3 chamfered interlocking geometric blocks that separate & lock together)
    const diagramGroup = new THREE.Group();
    diagramGroup.position.set(0.68, 1.05, -0.1);

    const makePiece = (color: string, emissive: string, offsetAngle: number) => {
      const s = new THREE.Shape();
      s.moveTo(-0.22, -0.14);
      s.lineTo(0.22, -0.14);
      s.lineTo(0.28, 0);
      s.lineTo(0.22, 0.14);
      s.lineTo(-0.22, 0.14);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      geo.center();
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive,
        emissiveIntensity: 0.22,
        roughness: 0.35,
        metalness: 0.25,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.rotation.z = offsetAngle;
      return mesh;
    };

    const piece1 = makePiece('#0ea5e9', '#0284c7', 0);
    const piece2 = makePiece('#14b8a6', '#0d9488', (Math.PI * 2) / 3);
    const piece3 = makePiece('#fb7185', '#e11d48', (Math.PI * 4) / 3);
    diagramGroup.add(piece1, piece2, piece3);
    scene.add(diagramGroup);

    // 7. Question Mark -> Understanding Check Crest (composite Lathe + Tube emblem)
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0.68, 1.72, -0.1);

    // Question hook via TubeGeometry
    const qCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.06, 0),
      new THREE.Vector3(0, 0.16, 0),
      new THREE.Vector3(0.09, 0.1, 0),
      new THREE.Vector3(0.02, 0.01, 0),
      new THREE.Vector3(0, -0.06, 0),
    ]);
    const qMark = new THREE.Mesh(
      new THREE.TubeGeometry(qCurve, 24, 0.028, 10, false),
      new THREE.MeshStandardMaterial({
        color: '#fb7185',
        emissive: '#f43f5e',
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    const qDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 14, 14),
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.7,
      }),
    );
    qDot.position.set(0, -0.14, 0);
    const questionGroup = new THREE.Group();
    questionGroup.add(qMark, qDot);
    crestGroup.add(questionGroup);

    // Checkmark via TubeGeometry
    const checkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, -0.02, 0),
      new THREE.Vector3(-0.03, -0.12, 0),
      new THREE.Vector3(0.16, 0.11, 0),
    ]);
    const checkMesh = new THREE.Mesh(
      new THREE.TubeGeometry(checkCurve, 20, 0.032, 10, false),
      new THREE.MeshStandardMaterial({
        color: '#2dd4bf',
        emissive: '#14b8a6',
        emissiveIntensity: 0.85,
        roughness: 0.2,
      }),
    );
    crestGroup.add(checkMesh);
    scene.add(crestGroup);

    // 8. InstancedMesh Drifting Light Motes (36 items)
    const moteCount = 36;
    const moteGeo = new THREE.OctahedronGeometry(0.024, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.8,
      roughness: 0.2,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      x: -1.4 + ((i * 37) % 100) / 28,
      y: 0.35 + ((i * 53) % 100) / 48,
      z: -0.9 + ((i * 29) % 100) / 55,
      phase: (i / moteCount) * Math.PI * 2,
      scale: 0.65 + ((i * 19) % 10) * 0.06,
    }));
    motes.frustumCulled = false;
    scene.add(motes);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Seamless 12-second loop tick
    let frameId = 0;
    let disposed = false;
    let lastStage = -1;
    let prevNow = performance.now();
    let elapsedLoop = 0;

    function applyStoryboard(t: number) {
      // t in [0, 12)
      const phase = (t / LOOP_DURATION) * Math.PI * 2;

      // Stage indicator for compact bottom dock (0..3)
      const curStage = t < 2.2 ? 0 : t < 4.5 ? 1 : t < 7.8 ? 2 : 3;
      if (curStage !== lastStage) {
        lastStage = curStage;
        stageSetterRef.current(curStage);
      }

      // 0–2s Opening -> 2–4s AI guide activates -> 4–7s 3 pieces separate -> 7–9s lock & checkmark -> 9–12s calm loop
      const orbActivation = smoothstep(1.6, 3.2, t) * (1 - smoothstep(10.6, 11.9, t) * 0.35);
      const splitAmount =
        smoothstep(3.6, 5.2, t) * (1 - smoothstep(7.2, 8.6, t));
      const understood =
        smoothstep(7.2, 8.2, t) * (1 - smoothstep(10.8, 11.9, t));

      // AI Companion Orb smooth orbital presence
      orbGroup.position.y = 0.72 + orbActivation * 0.35 + Math.sin(phase * 2) * 0.04;
      orbGroup.scale.setScalar(0.75 + orbActivation * 0.3);
      orbCore.rotation.y = phase;
      ring1.rotation.z = phase * 2;
      ring2.rotation.x = -phase;
      tabletScreenMat.emissiveIntensity = 0.25 + orbActivation * 0.55;

      // 3-Piece Diagram separation & reassembly
      const spread = 0.14 + splitAmount * 0.34;
      piece1.position.set(-spread * 1.15, Math.sin(phase) * 0.03 + splitAmount * 0.1, 0);
      piece2.position.set(spread * 0.95, 0.18 * splitAmount + Math.cos(phase) * 0.03, 0.08 * splitAmount);
      piece3.position.set(0, -spread * 0.85, -0.05 * splitAmount);
      diagramGroup.rotation.y = Math.sin(phase) * 0.22;

      // Question mark fades out as checkmark illuminates
      const qScale = Math.max(0.001, 1 - understood);
      questionGroup.scale.setScalar(qScale);
      questionGroup.visible = qScale > 0.04;

      const cScale = Math.max(0.001, understood);
      checkMesh.scale.setScalar(cScale);
      checkMesh.visible = cScale > 0.04;

      // Stylus pen gently writes across notebook during 7-9.5s, returns smoothly
      const writeActive = smoothstep(7.0, 7.8, t) * (1 - smoothstep(9.5, 10.8, t));
      penGroup.position.x = 0.28 - writeActive * (0.28 + Math.sin(t * 9) * 0.08);
      penGroup.position.y = 0.16 + Math.abs(Math.sin(t * 6)) * 0.025 * writeActive;
      penGroup.position.z = 0.42 - writeActive * 0.14;

      // Drifting instanced motes (strictly periodic in phase so t=0 and t=12 match)
      for (let i = 0; i < moteCount; i++) {
        const s = moteSeeds[i];
        _dummy.position.set(
          s.x + Math.sin(phase + s.phase) * 0.14,
          s.y + Math.cos(phase + s.phase) * 0.16,
          s.z + Math.sin(phase * 2 + s.phase) * 0.08,
        );
        _dummy.rotation.set(phase + s.phase, phase * 0.5, 0);
        _dummy.scale.setScalar(s.scale * (0.85 + Math.sin(phase + s.phase) * 0.15));
        _dummy.updateMatrix();
        _mat.copy(_dummy.matrix);
        motes.setMatrixAt(i, _mat);
      }
      motes.instanceMatrix.needsUpdate = true;

      // Smooth periodic camera push-in & parallax returning seamlessly at t = 12
      _v1.set(
        baseCamPos.x + Math.sin(phase) * 0.28,
        baseCamPos.y + Math.sin(phase * 2) * 0.06,
        baseCamPos.z - (1 - Math.cos(phase)) * 0.26,
      );
      camera.position.lerp(_v1, 0.12);
      _v2.copy(baseTarget);
      camera.lookAt(_v2);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.1, (now - prevNow) / 1000);
      prevNow = now;

      if (manualTimeRef.current !== null) {
        elapsedLoop = manualTimeRef.current;
        manualTimeRef.current = null;
      } else if (!pausedRef.current) {
        elapsedLoop = (elapsedLoop + dt) % LOOP_DURATION;
      }

      applyStoryboard(elapsedLoop);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      woodTex.dispose();
      paperTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [reducedMotion, webglFailed]);

  const stageLabels =
    language === 'ar'
      ? ['١. التساؤل', '٢. ظهور المساعد', '٣. التبسيط', '٤. الفهم والحل']
      : ['1. Question', '2. AI Guide', '3. Breakdown', '4. Clarity'];

  const jumpToStage = (idx: number) => {
    const times = [0.8, 3.0, 5.6, 8.4];
    manualTimeRef.current = times[idx] ?? 0.8;
    setStageIndex(idx);
  };

  if (reducedMotion || webglFailed) {
    return (
      <div className="relative w-full h-full min-h-[340px] lg:min-h-[460px] rounded-2xl overflow-hidden bg-gradient-to-br from-[#0d1b36] to-teal-900 border border-slate-200 dark:border-slate-800">
        <img
          src={POSTER_URL}
          alt={
            language === 'ar'
              ? 'مشهد تعليمي لمكتب دراسة وجهاز لوحي وقطع هندسية تتجمع بوضوح'
              : 'Educational study desk illustration with tablet and interlocking lesson shapes'
          }
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 bg-slate-950/90 text-slate-100 px-3.5 py-2 rounded-xl text-xs">
          <span>
            {language === 'ar'
              ? 'وضع الحركة الهادئة (صورة ثابتة عالية الوضوح)'
              : 'Reduced-motion static visual'}
          </span>
          {onToggleReducedMotion && !webglFailed && (
            <button
              type="button"
              onClick={onToggleReducedMotion}
              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-medium whitespace-nowrap"
            >
              {language === 'ar' ? 'تشغيل المشهد ثلاثي الأبعاد' : 'Enable 3D scene'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[360px] lg:min-h-[480px] rounded-2xl overflow-hidden bg-[#0d1b36] border border-slate-200 dark:border-slate-800 shadow-sm">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full min-h-[360px] lg:min-h-[480px]" aria-label="Fahhemny 3D Learning Scene" />

      {/* Collapsible Compact Bottom Control Dock (solid/rgba only, zero backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] max-w-xl flex flex-col items-center pointer-events-auto">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-[#0f172a]/92 text-slate-200 text-[11px] font-medium flex items-center gap-1.5 border border-slate-700/70 hover:text-white transition-colors"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? (language === 'ar' ? 'إظهار التحكم' : 'Show controls') : (language === 'ar' ? 'إخفاء التحكم' : 'Hide controls')}</span>
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-[#0f172a]/92 border border-slate-700/80 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-100">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-300 transition-colors"
                aria-label={paused ? 'Play animation' : 'Pause animation'}
              >
                {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <div className="flex items-center gap-1">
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
    </div>
  );
};
