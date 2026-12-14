import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STUDIO_MODES } from '../../data/soreaCatalog';
import { useSoreaStore } from '../../store/useSoreaStore';
import type { StudioModeId } from '../../types/sorea';

// Reusable scratch math objects allocated once at module scope (zero GC in render loop)
const _targetPrimary = new THREE.Color();
const _targetSecondary = new THREE.Color();
const _targetFog = new THREE.Color();
const _dummy = new THREE.Object3D();
const _orbColorA = new THREE.Color('#E85D3F');
const _orbColorB = new THREE.Color('#F4A236');
const _orbColorC = new THREE.Color('#3D6B52');
const _orbColorFlow = new THREE.Color('#FAF6F0');
const _scratchColor = new THREE.Color();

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

function createProceduralCorkTextures(): { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;
  ctx.fillStyle = '#332B26';
  ctx.fillRect(0, 0, size, size);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle architectural cork / stone micro-grain
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 5;
    const h = 1 + rand() * 2;
    const shade = Math.floor(38 + rand() * 26);
    ctx.fillStyle = `rgb(${shade + 12}, ${shade + 4}, ${shade - 4})`;
    ctx.fillRect(x, y, w, h);

    const bVal = Math.floor(110 + rand() * 40);
    bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle architectural floor plank seams
  ctx.strokeStyle = 'rgba(20, 17, 15, 0.35)';
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(8, 8);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(8, 8);

  return { colorMap, bumpMap };
}

function createVolumetricBeamMaterial(initialHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(initialHex) },
      uOpacity: { value: 0.34 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float verticalFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float edgeSoft = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.35);
        float breathe = 0.88 + 0.12 * sin(uTime * 0.9 + vUv.x * 6.2831);
        float alpha = verticalFade * edgeSoft * uOpacity * breathe;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

function createCeilingRingFixture(
  radius: number,
  housingMat: THREE.MeshStandardMaterial,
  diffuserMat: THREE.MeshStandardMaterial,
  rodMat: THREE.MeshStandardMaterial,
): THREE.Group {
  // Composite 4-part architectural luminaire (primary housing, glowing diffuser, 2 suspension rods)
  const group = new THREE.Group();

  const housingGeo = new THREE.TorusGeometry(radius, 0.085, 16, 48);
  const housing = new THREE.Mesh(housingGeo, housingMat);
  housing.rotation.x = Math.PI / 2;
  housing.position.y = 0.04;
  group.add(housing);

  const diffuserGeo = new THREE.TorusGeometry(radius, 0.052, 12, 48);
  const diffuser = new THREE.Mesh(diffuserGeo, diffuserMat);
  diffuser.rotation.x = Math.PI / 2;
  diffuser.position.y = -0.025;
  group.add(diffuser);

  const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, 4.2, 8);
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const rod = new THREE.Mesh(rodGeo, rodMat);
    rod.position.set(Math.cos(angle) * radius, 2.14, Math.sin(angle) * radius);
    group.add(rod);
  }

  return group;
}

const FALLBACK_CLASS: Record<StudioModeId, string> = {
  CALM: 'sorea-ambient-calm',
  FLOW: 'sorea-ambient-flow',
  POWER: 'sorea-ambient-power',
  PLAY: 'sorea-ambient-play',
};

export function SoreaAmbientStage() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeMode = useSoreaStore((s) => s.activeMode);
  const disable3D = useSoreaStore((s) => s.disable3D);
  const reducedMotion = useSoreaStore((s) => s.reducedMotion);
  const [webglFailed, setWebglFailed] = useState(false);

  const shouldRenderWebGL = !disable3D && !reducedMotion && !webglFailed;

  useEffect(() => {
    if (!shouldRenderWebGL || !mountRef.current) return;

    const container = mountRef.current;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Scene & Fog
    const initialSpec = STUDIO_MODES[useSoreaStore.getState().activeMode];
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialSpec.fogHex);
    scene.fog = new THREE.FogExp2(initialSpec.fogHex, 0.048);

    // Procedural Studio Environment Reflections (mandatory on every device)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 80);
    camera.position.set(0, 2.35, 9.4);
    camera.lookAt(0, 1.4, -2);

    // 3-Point Architectural Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      new THREE.Color(initialSpec.secondaryHex),
      new THREE.Color('#191614'),
      0.75,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(new THREE.Color(initialSpec.primaryHex), 2.1);
    keyLight.position.set(4.5, 8.5, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -10;
      keyLight.shadow.camera.right = 10;
      keyLight.shadow.camera.top = 10;
      keyLight.shadow.camera.bottom = -10;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(initialSpec.secondaryHex), 1.35);
    rimLight.position.set(-6, 4.5, -7);
    scene.add(rimLight);

    // Matte Cork / Stone Studio Floor with Procedural Textures
    const { colorMap, bumpMap } = createProceduralCorkTextures();
    colorMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    bumpMap.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorGeo = new THREE.PlaneGeometry(36, 36);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: colorMap,
      bumpMap,
      bumpScale: 0.025,
      roughness: 0.72,
      metalness: 0.08,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Architectural Acoustic Timber Slats on Back Wall (Single InstancedMesh -> 1 draw call!)
    const slatCount = 34;
    const slatGeo = new THREE.BoxGeometry(0.16, 7.2, 0.14);
    const slatMat = new THREE.MeshStandardMaterial({
      color: '#2A2421',
      roughness: 0.78,
      metalness: 0.06,
    });
    const slats = new THREE.InstancedMesh(slatGeo, slatMat, slatCount);
    for (let i = 0; i < slatCount; i++) {
      const x = (i - (slatCount - 1) / 2) * 0.62;
      _dummy.position.set(x, 3.6, -9.2);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      slats.setMatrixAt(i, _dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    slats.computeBoundingSphere();
    scene.add(slats);

    // Composite Suspended Architectural Ceiling Light Rings (3 depth tiers)
    const housingMat = new THREE.MeshStandardMaterial({
      color: '#25211F',
      roughness: 0.34,
      metalness: 0.78,
    });
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: initialSpec.primaryHex,
      emissive: new THREE.Color(initialSpec.primaryHex),
      emissiveIntensity: 1.8,
      roughness: 0.2,
      metalness: 0.05,
    });
    const rodMat = new THREE.MeshStandardMaterial({
      color: '#191614',
      roughness: 0.45,
      metalness: 0.85,
    });

    const ringSpecs = [
      { radius: 2.45, y: 4.15, z: -0.6 },
      { radius: 1.85, y: 3.85, z: -3.6 },
      { radius: 1.35, y: 3.55, z: -6.4 },
    ];
    const rings: THREE.Group[] = [];
    for (const spec of ringSpecs) {
      const fixture = createCeilingRingFixture(spec.radius, housingMat, diffuserMat, rodMat);
      fixture.position.set(0, spec.y, spec.z);
      scene.add(fixture);
      rings.push(fixture);
    }

    // Volumetric Directional Light Shafts (Custom lightweight GLSL)
    const beamMat = createVolumetricBeamMaterial(initialSpec.primaryHex);
    const beamGeo1 = new THREE.CylinderGeometry(2.1, 3.8, 4.6, 24, 1, true);
    const beam1 = new THREE.Mesh(beamGeo1, beamMat);
    beam1.position.set(0, 2.05, -0.6);
    scene.add(beam1);

    const beamGeo2 = new THREE.CylinderGeometry(1.5, 2.8, 4.3, 24, 1, true);
    const beam2 = new THREE.Mesh(beamGeo2, beamMat);
    beam2.position.set(0, 1.9, -3.6);
    scene.add(beam2);

    // Ambient Breathing Particle / Kinetic Orbs Field (Single InstancedMesh -> 1 draw call!)
    const orbCount = 68;
    const orbGeo = new THREE.IcosahedronGeometry(0.065, 1);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(initialSpec.primaryHex),
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.2,
    });
    const orbs = new THREE.InstancedMesh(orbGeo, orbMat, orbCount);
    orbs.frustumCulled = false;

    const orbSeeds: { bx: number; by: number; bz: number; phase: number; radius: number; scale: number }[] = [];
    for (let i = 0; i < orbCount; i++) {
      const angle = (i / orbCount) * Math.PI * 2 * 3.1;
      const dist = 1.8 + ((i * 37) % 100) / 14;
      orbSeeds.push({
        bx: Math.cos(angle) * dist,
        by: 0.55 + ((i * 53) % 100) / 22,
        bz: -1.5 - ((i * 29) % 100) / 14,
        phase: (i * 0.73) % (Math.PI * 2),
        radius: 0.25 + ((i * 19) % 10) * 0.04,
        scale: 0.55 + ((i * 13) % 10) * 0.08,
      });
      orbs.setColorAt(i, _orbColorA);
    }
    if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;
    scene.add(orbs);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle Mouse Parallax (capped at 4 degrees so UI text remains effortless to read)
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Resize Observer
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // IntersectionObserver battery/thermal guard
    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 },
    );
    observer.observe(container);

    // Animation State & Software-WebGL afterDraw Pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedPhase = 0;
    let lastColorMode: StudioModeId | null = null;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 120);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 90);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      if (!isVisible || document.hidden) {
        frameId = window.setTimeout(tick, 250);
        return;
      }

      const storeState = useSoreaStore.getState();
      const modeSpec = STUDIO_MODES[storeState.activeMode];
      const comfortNoFlash = storeState.studioControls.comfortNoFlash;
      const speed = comfortNoFlash ? Math.min(modeSpec.motionSpeed, 0.75) : modeSpec.motionSpeed;
      elapsedPhase += dt * speed;

      // Exponentially damp scene colors & fog toward active Studio Mode
      const colorDamp = 1 - Math.exp(-3.2 * dt);
      _targetPrimary.set(modeSpec.primaryHex);
      _targetSecondary.set(modeSpec.secondaryHex);
      _targetFog.set(modeSpec.fogHex);

      keyLight.color.lerp(_targetPrimary, colorDamp);
      rimLight.color.lerp(_targetSecondary, colorDamp);
      hemiLight.color.lerp(_targetSecondary, colorDamp);
      (scene.background as THREE.Color).lerp(_targetFog, colorDamp);
      (scene.fog as THREE.FogExp2).color.lerp(_targetFog, colorDamp);

      diffuserMat.color.lerp(_targetPrimary, colorDamp);
      diffuserMat.emissive.lerp(_targetPrimary, colorDamp);
      orbMat.emissive.lerp(_targetPrimary, colorDamp);
      beamMat.uniforms.uColor.value.lerp(_targetPrimary, colorDamp);
      beamMat.uniforms.uTime.value = elapsedPhase;
      beamMat.uniforms.uOpacity.value = THREE.MathUtils.damp(
        beamMat.uniforms.uOpacity.value,
        storeState.activeMode === 'POWER' ? 0.42 : storeState.activeMode === 'FLOW' ? 0.28 : 0.36,
        3.0,
        dt,
      );

      // Update per-instance orb palette smoothly on mode switch
      if (lastColorMode !== storeState.activeMode) {
        lastColorMode = storeState.activeMode;
        for (let i = 0; i < orbCount; i++) {
          if (storeState.activeMode === 'PLAY') {
            _scratchColor.copy(i % 3 === 0 ? _orbColorA : i % 3 === 1 ? _orbColorB : _orbColorC);
          } else if (storeState.activeMode === 'CALM') {
            _scratchColor.copy(i % 2 === 0 ? _orbColorB : _orbColorC);
          } else if (storeState.activeMode === 'POWER') {
            _scratchColor.copy(i % 4 === 0 ? _orbColorFlow : _orbColorA);
          } else {
            _scratchColor.copy(i % 3 === 0 ? _orbColorB : _orbColorFlow);
          }
          orbs.setColorAt(i, _scratchColor);
        }
        if (orbs.instanceColor) orbs.instanceColor.needsUpdate = true;
      }

      // Gentle breathing vertical wave for ceiling luminaires
      for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const baseY = ringSpecs[i].y;
        const amp = storeState.activeMode === 'POWER' ? 0.11 : 0.06;
        ring.position.y = baseY + Math.sin(elapsedPhase * 1.15 + i * 1.1) * amp;
        ring.rotation.y = Math.sin(elapsedPhase * 0.25 + i) * 0.18;
      }

      // Update ambient orbs via InstancedMesh (single draw call)
      const isPlayMode = storeState.activeMode === 'PLAY';
      for (let i = 0; i < orbCount; i++) {
        const seed = orbSeeds[i];
        const angle = elapsedPhase * (isPlayMode ? 0.75 : 0.35) + seed.phase;
        const ox = seed.bx + Math.cos(angle) * seed.radius * (isPlayMode ? 1.8 : 1.0);
        const oy = seed.by + Math.sin(angle * 1.2) * (isPlayMode ? 0.45 : 0.22);
        const oz = seed.bz + Math.sin(angle * 0.7) * 0.25;
        _dummy.position.set(ox, oy, oz);
        const pulseScale = seed.scale * (0.9 + 0.15 * Math.sin(elapsedPhase * 1.6 + seed.phase));
        _dummy.scale.setScalar(pulseScale);
        _dummy.rotation.set(angle * 0.4, angle * 0.6, 0);
        _dummy.updateMatrix();
        orbs.setMatrixAt(i, _dummy.matrix);
      }
      orbs.instanceMatrix.needsUpdate = true;

      // Subtle camera parallax (capped <= 4 deg) + scroll depth glide
      const camDamp = 1 - Math.exp(-4.0 * dt);
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * camDamp;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * camDamp;

      const scrollOffset = storeState.scrollProgress * 2.1;
      camera.position.x = pointerCurrent.x * 0.45;
      camera.position.y = 2.35 - pointerCurrent.y * 0.22 - scrollOffset * 0.18;
      camera.position.z = 9.4 - scrollOffset * 0.65;
      camera.lookAt(0, 1.55 - scrollOffset * 0.12, -2.2);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      floorGeo.dispose();
      floorMat.dispose();
      colorMap.dispose();
      bumpMap.dispose();
      slatGeo.dispose();
      slatMat.dispose();
      housingMat.dispose();
      diffuserMat.dispose();
      rodMat.dispose();
      beamGeo1.dispose();
      beamGeo2.dispose();
      beamMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [shouldRenderWebGL]);

  return (
    <div
      data-testid="sorea-ambient-stage"
      data-studio-mode={activeMode}
      data-render-engine={shouldRenderWebGL ? 'webgl' : 'css-fallback'}
      className={`fixed inset-0 z-0 pointer-events-none transition-colors duration-700 ${FALLBACK_CLASS[activeMode]}`}
      aria-hidden="true"
    >
      {shouldRenderWebGL && <div ref={mountRef} className="w-full h-full" />}
    </div>
  );
}
