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
  uniform float uOpacityScale;
  uniform vec3 uColorTop;
  uniform vec3 uColorBottom;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    float vertical = smoothstep(0.0, 0.88, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
    vec3 viewDir = normalize(vViewPos);
    float edge = abs(dot(normalize(vNormalView), viewDir));
    float softEdge = pow(edge, 1.45);
    vec3 col = mix(uColorBottom, uColorTop, vUv.y);
    float alpha = vertical * softEdge * uIntensity * uOpacityScale;
    gl_FragColor = vec4(col, alpha);
  }
`;

function createSoftGlowTexture(
  innerColor = 'rgba(255, 245, 210, 1)',
  midColor = 'rgba(248, 198, 92, 0.65)',
  outerColor = 'rgba(245, 190, 80, 0)'
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      2,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEmeraldFiligreeTexture(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich translucent emerald vertical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0B3E31');
    bg.addColorStop(0.42, '#116550');
    bg.addColorStop(0.82, '#167B61');
    bg.addColorStop(1, '#0F5241');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle Islamic diamond lattice etched into the glass
    ctx.strokeStyle = 'rgba(235, 202, 118, 0.24)';
    ctx.lineWidth = 1.6;
    const step = 32;
    for (let y = 16; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + step / 2, y);
        ctx.lineTo(x + step, y + step / 2);
        ctx.lineTo(x + step / 2, y + step);
        ctx.lineTo(x, y + step / 2);
        ctx.closePath();
        ctx.stroke();

        // Tiny gold star knot
        ctx.fillStyle = 'rgba(248, 220, 146, 0.22)';
        ctx.beginPath();
        ctx.arc(x + step / 2, y + step / 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Lower ornate gold band
    const band = ctx.createLinearGradient(0, h - 30, 0, h - 8);
    band.addColorStop(0, 'rgba(218, 178, 92, 0.08)');
    band.addColorStop(0.5, 'rgba(242, 210, 128, 0.58)');
    band.addColorStop(1, 'rgba(182, 138, 52, 0.14)');
    ctx.fillStyle = band;
    ctx.fillRect(0, h - 30, w, 22);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAniso;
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
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 160;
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

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Closer framing so the ornate lamp fills the compact vertical space richly
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.25, 5.15);
    camera.lookAt(0, -0.05, 0);

    const hemiLight = new THREE.HemisphereLight(0x98d8c6, 0x162f26, 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffefc9, 1.1);
    keyLight.position.set(2.4, 3.0, 3.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9f2e9, 0.95);
    rimLight.position.set(-2.8, 2.2, -2.5);
    scene.add(rimLight);

    const pivotGroup = new THREE.Group();
    pivotGroup.position.set(0, 1.75, 0);
    scene.add(pivotGroup);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(obj: T): T => {
      disposables.push(obj);
      return obj;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const shadeTex = track(createEmeraldFiligreeTexture(maxAniso));

    const goldBrassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xe6be63,
        metalness: 0.95,
        roughness: 0.18,
        clearcoat: 0.4,
        clearcoatRoughness: 0.2,
      })
    );

    const agedBrassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x9b7428,
        metalness: 0.88,
        roughness: 0.36,
      })
    );

    const emeraldShadeOuterMat = track(
      new THREE.MeshPhysicalMaterial({
        map: shadeTex,
        color: 0xffffff,
        emissive: new THREE.Color(0x0f5d47),
        emissiveMap: shadeTex,
        emissiveIntensity: 0.92,
        metalness: 0.12,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        side: THREE.FrontSide,
      })
    );

    const shadeInnerMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffe4a8,
        emissive: new THREE.Color(0xffbe4d),
        emissiveIntensity: 2.55,
        metalness: 0.35,
        roughness: 0.28,
        side: THREE.BackSide,
      })
    );

    const bulbGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xfff7dc,
        emissive: new THREE.Color(0xffcc62),
        emissiveIntensity: 3.4,
        roughness: 0.12,
        metalness: 0,
        transparent: true,
        opacity: 0.98,
      })
    );

    const filamentMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfffbe8,
      })
    );

    // 1. Ceiling rosette canopy
    const canopyPts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.32, -0.07),
      new THREE.Vector2(0.22, -0.11),
      new THREE.Vector2(0.11, -0.16),
      new THREE.Vector2(0.07, -0.24),
      new THREE.Vector2(0.01, -0.24),
    ];
    const canopy = new THREE.Mesh(track(new THREE.LatheGeometry(canopyPts, 36)), goldBrassMat);
    pivotGroup.add(canopy);

    // 2. Decorative beaded brass chain
    const chainRod = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 12)),
      agedBrassMat
    );
    chainRod.position.y = -0.52;
    pivotGroup.add(chainRod);

    const linkGeo = track(new THREE.TorusGeometry(0.036, 0.009, 10, 20));
    for (let i = 0; i < 6; i++) {
      const link = new THREE.Mesh(linkGeo, goldBrassMat);
      link.position.y = -0.27 - i * 0.09;
      link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
      pivotGroup.add(link);
    }

    // 3. Lamp head group hanging from the brass chain
    const headGroup = new THREE.Group();
    headGroup.position.set(0, -0.82, 0);
    pivotGroup.add(headGroup);

    // Ornate multi-tiered brass crown cap
    const holderPts = [
      new THREE.Vector2(0.01, 0.08),
      new THREE.Vector2(0.08, 0.08),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.095, -0.04),
      new THREE.Vector2(0.18, -0.1),
      new THREE.Vector2(0.16, -0.18),
      new THREE.Vector2(0.28, -0.27),
      new THREE.Vector2(0.24, -0.3),
    ];
    const holder = new THREE.Mesh(track(new THREE.LatheGeometry(holderPts, 40)), goldBrassMat);
    headGroup.add(holder);

    // Upper collar ring with tiny pearl-gold beads
    const collarRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.255, 0.018, 14, 40)),
      agedBrassMat
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = -0.265;
    headGroup.add(collarRing);

    const beadGeo = track(new THREE.SphereGeometry(0.022, 12, 10));
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI * 2) / 12;
      const bead = new THREE.Mesh(beadGeo, goldBrassMat);
      bead.position.set(Math.cos(angle) * 0.27, -0.27, Math.sin(angle) * 0.27);
      headGroup.add(bead);
    }

    // 4. Sculpted royal emerald stained-glass dome
    const shadePts = [
      new THREE.Vector2(0.23, -0.27),
      new THREE.Vector2(0.49, -0.35),
      new THREE.Vector2(0.8, -0.52),
      new THREE.Vector2(1.06, -0.74),
      new THREE.Vector2(1.2, -0.94),
      new THREE.Vector2(1.24, -1.01),
    ];
    const shadeGeo = track(new THREE.LatheGeometry(shadePts, 56));
    const shadeOuter = new THREE.Mesh(shadeGeo, emeraldShadeOuterMat);
    headGroup.add(shadeOuter);

    // 5. Inner warm golden reflector dome
    const innerPts = shadePts.map((v) => new THREE.Vector2(v.x * 0.985, v.y - 0.008));
    const shadeInner = new THREE.Mesh(track(new THREE.LatheGeometry(innerPts, 56)), shadeInnerMat);
    headGroup.add(shadeInner);

    // 6. Eight sculpted brass meridian ribs curving over the emerald glass
    const ribCurvePts = shadePts.map((v) => new THREE.Vector3(v.x + 0.012, v.y, 0));
    const ribCurve = new THREE.CatmullRomCurve3(ribCurvePts);
    const ribGeo = track(new THREE.TubeGeometry(ribCurve, 24, 0.014, 8, false));
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(ribGeo, goldBrassMat);
      rib.rotation.y = (i * Math.PI * 2) / 8;
      headGroup.add(rib);
    }

    // 7. Rolled double brass bottom rim + scalloped gold teardrops
    const rimRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.238, 0.026, 16, 64)),
      goldBrassMat
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = -1.008;
    headGroup.add(rimRing);

    const dropGeo = track(new THREE.OctahedronGeometry(0.032, 0));
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI * 2) / 16;
      const drop = new THREE.Mesh(dropGeo, goldBrassMat);
      drop.scale.set(0.75, 1.4, 0.75);
      drop.position.set(Math.cos(angle) * 1.232, -1.072, Math.sin(angle) * 1.232);
      headGroup.add(drop);
    }

    // 8. Glowing Edison bulb, filament, and radiant golden halo sprite
    const bulbScrew = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.088, 0.088, 0.13, 20)),
      agedBrassMat
    );
    bulbScrew.position.y = -0.6;
    headGroup.add(bulbScrew);

    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.23, 28, 24)), bulbGlassMat);
    bulb.scale.set(1, 1.14, 1);
    bulb.position.y = -0.87;
    headGroup.add(bulb);

    const filament = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.08, 0.012, 10, 24)),
      filamentMat
    );
    filament.position.y = -0.87;
    headGroup.add(filament);

    const haloTex = track(
      createSoftGlowTexture(
        'rgba(255, 248, 215, 0.95)',
        'rgba(255, 205, 95, 0.48)',
        'rgba(255, 180, 60, 0)'
      )
    );
    const haloMat = track(
      new THREE.SpriteMaterial({
        map: haloTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.92,
      })
    );
    const bulbHalo = new THREE.Sprite(haloMat);
    bulbHalo.scale.set(1.55, 1.55, 1);
    bulbHalo.position.set(0, -0.92, 0.08);
    headGroup.add(bulbHalo);

    // 9. Ornate pull chain with golden crescent finial
    const pullChain = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 8)),
      goldBrassMat
    );
    pullChain.position.set(0.54, -1.2, 0.15);
    headGroup.add(pullChain);

    const pullBead = new THREE.Mesh(track(new THREE.SphereGeometry(0.045, 16, 14)), goldBrassMat);
    pullBead.scale.set(1, 1.35, 1);
    pullBead.position.set(0.54, -1.46, 0.15);
    headGroup.add(pullBead);

    // Dynamic warm lights attached to the bulb
    const bulbPointLight = new THREE.PointLight(0xffcb66, 12.5, 13, 1.5);
    bulbPointLight.position.set(0, -0.98, 0.25);
    headGroup.add(bulbPointLight);

    const spotLight = new THREE.SpotLight(0xffdc8f, 18, 16, Math.PI / 3.0, 0.9, 1.25);
    spotLight.position.set(0, -0.92, 0);
    spotLight.target.position.set(0, -4.5, 0.4);
    headGroup.add(spotLight);
    headGroup.add(spotLight.target);

    // Dual-layer volumetric light cone (bright inner core + wide soft wash)
    const coneUniformsOuter = {
      uIntensity: { value: lampOnRef.current ? 1.0 : 0.0 },
      uOpacityScale: { value: 0.34 },
      uColorTop: { value: new THREE.Color(0xffe6a6) },
      uColorBottom: { value: new THREE.Color(0xd9a84a) },
    };
    const coneMatOuter = track(
      new THREE.ShaderMaterial({
        uniforms: coneUniformsOuter,
        vertexShader: CONE_VERTEX_SHADER,
        fragmentShader: CONE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    const coneOuter = new THREE.Mesh(
      track(new THREE.ConeGeometry(3.25, 4.1, 48, 1, true)),
      coneMatOuter
    );
    coneOuter.position.set(0, -2.98, 0);
    headGroup.add(coneOuter);

    const coneUniformsInner = {
      uIntensity: { value: lampOnRef.current ? 1.0 : 0.0 },
      uOpacityScale: { value: 0.42 },
      uColorTop: { value: new THREE.Color(0xfff4cf) },
      uColorBottom: { value: new THREE.Color(0xf2c66d) },
    };
    const coneMatInner = track(
      new THREE.ShaderMaterial({
        uniforms: coneUniformsInner,
        vertexShader: CONE_VERTEX_SHADER,
        fragmentShader: CONE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    const coneInner = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.9, 3.3, 40, 1, true)),
      coneMatInner
    );
    coneInner.position.set(0, -2.6, 0);
    headGroup.add(coneInner);

    // Floating golden dust motes shimmering in the lamp beam
    const moteCount = 58;
    const motePos = new Float32Array(moteCount * 3);
    const moteBase = new Float32Array(moteCount * 3);
    const motePhases = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const y = -1.05 - Math.random() * 2.4;
      const spread = 0.72 + Math.abs(y + 1.05) * 0.56;
      const r = Math.random() * spread;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.55;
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
    const dotTex = track(createSoftGlowTexture());
    const moteMat = track(
      new THREE.PointsMaterial({
        size: 0.088,
        map: dotTex,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        color: 0xffeba8,
      })
    );
    const motes = new THREE.Points(moteGeo, moteMat);
    headGroup.add(motes);

    const targetTilt = { x: 0, z: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      targetTilt.z = -nx * 0.08;
      targetTilt.x = ny * 0.032;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 160;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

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

      const swayZ = prefersReduced ? 0 : Math.sin(elapsed * 2.25) * 0.072;
      const swayX = prefersReduced ? 0 : Math.cos(elapsed * 1.55) * 0.024;
      pivotGroup.rotation.z = THREE.MathUtils.damp(
        pivotGroup.rotation.z,
        swayZ + targetTilt.z,
        5.2,
        dt
      );
      pivotGroup.rotation.x = THREE.MathUtils.damp(
        pivotGroup.rotation.x,
        swayX + targetTilt.x,
        5.2,
        dt
      );

      const flicker = prefersReduced
        ? 1
        : 0.985 + Math.sin(elapsed * 7.2) * 0.012 + Math.sin(elapsed * 17.5) * 0.007;
      const p = power * flicker;

      emeraldShadeOuterMat.emissiveIntensity = 1.15 * p;
      shadeInnerMat.emissiveIntensity = 3.0 * p;
      bulbGlassMat.emissiveIntensity = 3.9 * p;
      haloMat.opacity = 0.98 * p;
      const haloScale = 1.72 + (prefersReduced ? 0 : Math.sin(elapsed * 3.0) * 0.11);
      bulbHalo.scale.set(haloScale, haloScale, 1);
      filamentMat.color.setHex(p > 0.25 ? 0xfffbe8 : 0x5c5240);
      bulbPointLight.intensity = 18.5 * p;
      spotLight.intensity = 26.5 * p;
      coneUniformsOuter.uIntensity.value = p;
      coneUniformsInner.uIntensity.value = p;
      moteMat.opacity = 0.92 * p;

      if (!prefersReduced) {
        const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < moteCount; i++) {
          const ph = motePhases[i];
          arr[i * 3] = moteBase[i * 3] + Math.sin(elapsed * 0.6 + ph) * 0.16;
          arr[i * 3 + 1] = moteBase[i * 3 + 1] + Math.cos(elapsed * 0.38 + ph) * 0.09;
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
        <div className="w-[3px] h-8 bg-gradient-to-b from-[#E5BC5E] to-[#9B7428]" />
        <div className="w-8 h-3 rounded-t-md bg-[#D4AD5A]" />
        <div className="w-40 h-14 rounded-t-full bg-gradient-to-b from-[#167B61] via-[#0F5C49] to-[#08382C] border-b-[3px] border-[#E5BC5E] shadow-[0_8px_24px_rgba(0,0,0,0.5)] relative overflow-hidden">
          <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(45deg,#F6DF9C_0px,#F6DF9C_1px,transparent_1px,transparent_12px)]" />
        </div>
        <div
          className={`w-10 h-10 -mt-5 rounded-full transition-opacity duration-500 ${
            lampOn
              ? 'bg-[#FFF3CC] shadow-[0_0_52px_22px_rgba(255,208,102,0.62)] opacity-100'
              : 'bg-[#454D49] opacity-40'
          }`}
        />
        <div
          className={`w-72 h-28 -mt-3 transition-opacity duration-500 ${
            lampOn ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(ellipse at top, rgba(255,220,130,0.4) 0%, rgba(255,200,100,0.14) 48%, rgba(7,24,20,0) 78%)',
          }}
        />
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full" aria-hidden="true" />;
}
