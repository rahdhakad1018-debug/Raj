import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STUDIO_MODES } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import type { StudioModeId } from '../../types/sorea';

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

function createOnlineScreenTexture(mode: StudioModeId): THREE.CanvasTexture {
  const spec = STUDIO_MODES[mode];
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext('2d')!;

  // Dark Espresso room canvas
  ctx.fillStyle = '#171412';
  ctx.fillRect(0, 0, 640, 400);

  // Glowing Studio Mode frame border
  ctx.strokeStyle = spec.primaryHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 628, 388);

  // Coach video feed area with architectural studio light wash
  const feedX = 24;
  const feedY = 26;
  const feedW = 406;
  const feedH = 290;
  const grad = ctx.createLinearGradient(feedX, feedY, feedX + feedW, feedY + feedH);
  grad.addColorStop(0, '#2B2420');
  grad.addColorStop(0.55, '#1D1917');
  grad.addColorStop(1, '#12100F');
  ctx.fillStyle = grad;
  ctx.fillRect(feedX, feedY, feedW, feedH);

  // Subtle architectural back-wall timber slats inside video feed
  ctx.fillStyle = 'rgba(250, 246, 240, 0.045)';
  for (let x = feedX + 18; x < feedX + feedW - 14; x += 18) {
    ctx.fillRect(x, feedY + 14, 6, feedH - 86);
  }

  // Diagonal volumetric studio light cone from ceiling ring
  const coneGrad = ctx.createLinearGradient(feedX + 203, feedY + 34, feedX + 203, feedY + feedH - 30);
  coneGrad.addColorStop(0, `${spec.primaryHex}66`);
  coneGrad.addColorStop(0.55, `${spec.primaryHex}22`);
  coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(feedX + 140, feedY + 52);
  ctx.lineTo(feedX + 266, feedY + 52);
  ctx.lineTo(feedX + 346, feedY + feedH - 22);
  ctx.lineTo(feedX + 60, feedY + feedH - 22);
  ctx.closePath();
  ctx.fill();

  // Suspended studio halo ring
  ctx.strokeStyle = spec.primaryHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(feedX + 203, feedY + 52, 68, 15, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Cork studio floor plane inside video feed
  ctx.fillStyle = '#332821';
  ctx.fillRect(feedX, feedY + feedH - 64, feedW, 64);
  ctx.fillStyle = '#564133';
  ctx.fillRect(feedX + 86, feedY + feedH - 42, 234, 18);

  // Clean sculptural seated lotus silhouette (non-stick-figure architectural silhouette)
  ctx.fillStyle = '#120F0E';
  // Seated legs base
  ctx.beginPath();
  ctx.ellipse(feedX + 203, feedY + feedH - 44, 58, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Torso curve
  ctx.beginPath();
  ctx.moveTo(feedX + 174, feedY + feedH - 48);
  ctx.quadraticCurveTo(feedX + 182, feedY + feedH - 118, feedX + 203, feedY + feedH - 126);
  ctx.quadraticCurveTo(feedX + 224, feedY + feedH - 118, feedX + 232, feedY + feedH - 48);
  ctx.closePath();
  ctx.fill();
  // Arms raised in sun-salutation arc
  ctx.strokeStyle = '#120F0E';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(feedX + 184, feedY + feedH - 104);
  ctx.quadraticCurveTo(feedX + 148, feedY + feedH - 134, feedX + 176, feedY + feedH - 170);
  ctx.moveTo(feedX + 222, feedY + feedH - 104);
  ctx.quadraticCurveTo(feedX + 258, feedY + feedH - 134, feedX + 230, feedY + feedH - 170);
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.arc(feedX + 203, feedY + feedH - 144, 15, 0, Math.PI * 2);
  ctx.fill();

  // Top-left live coach HUD label
  ctx.fillStyle = 'rgba(20, 17, 15, 0.85)';
  ctx.fillRect(feedX + 14, feedY + 14, 186, 28);
  ctx.fillStyle = '#FAF6F0';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('COACH SPOTLIGHT · LIVE', feedX + 24, feedY + 32);

  // Audio waveform bars bottom-left of video feed
  ctx.fillStyle = spec.primaryHex;
  const bars = [10, 22, 16, 28, 18, 24, 12, 20];
  bars.forEach((h, i) => {
    ctx.fillRect(feedX + 16 + i * 9, feedY + feedH - 16 - h, 5, h);
  });

  // Right sidebar: Hold timer
  const sideX = 444;
  ctx.fillStyle = '#24201D';
  ctx.fillRect(sideX, 26, 172, 136);
  ctx.fillStyle = spec.primaryHex;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(spec.code, sideX + 14, 54);
  ctx.fillStyle = '#FAF6F0';
  ctx.font = 'bold 36px monospace';
  ctx.fillText('00:42', sideX + 14, 106);
  ctx.fillStyle = '#BDB4AA';
  ctx.font = '12px sans-serif';
  ctx.fillText('SYNCED HOLD TIMER', sideX + 14, 136);

  // Instructor-Only Camera privacy tile
  ctx.fillStyle = '#1B2B22';
  ctx.fillRect(sideX, 176, 172, 140);
  ctx.strokeStyle = '#3D6B52';
  ctx.lineWidth = 2;
  ctx.strokeRect(sideX, 176, 172, 140);
  ctx.fillStyle = '#8CC9A7';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('INCOGNITO ON', sideX + 14, 208);
  ctx.fillStyle = '#FAF6F0';
  ctx.font = '13px sans-serif';
  ctx.fillText('Coach sees you', sideX + 14, 242);
  ctx.fillStyle = '#C7D8CE';
  ctx.fillText('Other students hidden', sideX + 14, 266);
  ctx.fillStyle = '#8CC9A7';
  ctx.font = '11px monospace';
  ctx.fillText('E2E ROUTING ACTIVE', sideX + 14, 296);

  // Bottom classroom control bar
  ctx.fillStyle = '#26221F';
  ctx.fillRect(24, 330, 592, 42);
  ctx.fillStyle = '#FAF6F0';
  ctx.font = '13px monospace';
  ctx.fillText(`SORÉA LIVE CLASSROOM  ·  ${spec.bpmRange}  ·  AUDIO DUCKING ON`, 40, 356);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function StudioPortal3D({ compact = false }: { compact?: boolean }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const portalView = useSoreaStore((s) => s.portalView);
  const setPortalView = useSoreaStore((s) => s.setPortalView);
  const activeMode = useSoreaStore((s) => s.activeMode);
  const disable3D = useSoreaStore((s) => s.disable3D);
  const reducedMotion = useSoreaStore((s) => s.reducedMotion);
  const [fallback, setFallback] = useState(false);

  const updatePortalRef = useRef<((view: 'STUDIO' | 'ONLINE', mode: StudioModeId) => void) | null>(null);

  const use3D = !disable3D && !reducedMotion && !fallback;

  useEffect(() => {
    if (!use3D || !mountRef.current) return;
    const container = mountRef.current;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isSoftwareGl, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 360;
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(4.1, 3.05, 4.95);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI / 5;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.enableDamping = !isSoftwareGl;
    controls.target.set(0, 0.72, 0);

    const spec = STUDIO_MODES[useSoreaStore.getState().activeMode];
    const hemi = new THREE.HemisphereLight(new THREE.Color(spec.secondaryHex), new THREE.Color('#1B1816'), 0.85);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(new THREE.Color(spec.primaryHex), 2.2);
    key.position.set(4, 7, 4);
    scene.add(key);

    const rim = new THREE.DirectionalLight(new THREE.Color(spec.secondaryHex), 1.1);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    // === GROUP 1: IN-STUDIO ARCHITECTURAL DIORAMA (Composite multi-part group) ===
    const studioGroup = new THREE.Group();

    // Base plinth + cork deck (offset Y to avoid Z-fighting)
    const plinthGeo = new THREE.BoxGeometry(5.6, 0.24, 4.4);
    const plinthMat = new THREE.MeshStandardMaterial({ color: '#1F1B19', roughness: 0.75, metalness: 0.15 });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.12;
    studioGroup.add(plinth);

    const deckGeo = new THREE.BoxGeometry(5.3, 0.04, 4.1);
    const deckMat = new THREE.MeshStandardMaterial({ color: '#6E533E', roughness: 0.78, metalness: 0.05 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = 0.02;
    studioGroup.add(deck);

    // Back acoustic timber wall + fluted vertical slats (1 InstancedMesh)
    const wallGeo = new THREE.BoxGeometry(5.3, 2.5, 0.14);
    const wallMat = new THREE.MeshStandardMaterial({ color: '#27221F', roughness: 0.82, metalness: 0.06 });
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 1.25, -2.02);
    studioGroup.add(backWall);

    const wallSlatGeo = new THREE.BoxGeometry(0.08, 2.35, 0.06);
    const wallSlatMat = new THREE.MeshStandardMaterial({ color: '#4A392C', roughness: 0.72, metalness: 0.08 });
    const wallSlats = new THREE.InstancedMesh(wallSlatGeo, wallSlatMat, 22);
    const slatDummy = new THREE.Object3D();
    for (let i = 0; i < 22; i++) {
      slatDummy.position.set((i - 10.5) * 0.23, 1.24, -1.92);
      slatDummy.updateMatrix();
      wallSlats.setMatrixAt(i, slatDummy.matrix);
    }
    wallSlats.instanceMatrix.needsUpdate = true;
    studioGroup.add(wallSlats);

    // Instructor dais
    const daisGeo = new THREE.BoxGeometry(1.7, 0.08, 0.75);
    const daisMat = new THREE.MeshStandardMaterial({ color: '#352D28', roughness: 0.6, metalness: 0.12 });
    const dais = new THREE.Mesh(daisGeo, daisMat);
    dais.position.set(0, 0.08, -1.35);
    studioGroup.add(dais);

    // 12 Grounded Cork Yoga Mats via InstancedMesh (1 draw call)
    const matGeo = new THREE.BoxGeometry(0.48, 0.025, 1.05);
    const matMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.02 });
    const mats = new THREE.InstancedMesh(matGeo, matMaterial, 12);
    const dummy = new THREE.Object3D();
    const colA = new THREE.Color('#C99F78');
    const colB = new THREE.Color('#476A56');
    const colC = new THREE.Color('#B5604A');
    let idx = 0;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 6; col++) {
        const x = (col - 2.5) * 0.78;
        const z = -0.3 + row * 1.45;
        dummy.position.set(x, 0.055, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mats.setMatrixAt(idx, dummy.matrix);
        mats.setColorAt(idx, idx % 3 === 0 ? colB : idx % 3 === 1 ? colA : colC);
        idx++;
      }
    }
    mats.instanceMatrix.needsUpdate = true;
    if (mats.instanceColor) mats.instanceColor.needsUpdate = true;
    mats.computeBoundingSphere();
    studioGroup.add(mats);

    // Overhead Illuminated Studio Mode Light Rings + Soft Volumetric Downward Cones
    const studioRingMat = new THREE.MeshStandardMaterial({
      color: spec.primaryHex,
      emissive: new THREE.Color(spec.primaryHex),
      emissiveIntensity: 2.2,
      roughness: 0.2,
      metalness: 0.1,
    });
    const studioRingHousingMat = new THREE.MeshStandardMaterial({
      color: '#2A2522',
      roughness: 0.3,
      metalness: 0.82,
    });
    const studioConeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.primaryHex),
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const offset of [-1.25, 0, 1.25]) {
      const rGroup = new THREE.Group();
      const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 12, 32), studioRingHousingMat);
      rimMesh.rotation.x = Math.PI / 2;
      rimMesh.position.y = 0.02;
      rGroup.add(rimMesh);

      const glowMesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.022, 10, 32), studioRingMat);
      glowMesh.rotation.x = Math.PI / 2;
      rGroup.add(glowMesh);

      const coneMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.92, 2.05, 20, 1, true), studioConeMat);
      coneMesh.position.y = -1.04;
      rGroup.add(coneMesh);

      rGroup.position.set(offset, 2.2, 0.15);
      studioGroup.add(rGroup);
    }

    scene.add(studioGroup);

    // === GROUP 2: FLOATING 3D ONLINE LIVE PORTAL DEVICE (Composite multi-part group) ===
    const onlineGroup = new THREE.Group();

    // Brushed aluminum tablet chassis
    const bodyGeo = new THREE.BoxGeometry(3.75, 2.4, 0.12);
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#33302E', roughness: 0.28, metalness: 0.86 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 1.35, 0);
    onlineGroup.add(body);

    // Glowing Studio Mode ambient rim frame
    const bezelGeo = new THREE.BoxGeometry(3.84, 2.49, 0.06);
    const bezelMat = new THREE.MeshStandardMaterial({
      color: spec.primaryHex,
      emissive: new THREE.Color(spec.primaryHex),
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.2,
    });
    const bezel = new THREE.Mesh(bezelGeo, bezelMat);
    bezel.position.set(0, 1.35, -0.02);
    onlineGroup.add(bezel);

    // Crisp live canvas screen
    let screenTex = createOnlineScreenTexture(useSoreaStore.getState().activeMode);
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const screenGeo = new THREE.PlaneGeometry(3.48, 2.16);
    const screenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: screenTex,
      roughness: 0.18,
      metalness: 0.04,
      emissive: 0xffffff,
      emissiveMap: screenTex,
      emissiveIntensity: 0.55,
    });
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 1.35, 0.075);
    onlineGroup.add(screen);

    // Angled walnut stand base + neck
    const standBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.05, 0.1, 24),
      new THREE.MeshStandardMaterial({ color: '#5A4131', roughness: 0.65, metalness: 0.08 }),
    );
    standBase.position.set(0, 0.05, -0.1);
    onlineGroup.add(standBase);

    const standNeck = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.9, 0.12),
      bodyMat,
    );
    standNeck.position.set(0, 0.48, -0.18);
    standNeck.rotation.x = -0.22;
    onlineGroup.add(standNeck);

    // Mini cork mat placed in front of the home device
    const homeMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.02, 1.15),
      new THREE.MeshStandardMaterial({ color: '#C69E76', roughness: 0.88, metalness: 0.02 }),
    );
    homeMat.position.set(0, 0.02, 1.35);
    onlineGroup.add(homeMat);

    scene.add(onlineGroup);

    // Sync visibility initially
    const initView = useSoreaStore.getState().portalView;
    studioGroup.visible = initView === 'STUDIO';
    onlineGroup.visible = initView === 'ONLINE';

    // On-demand render scheduler (with afterDraw guard on software WebGL)
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 60);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 45);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    updatePortalRef.current = (view, mode) => {
      const nextSpec = STUDIO_MODES[mode];
      studioGroup.visible = view === 'STUDIO';
      onlineGroup.visible = view === 'ONLINE';

      key.color.set(nextSpec.primaryHex);
      rim.color.set(nextSpec.secondaryHex);
      hemi.color.set(nextSpec.secondaryHex);
      studioRingMat.color.set(nextSpec.primaryHex);
      studioRingMat.emissive.set(nextSpec.primaryHex);
      studioConeMat.color.set(nextSpec.primaryHex);
      bezelMat.color.set(nextSpec.primaryHex);
      bezelMat.emissive.set(nextSpec.primaryHex);

      const nextTex = createOnlineScreenTexture(mode);
      nextTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      screenMat.map = nextTex;
      screenMat.emissiveMap = nextTex;
      screenMat.needsUpdate = true;
      screenTex.dispose();
      screenTex = nextTex;

      if (view === 'ONLINE') {
        camera.position.set(1.65, 1.85, 5.1);
        controls.target.set(0, 1.15, 0.05);
      } else {
        camera.position.set(4.1, 3.05, 4.95);
        controls.target.set(0, 0.72, 0);
      }
      requestRender();
    };

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      window.removeEventListener('resize', onResize);
      wallSlatGeo.dispose();
      wallSlatMat.dispose();
      studioConeMat.dispose();
      screenTex.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [use3D]);

  useEffect(() => {
    updatePortalRef.current?.(portalView, activeMode);
  }, [portalView, activeMode]);

  const spec = STUDIO_MODES[activeMode];

  return (
    <div
      data-testid="studio-portal-3d"
      data-portal-view={portalView}
      className="relative rounded-2xl border border-[#FAF6F0]/12 bg-[#1A1715]/92 overflow-hidden flex flex-col"
    >
      {/* Top interactive toggle header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#FAF6F0]/10">
        <div>
          <p className="font-data text-xs text-[#F4A236]">{spec.code}</p>
          <p className="text-sm font-medium text-[#FAF6F0]">
            {portalView === 'STUDIO'
              ? 'Bandra West Loft · 12-Mat Lighting Grid'
              : 'Live Online Classroom · Instructor-Only Camera'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#2B2623] border border-[#FAF6F0]/10">
          <button
            type="button"
            onClick={() => setPortalView('STUDIO')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              portalView === 'STUDIO'
                ? 'bg-[#E85D3F] text-[#FAF6F0]'
                : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
            }`}
          >
            In-Studio View
          </button>
          <button
            type="button"
            onClick={() => setPortalView('ONLINE')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              portalView === 'ONLINE'
                ? 'bg-[#3D6B52] text-[#FAF6F0]'
                : 'text-[#FAF6F0]/75 hover:text-[#FAF6F0]'
            }`}
          >
            Online Live View
          </button>
        </div>
      </div>

      {/* 3D Interactive Canvas OR Accessible CSS Preview */}
      <div className={`relative w-full ${compact ? 'h-[300px]' : 'h-[340px] sm:h-[380px]'}`}>
        {use3D ? (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#181513]">
            <div
              className="w-24 h-24 rounded-full border-2 mb-4 flex items-center justify-center"
              style={{ borderColor: spec.primaryHex }}
            >
              <span className="font-data text-xs text-[#FAF6F0]">{spec.label}</span>
            </div>
            <p className="text-sm font-medium text-[#FAF6F0]">
              {portalView === 'STUDIO'
                ? 'Architectural Mumbai Loft Preview (2D Static Mode)'
                : 'Live Browser Classroom Preview · Instructor-Only Camera'}
            </p>
            <p className="text-xs text-[#FAF6F0]/65 mt-1 max-w-sm">
              3D rendering is currently paused via your Reduce Motion / Disable 3D preference.
            </p>
          </div>
        )}

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#FAF6F0]/70 pointer-events-none">
          <span className="font-data">
            {use3D ? 'Drag to orbit 3D viewport' : 'Static ambient mode'}
          </span>
          <span className="font-data">{spec.bpmRange}</span>
        </div>
      </div>
    </div>
  );
}
