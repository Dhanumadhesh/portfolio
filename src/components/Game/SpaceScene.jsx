import { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Bloom, SMAA } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGame } from '../../store';
import { PLANETS, SUN_DIR } from '../../data/planets';
import { ASTEROIDS } from '../../game/asteroids';
import { ship, world } from '../../game/state';
import { skyVert, skyFrag, galaxyVert, galaxyFrag, glowFrag } from '../../game/shaders';
import Planet from './Planet';
import Spaceship from './Spaceship';
import CameraController from './CameraController';
import CollisionSystem from './CollisionSystem';
import Explosion from './Explosion';

// Global clock: scaled sim time (slow-motion on impact), real time, shake decay, flash reset.
function Clock() {
  useFrame((_, delta) => {
    const phase = useGame.getState().phase;
    const running = phase !== 'paused';
    const raw = Math.min(delta, world.maxDt * 2);
    world.raw = running ? raw : 0;
    if (world.slowT >= 0 && running) {
      world.slowT += raw; const t = world.slowT;
      if (t < 1.3) world.timeScale = 0.22;
      else if (t < 2.7) { const k = (t - 1.3) / 1.4; world.timeScale = 0.22 + 0.78 * k * k * (3 - 2 * k); }
      else { world.timeScale = 1; world.slowT = -1; }
    }
    world.dt = running ? Math.min(delta, world.maxDt) * world.timeScale : 0;
    world.time += world.dt;
    world.shake *= Math.exp(-2.4 * world.raw);
    world.fovKick *= Math.exp(-3.0 * world.raw);
    world.flash.intensity = 0;
  }, -3);
  return null;
}

// Bakes nebula + milky way + galaxies + sun into a cubemap ONCE (zero per-frame cost).
function Sky() {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const rt = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: false });
    const bake = new THREE.Scene();
    bake.add(new THREE.Mesh(new THREE.SphereGeometry(60, 32, 16),
      new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false })));
    const add = (dir, size, mat) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      m.position.copy(dir.clone().normalize().multiplyScalar(45)); m.scale.setScalar(size);
      m.lookAt(0, 0, 0); return m;
    };
    const galaxy = (tint, seed) => new THREE.ShaderMaterial({ vertexShader: galaxyVert, fragmentShader: galaxyFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTint: { value: new THREE.Color(tint) }, uSeed: { value: seed } } });
    const g1 = add(new THREE.Vector3(-0.8, 0.35, -0.5), 9, galaxy('#6a8cff', 1.2)); g1.rotateZ(0.6);
    const g2 = add(new THREE.Vector3(0.7, 0.5, -0.6), 6, galaxy('#c186ff', 4.1)); g2.rotateZ(2.1);
    const g3 = add(new THREE.Vector3(0.1, -0.55, -0.85), 7, galaxy('#6ee0ff', 7.3)); g3.rotateZ(4.0);
    const sunGlow = (c, s, p) => add(SUN_DIR, s, new THREE.ShaderMaterial({ vertexShader: galaxyVert, fragmentShader: glowFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color(c) }, uPow: { value: p } } }));
    bake.add(g1, g2, g3, sunGlow('#ffb870', 30, 3.0), sunGlow('#fff4e0', 5, 1.5));
    const cc = new THREE.CubeCamera(0.1, 200, rt);
    cc.update(gl, bake);
    scene.background = rt.texture;
    return () => { scene.background = null; rt.dispose(); };
  }, [gl, scene]);
  return null;
}

function Stars() {
  const group = useRef();
  const { gl } = useThree();
  const geo = useMemo(() => {
    const N = 5200; const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), ph = new Float32Array(N);
    const tints = [[0.8, 0.88, 1], [1, 1, 1], [1, 0.92, 0.78], [0.7, 0.8, 1], [1, 0.8, 0.7]];
    const v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
      v.set(s * Math.cos(t), u, s * Math.sin(t)).multiplyScalar(4000);
      pos.set([v.x, v.y, v.z], i * 3);
      const c = tints[(Math.random() * tints.length) | 0]; const br = 0.35 + Math.pow(Math.random(), 2.5) * 1.4;
      col.set([c[0] * br, c[1] * br, c[2] * br], i * 3);
      size[i] = 1.1 + Math.pow(Math.random(), 6) * 3.2; ph[i] = Math.random() * 6.28;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    return g;
  }, []);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uDpr: { value: 1 } }), []);
  useFrame(({ camera, clock }) => {
    group.current.position.copy(camera.position);
    uniforms.uTime.value = clock.elapsedTime; uniforms.uDpr.value = gl.getPixelRatio();
  });
  return (
    <group ref={group}>
      <points geometry={geo} frustumCulled={false}>
        <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`attribute vec3 aColor; attribute float aSize; attribute float aPh; uniform float uTime; uniform float uDpr; varying vec3 vC;
            void main(){ vC = aColor*(0.8+0.2*sin(uTime*(0.6+aSize*.4)+aPh)); gl_PointSize = aSize*uDpr; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
          fragmentShader={`varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.0; if(d>1.0) discard; gl_FragColor=vec4(vC*(1.0-d*d), 1.0); }`} />
      </points>
    </group>
  );
}

// Drifting dust around the ship (wrapped on the GPU) — gives parallax so speed is felt.
function SpaceDust() {
  const SIZE = 160;
  const geo = useMemo(() => {
    const N = 900; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) pos[i] = Math.random() * SIZE;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, []);
  const uniforms = useMemo(() => ({ uO: { value: new THREE.Vector3() }, uDpr: { value: 1 }, uBoost: { value: 0 } }), []);
  const { gl } = useThree();
  useFrame(() => { uniforms.uO.value.copy(ship.position); uniforms.uDpr.value = gl.getPixelRatio(); uniforms.uBoost.value = ship.boostAmt; });
  return (
    <points geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`uniform vec3 uO; uniform float uDpr; uniform float uBoost; varying float vA;
          void main(){ vec3 p = mod(position-uO, ${SIZE.toFixed(1)}) - ${(SIZE / 2).toFixed(1)}; vA = 1.0-smoothstep(${(SIZE * 0.28).toFixed(1)}, ${(SIZE * 0.5).toFixed(1)}, length(p));
            vec4 mv = viewMatrix*vec4(p+uO,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = (1.3+uBoost*.8)*uDpr; }`}
        fragmentShader={`varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.0; if(d>1.0) discard; gl_FragColor=vec4(vec3(.55,.75,1.0)*vA*(1.0-d)*1.1, 1.0); }`} />
    </points>
  );
}

function AsteroidField() {
  const mesh = useRef();
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      const k = 0.78 + 0.3 * Math.abs(Math.sin(v.x * 5.3 + v.y * 2.1) * Math.cos(v.z * 4.7 + v.x * 1.3));
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    g.computeVertexNormals(); return g;
  }, []);
  const d = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    ASTEROIDS.forEach((a, i) => { c.setRGB(a.shade * 1.05, a.shade * 0.92, a.shade * 0.82); mesh.current.setColorAt(i, c); });
    mesh.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame(() => {
    const t = world.time;
    for (let i = 0; i < ASTEROIDS.length; i++) {
      const a = ASTEROIDS[i];
      d.position.set(a.x, a.y, a.z); d.rotation.set(a.rx + a.spin * t, a.ry + a.spin * 0.7 * t, a.rz);
      d.scale.set(a.r * a.sx, a.r * a.sy, a.r * a.sz); d.updateMatrix(); mesh.current.setMatrixAt(i, d.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[geo, null, ASTEROIDS.length]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.95} metalness={0.05} flatShading />
    </instancedMesh>
  );
}

// One permanent point light (so the shader program never recompiles) driven by the explosion system.
function ExplosionLight() {
  const l = useRef();
  useFrame(() => {
    l.current.position.copy(world.flash.pos);
    l.current.color.copy(world.flash.color);
    l.current.intensity = world.flash.intensity;
  }, 0);
  return <pointLight ref={l} intensity={0} distance={700} decay={2} />;
}

function Explosions() {
  const explosions = useGame((s) => s.explosions);
  const [warm, setWarm] = useState(true);
  return (
    <>
      {warm && <Explosion warm planetId="earth" onDone={() => setWarm(false)} />}
      {explosions.map((e) => <Explosion key={e.key} exKey={e.key} planetId={e.planetId} />)}
    </>
  );
}

export default function SpaceScene() {
  const [dpr, setDpr] = useState(1.4);
  return (
    <Canvas className="scene" dpr={dpr} camera={{ fov: 62, near: 0.3, far: 12000, position: [0, 3, 10] }}
      gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping }}>
      <PerformanceMonitor onChange={({ factor }) => setDpr(1 + factor * 0.75)} />
      <Clock />
      <Sky />
      <ambientLight intensity={0.22} color="#5a6cff" />
      <directionalLight position={SUN_DIR.clone().multiplyScalar(200)} intensity={2.6} color="#fff1e0" />
      <ExplosionLight />
      <Suspense fallback={null}>
        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={2.2} color="#7fb2ff" position={[-6, 4, -6]} scale={[12, 8, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#b074ff" position={[6, -3, 5]} scale={[10, 6, 1]} />
          <Lightformer form="rect" intensity={3.0} color="#ffffff" position={[3, 6, 8]} scale={[8, 4, 1]} />
        </Environment>
      </Suspense>
      <Stars />
      <SpaceDust />
      <AsteroidField />
      {PLANETS.map((p) => <Planet key={p.id} def={p} />)}
      <Spaceship />
      <CollisionSystem />
      <CameraController />
      <Explosions />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.95} luminanceThreshold={0.85} luminanceSmoothing={0.25} mipmapBlur />
        <SMAA />
      </EffectComposer>
    </Canvas>
  );
}
