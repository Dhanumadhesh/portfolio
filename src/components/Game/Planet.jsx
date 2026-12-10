import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../../store';
import { world } from '../../game/state';
import { SUN_DIR } from '../../data/planets';
import { planetVert, planetFrag, atmoVert, atmoFrag, ringVert, ringFrag } from '../../game/shaders';
import StationModel from './Station';

function crystalGeometry(R) {
  const g = new THREE.IcosahedronGeometry(R, 2);
  const pos = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const k = 1 + 0.1 * Math.sin(v.x * 7.1 + v.y * 3.3) * Math.cos(v.z * 6.2 + v.x * 2.1) + 0.06 * Math.sin(v.y * 13 + v.z * 5);
    pos.setXYZ(i, v.x * R * k, v.y * R * k, v.z * R * k);
  }
  return g;
}

function CrystalShards({ R }) {
  const g = useRef();
  const shards = useMemo(() => Array.from({ length: 8 }, (_, i) => ({
    a: (i / 8) * Math.PI * 2, r: R * (1.5 + (i % 3) * 0.18), y: (Math.sin(i * 2.1)) * R * 0.5, s: R * (0.1 + (i % 4) * 0.035),
  })), [R]);
  useFrame(() => { if (g.current) g.current.rotation.y += world.dt * 0.25; });
  return (
    <group ref={g}>
      {shards.map((s, i) => (
        <mesh key={i} position={[Math.cos(s.a) * s.r, s.y, Math.sin(s.a) * s.r]} rotation={[s.a, s.a * 2, 0]} scale={[s.s, s.s * 2.2, s.s]}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#7fdcff" emissive="#46c4ff" emissiveIntensity={1.4} flatShading metalness={0.3} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

export default function Planet({ def }) {
  const destroyed = useGame((s) => s.destroyed.includes(def.id));
  const exploding = useGame((s) => s.explosions.some((e) => e.planetId === def.id));
  const group = useRef(); const spin = useRef(); const atmMat = useRef(); const mat = useRef();
  const R = def.radius;
  const isStation = def.type === 'station';
  const uniforms = useMemo(() => ({
    uType: { value: isStation ? 0 : def.type }, uSeed: { value: def.seed }, uTime: { value: 0 }, uCrack: { value: 0 },
    uSun: { value: SUN_DIR }, uHot: { value: new THREE.Color(def.hot) }, uAtm: { value: new THREE.Color(def.atm) }, uRim: { value: def.rim },
  }), [def, isStation]);
  const atmUniforms = useMemo(() => {
    const s = 1.14;
    return {
      uColor: { value: new THREE.Color(def.atm) }, uIntensity: { value: 1.25 }, uPower: { value: def.atmPower },
      uC0: { value: Math.sqrt(1 - 1 / (s * s)) }, uSun: { value: SUN_DIR }, uBoost: { value: 0 },
    };
  }, [def]);
  const crystalGeo = useMemo(() => (def.type === 4 ? crystalGeometry(R) : null), [def, R]);

  useFrame(() => {
    const g = group.current; if (!g) return;
    if (spin.current) spin.current.rotation.y += world.dt * def.spin;
    uniforms.uTime.value = world.time;
    const crack = world.crack[def.id] || 0;
    uniforms.uCrack.value = crack;
    atmUniforms.uBoost.value = crack;
    g.visible = !world.burst[def.id];
    // the doomed planet shudders and swells before bursting
    const j = crack * R * 0.012;
    g.position.set(def.position[0] + (Math.random() - 0.5) * j, def.position[1] + (Math.random() - 0.5) * j, def.position[2] + (Math.random() - 0.5) * j);
    g.scale.setScalar(1 + crack * 0.045);
  });

  if (destroyed && !exploding) return null;

  return (
    <group ref={group} position={def.position} rotation={[0, 0, def.tilt]}>
      {isStation ? (
        <StationModel />
      ) : (
        <>
          <mesh ref={spin} geometry={crystalGeo || undefined}>
            {!crystalGeo && <sphereGeometry args={[R, 96, 64]} />}
            <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={planetVert} fragmentShader={planetFrag} />
          </mesh>
          <mesh>
            <sphereGeometry args={[R * 1.14, 64, 48]} />
            <shaderMaterial ref={atmMat} uniforms={atmUniforms} vertexShader={atmoVert} fragmentShader={atmoFrag}
              side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          {def.rings && (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[R * 1.35, R * 2.4, 160, 1]} />
              <shaderMaterial vertexShader={ringVert} fragmentShader={ringFrag} transparent depthWrite={false} side={THREE.DoubleSide}
                uniforms={{ uInner: { value: R * 1.35 }, uOuter: { value: R * 2.4 }, uSeed: { value: 3.3 } }} />
            </mesh>
          )}
          {def.type === 4 && <CrystalShards R={R} />}
        </>
      )}
    </group>
  );
}
