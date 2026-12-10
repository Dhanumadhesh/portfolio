import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { input, ship, world } from '../../game/state';
import { useGame } from '../../store';

const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _t = new THREE.Vector3();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// mouse offset from screen centre → steering, with a deadzone + soft curve for fine control
const dz = (m) => { const a = Math.abs(m); return a < 0.07 ? 0 : Math.sign(m) * Math.pow((a - 0.07) / 0.93, 1.35); };

const MAX_SPEED = 75;     // units / s cruising
const BOOST_MULT = 2.5;

function wingGeometry() {
  const s = new THREE.Shape();
  // shape-y = forward; after rotateX(-90°) world z = -shape-y
  s.moveTo(0.35, 0.45); s.lineTo(2.15, -0.85); s.lineTo(2.15, -1.2); s.lineTo(0.35, -1.0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false });
  g.rotateX(-Math.PI / 2); g.translate(0, -0.035, 0);
  return g;
}

function flameGeo() { const g = new THREE.ConeGeometry(0.17, 1, 14); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return g; }

function ShipModel({ flames }) {
  const wing = useMemo(wingGeometry, []);
  const flame = useMemo(flameGeo, []);
  const hull = { color: '#aab6c8', metalness: 0.85, roughness: 0.3 };
  const dark = { color: '#1b2233', metalness: 0.7, roughness: 0.4 };
  return (
    <group>
      {/* fuselage */}
      <mesh position={[0, 0, -0.3]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.62]}>
        <cylinderGeometry args={[0.13, 0.44, 2.8, 14]} /><meshStandardMaterial {...hull} />
      </mesh>
      <mesh position={[0, 0, -2.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.62]}>
        <coneGeometry args={[0.13, 0.8, 14]} /><meshStandardMaterial {...dark} />
      </mesh>
      {/* cockpit canopy */}
      <mesh position={[0, 0.17, -0.65]} scale={[0.34, 0.27, 0.85]}>
        <sphereGeometry args={[1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#0c2a3a" emissive="#12b5e6" emissiveIntensity={0.7} metalness={1} roughness={0.08} />
      </mesh>
      {/* wings (left + mirrored right) */}
      <mesh geometry={wing}><meshStandardMaterial {...hull} /></mesh>
      <mesh geometry={wing} scale={[-1, 1, 1]}><meshStandardMaterial {...hull} /></mesh>
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[s * 2.1, 0, 0.82]}><boxGeometry args={[0.06, 0.1, 0.55]} /><meshBasicMaterial color={[0.3, 1.6, 3.0]} toneMapped={false} /></mesh>
          <mesh position={[s * 2.17, 0, 0.95]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color={s > 0 ? [0.2, 3, 0.4] : [3, 0.2, 0.2]} toneMapped={false} /></mesh>
          <mesh position={[s * 1.15, 0.045, 0.35]} rotation={[0, s * -0.42, 0]}><boxGeometry args={[0.7, 0.03, 0.06]} /><meshBasicMaterial color={[0.3, 1.5, 3]} toneMapped={false} /></mesh>
          {/* engine nacelle */}
          <mesh position={[s * 0.62, -0.04, 0.95]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.21, 0.25, 1.1, 14]} /><meshStandardMaterial {...dark} /></mesh>
          <mesh position={[s * 0.62, -0.04, 1.51]}><circleGeometry args={[0.2, 16]} /><meshBasicMaterial color={[0.6, 1.8, 3.4]} toneMapped={false} side={THREE.DoubleSide} /></mesh>
          <mesh ref={(m) => { if (m) flames.current[s > 0 ? 0 : 1] = m; }} position={[s * 0.62, -0.04, 1.52]} geometry={flame}>
            <meshBasicMaterial color={[0.35, 1.0, 3.2]} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh ref={(m) => { if (m) flames.current[s > 0 ? 2 : 3] = m; }} position={[s * 0.62, -0.04, 1.52]} geometry={flame} scale={[0.5, 0.5, 0.6]}>
            <meshBasicMaterial color={[2.2, 2.6, 3.4]} transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* dorsal fin + belly accent */}
      <mesh position={[0, 0.33, 0.7]}><boxGeometry args={[0.05, 0.42, 0.85]} /><meshStandardMaterial {...dark} /></mesh>
      <mesh position={[0, 0.54, 0.95]}><boxGeometry args={[0.06, 0.04, 0.5]} /><meshBasicMaterial color={[0.3, 1.6, 3]} toneMapped={false} /></mesh>
      <mesh position={[0, -0.2, 0.1]}><boxGeometry args={[0.35, 0.05, 1.6]} /><meshBasicMaterial color={[0.2, 1.1, 2.4]} toneMapped={false} /></mesh>
    </group>
  );
}

// Engine exhaust: world-space particles left behind the ship → real sense of thrust & motion
function EngineTrail() {
  const N = 260;
  const ref = useRef();
  const data = useMemo(() => ({ pos: new Float32Array(N * 3), age: new Float32Array(N).fill(1), vel: new Float32Array(N * 3), idx: 0, acc: 0 }), []);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAge', new THREE.BufferAttribute(data.age, 1).setUsage(THREE.DynamicDrawUsage));
    return g;
  }, [data]);
  const { size, gl, camera } = useThree();
  const uniforms = useMemo(() => ({ uScale: { value: 500 } }), []);
  useFrame(() => {
    const dt = world.dt; if (dt <= 0) return;
    uniforms.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    const rate = 40 + ship.thr * 90 + ship.boostAmt * 240;
    data.acc += rate * dt * 2;
    while (data.acc >= 1) {
      data.acc -= 1;
      for (const sx of [0.62, -0.62]) {
        const i = data.idx; data.idx = (i + 1) % N;
        _t.set(sx + (Math.random() - 0.5) * 0.08, -0.04 + (Math.random() - 0.5) * 0.08, 1.55).applyQuaternion(ship.quaternion).add(ship.position);
        data.pos[i * 3] = _t.x; data.pos[i * 3 + 1] = _t.y; data.pos[i * 3 + 2] = _t.z;
        data.age[i] = 0;
      }
    }
    for (let i = 0; i < N; i++) data.age[i] = Math.min(1, data.age[i] + dt / (0.55 + ship.boostAmt * 0.35));
    geo.attributes.position.needsUpdate = true; geo.attributes.aAge.needsUpdate = true;
  }, -1);
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending}
        vertexShader={`attribute float aAge; uniform float uScale; varying float vA;
          void main(){ vA=aAge; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv;
            float s = (1.0-aAge)*(0.26+aAge*.1); gl_PointSize = aAge>=1.0 ? 0.0 : s*uScale/max(-mv.z,.1); }`}
        fragmentShader={`varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.0; if(d>1.0) discard;
          vec3 c=mix(vec3(1.6,2.4,3.4), vec3(.25,.35,1.6), smoothstep(0.,.6,vA)); c=mix(c, vec3(.5,.1,.9), smoothstep(.5,1.,vA));
          gl_FragColor=vec4(c*(1.0-d)*1.2, (1.0-d)*(1.0-vA)); }`} />
    </points>
  );
}

export default function Spaceship() {
  const root = useRef(); const body = useRef(); const flames = useRef([null, null, null, null]);

  useFrame(() => {
    const dt = world.dt; const st = useGame.getState();
    // controls lock briefly during the impact slow-motion so the player watches the planet die
    const controllable = st.phase === 'playing' && !st.reveal && world.slowT < 0;

    if (dt > 0 && st.phase !== 'intro') {
      ship.prev.copy(ship.position);
      let thr = 0, strafe = 0, boost = false, sx = 0, sy = 0;
      if (controllable) {
        if (input.forward) thr += 1;
        if (input.back) thr -= 0.55;
        if (input.right) strafe += 1;
        if (input.left) strafe -= 1;
        boost = input.boost;
        if (boost) thr = Math.max(thr, 1);
        if (world.needRecenter && Math.abs(input.mx) < 0.28 && Math.abs(input.my) < 0.28) world.needRecenter = false;
        if (!world.needRecenter) { sx = dz(input.mx); sy = dz(input.my); }
      }
      const ks = 1 - Math.exp(-dt * 7);
      ship.steerX += (sx - ship.steerX) * ks; ship.steerY += (sy - ship.steerY) * ks;
      ship.yaw -= ship.steerX * 1.9 * dt;
      ship.pitch = clamp(ship.pitch - ship.steerY * 1.5 * dt, -1.35, 1.35);
      ship.quaternion.setFromEuler(_e.set(ship.pitch, ship.yaw, 0, 'YXZ'));
      _f.set(0, 0, -1).applyQuaternion(ship.quaternion); ship.forward.copy(_f);
      _r.set(1, 0, 0).applyQuaternion(ship.quaternion);

      // smooth acceleration / deceleration toward a target velocity
      _t.copy(_f).multiplyScalar(thr * MAX_SPEED * (boost ? BOOST_MULT : 1)).addScaledVector(_r, strafe * 40);
      const rate = thr || strafe ? (boost ? 2.2 : 1.6) : 1.1;
      ship.velocity.lerp(_t, 1 - Math.exp(-rate * dt));
      ship.impulse.multiplyScalar(Math.exp(-1.6 * dt));
      ship.position.addScaledVector(ship.velocity, dt).addScaledVector(ship.impulse, dt);

      ship.speed = _t.copy(ship.velocity).add(ship.impulse).length();
      ship.thr += ((boost ? 1.4 : Math.max(0, thr)) - ship.thr) * (1 - Math.exp(-dt * 5));
      ship.boostAmt += ((boost ? 1 : 0) - ship.boostAmt) * (1 - Math.exp(-dt * 4));
      ship.strafe = strafe;
      ship.roll += ((-ship.steerX * 0.8 - strafe * 0.4) - ship.roll) * (1 - Math.exp(-dt * 5));
    } else if (st.phase === 'intro') {
      ship.thr += (0.35 - ship.thr) * 0.05; ship.boostAmt = 0; ship.speed = 0;
    }

    if (root.current) {
      root.current.position.copy(ship.position);
      root.current.quaternion.copy(ship.quaternion);
      body.current.rotation.z = ship.roll;
      body.current.position.y = st.phase === 'intro' ? Math.sin(world.time * 1.2) * 0.1 : 0;
    }
    // engine flames follow throttle & boost, with a flicker
    const len = 0.5 + ship.thr * 1.1 + ship.boostAmt * 1.6;
    const fl = 0.9 + Math.random() * 0.2;
    flames.current.forEach((m, i) => { if (m) m.scale.set(i < 2 ? 1 : 0.5, i < 2 ? 1 : 0.5, len * fl * (i < 2 ? 1 : 0.6)); });
  }, -2);

  return (
    <>
      <group ref={root}>
        <group ref={body}>
          <ShipModel flames={flames} />
          <pointLight color="#4fb7ff" intensity={14} distance={16} decay={2} position={[0, 0.6, 0.4]} />
        </group>
      </group>
      <EngineTrail />
    </>
  );
}
