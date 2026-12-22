import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface LampScene3DProps {
  lampOn: boolean;
}

const CONE_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CONE_FRAGMENT_SHADER = `
  uniform float uIntensity;
  uniform vec3 uColorTop;
  uniform vec3 uColorBottom;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    // vUv.y = 1 near shade rim, 0 at bottom of cone
    float vertical = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
    // Soft fresnel fade on outer edges so the beam never looks sharp
    vec3 viewDir = normalize(vViewPos);
    float edge = abs(dot(normalize(vNormalView), viewDir));
    float softEdge = pow(edge, 1.35);
    vec3 col = mix(uColorBottom, uColorTop, vUv.y);
    float alpha = vertical * softEdge * uIntensity * 0.42;
    gl_FragColor = vec4(col, alpha);
  }
`;

function createSoftDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      1,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(255, 240, 195, 1)');
    grad.addColorStop(0.35, 'rgba(245, 200, 110, 0.65)');
    grad.addColorStop(1, 'rgba(245, 200, 110, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function LampScene3D({ lampOn }: LampScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const lampOnRef = useRef(lampOn);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    lampOnRef.current = lampOn;
  }, [lampOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setFallbackMode(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setFallbackMode(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    const handleContextRestored = () => {
      setFallbackMode(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();

    // Studio environment reflections for realistic brass & emerald glass
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.1, 6.2);
    camera.lookAt(0, -0.35, 0);

    // Subtle cool emerald ambient fill
    const hemiLight = new THREE.HemisphereLight(0x88c4b4, 0x102822, 0.55);
    scene.add(hemiLight);

    // Subtle rim light behind lamp to separate emerald shade from dark background
    const rimLight = new THREE.DirectionalLight(0xc9e8dd, 0.65);
    rimLight.position.set(-2.5, 2.5, -2.5);
    scene.add(rimLight);

    // ─── Composite 3D Pendant Lamp (pivots from ceiling at y = 2.15) ───
    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(0, 2.15, 0);
    scene.add(pivotGroup);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const brassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd4ad5a,
        metalness: 0.92,
        roughness: 0.24,
      })
    );

    const darkBrassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8f6c2a,
        metalness: 0.85,
        roughness: 0.42,
      })
    );

    const cordMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1a1e1c,
        metalness: 0.05,
        roughness: 0.92,
      })
    );

    const emeraldShadeOuterMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f5c49,
        emissive: new THREE.Color(0x0b4b38),
        emissiveIntensity: 0.75,
        metalness: 0.08,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        side: THREE.FrontSide,
      })
    );

    const shadeInnerMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf7dca0,
        emissive: new THREE.Color(0xffbe55),
        emissiveIntensity: 2.2,
        metalness: 0.3,
        roughness: 0.32,
        side: THREE.BackSide,
      })
    );

    const bulbGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff3d1,
        emissive: new THREE.Color(0xffcb66),
        emissiveIntensity: 3.1,
        roughness: 0.15,
        metalness: 0,
        transparent: true,
        opacity: 0.96,
      })
    );

    const filamentMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfff8df,
      })
    );

    // 1. Ceiling canopy (mounted fixed at top of pivot)
    const canopyPts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.32, 0.0),
      new THREE.Vector2(0.28, -0.09),
      new THREE.Vector2(0.11, -0.14),
      new THREE.Vector2(0.08, -0.22),
      new THREE.Vector2(0.01, -0.22),
    ];
    const canopy = new THREE.Mesh(track(new THREE.LatheGeometry(canopyPts, 32)), brassMat);
    pivotGroup.add(canopy);

    // 2. Braided cord
    const cord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 16)),
      cordMat
    );
    cord.position.set(0, -0.72, 0);
    pivotGroup.add(cord);

    // 3. Lamp head group hanging from cord end
    const headGroup = new THREE.Group();
    headGroup.position.set(0, -1.22, 0);
    pivotGroup.add(headGroup);

    // Ornate brass holder cap
    const holderPts = [
      new THREE.Vector2(0.01, 0.06),
      new THREE.Vector2(0.075, 0.06),
      new THREE.Vector2(0.085, -0.02),
      new THREE.Vector2(0.15, -0.08),
      new THREE.Vector2(0.15, -0.19),
      new THREE.Vector2(0.24, -0.26),
      new THREE.Vector2(0.22, -0.29),
    ];
    const holder = new THREE.Mesh(track(new THREE.LatheGeometry(holderPts, 36)), brassMat);
    headGroup.add(holder);

    // Decorative collar ring
    const collarRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.155, 0.016, 12, 32)),
      darkBrassMat
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = -0.14;
    headGroup.add(collarRing);

    // 4. Sculpted domed emerald-glass shade (outer)
    const shadePts = [
      new THREE.Vector2(0.21, -0.26),
      new THREE.Vector2(0.45, -0.34),
      new THREE.Vector2(0.76, -0.52),
      new THREE.Vector2(1.02, -0.76),
      new THREE.Vector2(1.16, -0.98),
      new THREE.Vector2(1.2, -1.04),
    ];
    const shadeGeo = track(new THREE.LatheGeometry(shadePts, 48));
    const shadeOuter = new THREE.Mesh(shadeGeo, emeraldShadeOuterMat);
    headGroup.add(shadeOuter);

    // 5. Inner warm reflector dome
    const innerPts = shadePts.map((v) => new THREE.Vector2(v.x * 0.985, v.y - 0.008));
    const shadeInner = new THREE.Mesh(track(new THREE.LatheGeometry(innerPts, 48)), shadeInnerMat);
    headGroup.add(shadeInner);

    // 6. Rolled brass bottom rim
    const rimRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.195, 0.022, 16, 64)),
      brassMat
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -1.038;
    headGroup.add(rimRing);

    // Three brass accent studs around the upper neck
    const studGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 12));
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const stud = new THREE.Mesh(studGeo, darkBrassMat);
      stud.position.set(Math.cos(angle) * 0.165, -0.17, Math.sin(angle) * 0.165);
      stud.rotation.z = Math.PI / 2;
      stud.rotation.y = -angle;
      headGroup.add(stud);
    }

    // 7. Glowing Edison bulb & filament
    const bulbScrew = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.085, 0.085, 0.12, 20)),
      darkBrassMat
    );
    bulbScrew.position.y = -0.62;
    headGroup.add(bulbScrew);

    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 28, 24)), bulbGlassMat);
    bulb.scale.set(1, 1.15, 1);
    bulb.position.y = -0.88;
    headGroup.add(bulb);

    const filament = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.075, 0.011, 10, 24)),
      filamentMat
    );
    filament.position.y = -0.88;
    headGroup.add(filament);

    // 8. Pull chain with brass teardrop finial
    const pullChain = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 8)),
      brassMat
    );
    pullChain.position.set(0.46, -1.26, 0.12);
    headGroup.add(pullChain);

    const pullBead = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 16, 14)), brassMat);
    pullBead.scale.set(1, 1.35, 1);
    pullBead.position.set(0.46, -1.55, 0.12);
    headGroup.add(pullBead);

    // Dynamic warm lights attached to the bulb
    const bulbPointLight = new THREE.PointLight(0xffcb6d, 10.5, 12, 1.6);
    bulbPointLight.position.set(0, -1.0, 0.25);
    headGroup.add(bulbPointLight);

    const spotLight = new THREE.SpotLight(0xffd78c, 16, 15, Math.PI / 3.1, 0.85, 1.3);
    spotLight.position.set(0, -0.95, 0);
    spotLight.target.position.set(0, -4.5, 0.5);
    headGroup.add(spotLight);
    headGroup.add(spotLight.target);

    // Soft volumetric light cone shining downward toward the login card
    const coneUniforms = {
      uIntensity: { value: lampOnRef.current ? 1.0 : 0.0 },
      uColorTop: { value: new THREE.Color(0xffe09c) },
      uColorBottom: { value: new THREE.Color(0xdfb05b) },
    };
    const coneMat = track(
      new THREE.ShaderMaterial({
        uniforms: coneUniforms,
        vertexShader: CONE_VERTEX_SHADER,
        fragmentShader: CONE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    const coneGeo = track(new THREE.ConeGeometry(2.95, 4.3, 48, 1, true));
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(0, -3.12, 0);
    headGroup.add(coneMesh);

    // Subtle golden dust motes floating inside the warm light cone
    const moteCount = 46;
    const motePos = new Float32Array(moteCount * 3);
    const moteBase = new Float32Array(moteCount * 3);
    const motePhases = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const y = -1.1 - Math.random() * 2.9;
      const spread = 0.75 + Math.abs(y + 1.1) * 0.48;
      const r = Math.random() * spread;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.6;
      motePos[i * 3] = x;
      motePos[i * 3 + 1] = y;
      motePos[i * 3 + 2] = z;
      moteBase[i * 3] = x;
      moteBase[i * 3 + 1] = y;
      moteBase[i * 3 + 2] = z;
      motePhases[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = track(new THREE.BufferGeometry());
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const dotTex = track(createSoftDotTexture());
    const moteMat = track(
      new THREE.PointsMaterial({
        size: 0.085,
        map: dotTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffe6a8,
      })
    );
    const motes = new THREE.Points(moteGeo, moteMat);
    headGroup.add(motes);

    // Pointer parallax state
    const targetTilt = { x: 0, z: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetTilt.z = -nx * 0.075;
      targetTilt.x = ny * 0.035;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop with exponential damping + software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let power = lampOnRef.current ? 1 : 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !('fenceSync' in gl)) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const targetPower = lampOnRef.current ? 1 : 0;
      power = THREE.MathUtils.damp(power, targetPower, 5.5, dt);

      // Gentle realistic pendulum sway + subtle breathing flicker
      const swayZ = prefersReduced ? 0 : Math.sin(elapsed * 0.95) * 0.022;
      const swayX = prefersReduced ? 0 : Math.cos(elapsed * 0.65) * 0.008;
      pivotGroup.rotation.z = THREE.MathUtils.damp(
        pivotGroup.rotation.z,
        swayZ + targetTilt.z,
        3.2,
        dt
      );
      pivotGroup.rotation.x = THREE.MathUtils.damp(
        pivotGroup.rotation.x,
        swayX + targetTilt.x,
        3.2,
        dt
      );

      const flicker = prefersReduced
        ? 1
        : 0.985 + Math.sin(elapsed * 7.3) * 0.01 + Math.sin(elapsed * 19.1) * 0.005;
      const p = power * flicker;

      emeraldShadeOuterMat.emissiveIntensity = 0.78 * p;
      shadeInnerMat.emissiveIntensity = 2.4 * p;
      bulbGlassMat.emissiveIntensity = 3.2 * p;
      filamentMat.color.setHex(p > 0.25 ? 0xfff8df : 0x5c5240);
      bulbPointLight.intensity = 10.5 * p;
      spotLight.intensity = 16.0 * p;
      coneUniforms.uIntensity.value = p;
      moteMat.opacity = 0.72 * p;

      if (!prefersReduced) {
        const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < moteCount; i++) {
          const ph = motePhases[i];
          arr[i * 3] = moteBase[i * 3] + Math.sin(elapsed * 0.55 + ph) * 0.14;
          arr[i * 3 + 1] = moteBase[i * 3 + 1] + Math.cos(elapsed * 0.35 + ph) * 0.09;
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallbackMode) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-start pt-0 pointer-events-none select-none"
        aria-hidden="true"
      >
        <div className="w-[2px] h-16 bg-[#C8A14F]/80" />
        <div className="w-40 h-16 rounded-t-full bg-gradient-to-b from-[#0F5C49] to-[#0A3C30] border-b-4 border-[#D4AD5A] shadow-lg" />
        <div
          className={`w-10 h-10 -mt-5 rounded-full transition-opacity duration-500 ${
            lampOn
              ? 'bg-[#FFE7A3] shadow-[0_0_55px_24px_rgba(255,204,102,0.55)] opacity-100'
              : 'bg-[#454D49] opacity-40'
          }`}
        />
        <div
          className={`w-72 h-44 -mt-3 transition-opacity duration-500 ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse at top, rgba(255,214,120,0.34) 0%, rgba(255,200,100,0.12) 45%, rgba(7,24,20,0) 78%)',
          }}
        />
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-hidden="true" />;
}
