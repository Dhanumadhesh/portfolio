import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PLANET_MAP } from '../../data/planets';
import { world } from '../../game/state';
import { useGame } from '../../store';
import { playExplosion } from '../../game/audio';
import { atmoVert, galaxyVert, glowFrag } from '../../game/shaders';

const DELAY = 0.5;  // real seconds the planet cracks/glows before it bursts
const LIFE = 8;     // simulated seconds the debris lives
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rndUnit(v) { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); return v.set(s * Math.cos(t), u, s * Math.sin(t)); }

const partVert = /* glsl */ `
attribute vec3 aVel; attribute vec3 aRand;
uniform float uTime; uniform float uScale; uniform float uR;
varying float vAge; varying float vMix;
void main(){
  float life = 2.5 + aRand.x*4.5;
  float age = clamp(uTime/life, 0.0, 1.0);
  float k = 0.45;
  vec3 p = position + aVel*(1.0-exp(-k*uTime))/k;
  vec4 mv = modelViewMatrix*vec4(p,1.0);
  gl_Position = projectionMatrix*mv;
  float sz = uR*(0.012 + 0.085*pow(aRand.y,3.0));
  float fade = 1.0-smoothstep(0.55,1.0,age);
  float grow = 1.0 + 1.6*smoothstep(0.0,0.25,age);
  gl_PointSize = clamp(sz*grow*fade*uScale/max(-mv.z,0.1), 0.0, 140.0);
  vAge = age; vMix = aRand.z;
}`;
const partFrag = /* glsl */ `
uniform vec3 uMid; uniform vec3 uTint;
varying float vAge; varying float vMix;
void main(){
  float d = length(gl_PointCoord-.5)*2.0;
  if(d>1.0) discard;
  float a = pow(1.0-d, 1.4);
  vec3 col = mix(vec3(1.0,.96,.85), uMid, smoothstep(0.0,.22,vAge));
  col = mix(col, uTint, smoothstep(.2,.8,vAge)*vMix);
  float br = 2.6*(1.0-vAge)+.35;
  gl_FragColor = vec4(col*br, a*(1.0-vAge*.7));
}`;
const shellFrag = /* glsl */ `
uniform float uP; uniform vec3 uColor;
varying vec3 vN; varying vec3 vV; varying vec3 vNW;
void main(){
  float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 2.2);
  float a = f*pow(1.0-uP,1.6);
  gl_FragColor = vec4(uColor*2.2*a, a);
}`;
const ringFrag = /* glsl */ `
uniform float uP; uniform vec3 uColor;
varying vec2 vUv;
void main(){
  float d = length(vUv-.5)*2.0;
  float ring = smoothstep(.78,.93,d)*smoothstep(1.0,.94,d);
  float a = ring*pow(1.0-uP,1.3);
  gl_FragColor = vec4(uColor*2.8*a, a);
}`;

const dummy = new THREE.Object3D();
const qa = new THREE.Quaternion();
const _v = new THREE.Vector3();
const ADD = THREE.AdditiveBlending;

export default function Explosion({ planetId, exKey, warm = false, onDone }) {
  const def = PLANET_MAP[planetId];
  const R = warm ? 0.001 : def.radius;
  const pal = def.palette;
  const { camera, size, gl } = useThree();
  const root = useRef(); const chunks = useRef(); const chunkMat = useRef();
  const shell = useRef(); const ring1 = useRef(); const ring2 = useRef(); const flash = useRef();
  const st = useRef({ raw: 0, t: 0, burst: false, frames: 0 });

  const uniforms = useMemo(() => ({
    part: { uTime: { value: 0 }, uScale: { value: 500 }, uR: { value: R }, uMid: { value: new THREE.Color(pal.mid) }, uTint: { value: new THREE.Color(pal.tint) } },
    shell: { uP: { value: 0 }, uColor: { value: new THREE.Color(pal.tint).lerp(new THREE.Color('#ffffff'), 0.45) } },
    ring1: { uP: { value: 0 }, uColor: { value: new THREE.Color(def.hot) } },
    ring2: { uP: { value: 0 }, uColor: { value: new THREE.Color(pal.mid) } },
    flash: { uColor: { value: new THREE.Color(1, 1, 1) }, uPow: { value: 2.2 } },
  }), [def, R, pal]);

  // GPU particle cloud (motion computed in the vertex shader)
  const N = 1700;
  const particleGeo = useMemo(() => {
    const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), rnd = new Float32Array(N * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      rndUnit(v); const r = R * Math.cbrt(Math.random()) * 0.95;
      pos.set([v.x * r, v.y * r, v.z * r], i * 3);
      const sp = R * (0.4 + Math.pow(Math.random(), 0.7) * 3.0);
      vel.set([v.x * sp + (Math.random() - 0.5) * R * 0.3, v.y * sp + (Math.random() - 0.5) * R * 0.3, v.z * sp + (Math.random() - 0.5) * R * 0.3], i * 3);
      rnd.set([Math.random(), Math.random(), Math.random()], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 3));
    return g;
  }, [R]);

  // Rocky 3D fragments
  const CH = 130;
  const chunkData = useMemo(() => {
    const out = []; const v = new THREE.Vector3();
    for (let i = 0; i < CH; i++) {
      const big = i < 34;
      rndUnit(v);
      const r = R * (big ? 0.1 + 0.7 * Math.random() : 0.2 + 0.8 * Math.random());
      const sp = R * (big ? 0.35 + 0.7 * Math.random() : 0.7 + 2.1 * Math.random());
      const sc = R * (big ? 0.12 + 0.22 * Math.random() : 0.025 + 0.06 * Math.random());
      out.push({
        p0: v.clone().multiplyScalar(r), vel: v.clone().multiplyScalar(sp),
        axis: rndUnit(new THREE.Vector3()), w: (Math.random() - 0.5) * (big ? 2.2 : 6),
        q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28)),
        s: new THREE.Vector3(sc * (0.6 + Math.random() * 0.8), sc * (0.6 + Math.random() * 0.8), sc * (0.6 + Math.random() * 0.8)),
      });
    }
    return out;
  }, [R]);

  useLayoutEffect(() => {
    const a = new THREE.Color(pal.chunkA), b = new THREE.Color(pal.chunkB), c = new THREE.Color();
    for (let i = 0; i < CH; i++) {
      c.copy(a).lerp(b, Math.random()).multiplyScalar(0.7 + Math.random() * 0.9);
      chunks.current.setColorAt(i, c);
      dummy.position.set(0, 0, 0); dummy.scale.setScalar(0); dummy.updateMatrix();
      chunks.current.setMatrixAt(i, dummy.matrix);
    }
    chunks.current.instanceColor.needsUpdate = true;
    chunks.current.instanceMatrix.needsUpdate = true;
    return () => particleGeo.dispose();
  }, [pal, particleGeo]);

  useFrame(() => {
    const s = st.current; const store = useGame.getState();
    uniforms.part.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));

    if (warm) { // invisible pre-render so shaders compile before the first real explosion
      s.frames++; if (s.frames > 80) onDone?.(); return;
    }

    if (!s.burst) {
      s.raw += world.raw;
      world.crack[planetId] = Math.min(1, s.raw / DELAY);
      world.flash.pos.copy(def.vec);
      world.flash.color.set(pal.mid);
      world.flash.intensity = Math.max(world.flash.intensity, 1.2 * R * R * Math.pow(world.crack[planetId], 2));
      if (s.raw < DELAY) return;
      // ── BURST ──
      s.burst = true; world.burst[planetId] = true;
      world.shake = 1; world.fovKick = 1;
      store.bumpFlash(); playExplosion(store.sound);
      root.current.visible = true;
      ring1.current.lookAt(camera.position);
      ring2.current.lookAt(camera.position); ring2.current.rotateX(1.15); ring2.current.rotateZ(0.6);
    }

    s.t += world.dt; const t = s.t;
    uniforms.part.uTime.value = t;

    // fragments
    const k = 0.35; const drag = (1 - Math.exp(-k * t)) / k;
    const shrink = 1 - smooth(LIFE - 1.8, LIFE, t);
    for (let i = 0; i < CH; i++) {
      const c = chunkData[i];
      dummy.position.set(c.p0.x + c.vel.x * drag, c.p0.y + c.vel.y * drag, c.p0.z + c.vel.z * drag);
      qa.setFromAxisAngle(c.axis, c.w * t);
      dummy.quaternion.copy(qa).multiply(c.q0);
      dummy.scale.copy(c.s).multiplyScalar(shrink);
      dummy.updateMatrix();
      chunks.current.setMatrixAt(i, dummy.matrix);
    }
    chunks.current.instanceMatrix.needsUpdate = true;
    chunkMat.current.emissiveIntensity = 0.05 + 3.4 * Math.exp(-t * 1.1);

    // shockwaves + flash
    const p1 = Math.min(1, t / 2.2), p2 = Math.min(1, t / 3.0), p3 = Math.min(1, t / 1.1), p4 = Math.min(1, (t - 0.35) / 3.2);
    uniforms.shell.uP.value = p1; shell.current.scale.setScalar(R * (1 + 7 * easeOut(p1)));
    uniforms.ring1.uP.value = p2; ring1.current.scale.setScalar(R * (1.1 + 15 * easeOut(p2)));
    uniforms.ring2.uP.value = Math.max(0, p4); ring2.current.scale.setScalar(R * (1.1 + 13 * easeOut(Math.max(0, p4))));
    ring2.current.visible = t > 0.35;
    const fl = Math.pow(1 - p3, 2.0) * 4.5;
    uniforms.flash.uColor.value.setRGB(fl, fl * 0.9, fl * 0.75);
    flash.current.scale.setScalar(R * (3 + 10 * easeOut(p3)));
    flash.current.quaternion.copy(camera.quaternion);
    flash.current.visible = p3 < 1;

    world.flash.pos.copy(def.vec);
    world.flash.color.set(pal.mid);
    world.flash.intensity = Math.max(world.flash.intensity, 10 * R * R * Math.exp(-t * 2.0));

    if (t > LIFE + 0.3) onDone ? onDone() : store.removeExplosion(exKey);
  }, -1);

  const pos = warm ? [0, 0, 3000] : def.position;
  return (
    <group ref={root} position={pos} visible={warm}>
      <points geometry={particleGeo} frustumCulled={false}>
        <shaderMaterial uniforms={uniforms.part} vertexShader={partVert} fragmentShader={partFrag} transparent depthWrite={false} blending={ADD} />
      </points>
      <instancedMesh ref={chunks} args={[null, null, CH]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial ref={chunkMat} color="#ffffff" roughness={0.85} metalness={0.15} flatShading emissive={pal.mid} emissiveIntensity={3} />
      </instancedMesh>
      <mesh ref={shell} frustumCulled={false}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial uniforms={uniforms.shell} vertexShader={atmoVert} fragmentShader={shellFrag} transparent depthWrite={false} blending={ADD} side={THREE.FrontSide} />
      </mesh>
      <mesh ref={ring1} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial uniforms={uniforms.ring1} vertexShader={galaxyVert} fragmentShader={ringFrag} transparent depthWrite={false} blending={ADD} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring2} frustumCulled={false} visible={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial uniforms={uniforms.ring2} vertexShader={galaxyVert} fragmentShader={ringFrag} transparent depthWrite={false} blending={ADD} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={flash} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial uniforms={uniforms.flash} vertexShader={galaxyVert} fragmentShader={glowFrag} transparent depthWrite={false} blending={ADD} />
      </mesh>
    </group>
  );
}
