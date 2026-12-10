import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { world } from '../../game/state';
import GlowSprite from './GlowSprite';

const hull = { color: '#a9b4c4', metalness: 0.85, roughness: 0.32 };
const dark = { color: '#1d2536', metalness: 0.7, roughness: 0.45 };

export default function StationModel() {
  const root = useRef(); const ring = useRef(); const beacon = useRef(); const lights = useRef();
  useLayoutEffect(() => {
    const d = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      d.position.set(Math.cos(a) * 9.0, 0.0, Math.sin(a) * 9.0);
      d.rotation.set(0, -a, 0); d.updateMatrix();
      lights.current.setMatrixAt(i, d.matrix);
      c.set(i % 3 === 0 ? '#ffd27a' : '#7fe7ff').multiplyScalar(2.2);
      lights.current.setColorAt(i, c);
    }
    lights.current.instanceColor.needsUpdate = true;
  }, []);
  useFrame(() => {
    root.current.rotation.y += world.dt * 0.12;
    ring.current.rotation.y -= world.dt * 0.25;
    beacon.current.material.color.setRGB(2.6 * (0.55 + 0.45 * Math.sin(world.time * 4)), 0.15, 0.1);
  });
  const panelMat = useMemo(() => ({ color: '#12295c', metalness: 0.9, roughness: 0.22, emissive: '#0a2a66', emissiveIntensity: 0.6 }), []);
  return (
    <group ref={root} rotation={[0.25, 0, 0.1]}>
      {/* hub */}
      <mesh><cylinderGeometry args={[2.6, 2.6, 11, 24]} /><meshStandardMaterial {...hull} /></mesh>
      <mesh position={[0, 6.6, 0]}><coneGeometry args={[2.2, 2.2, 24]} /><meshStandardMaterial {...dark} /></mesh>
      <mesh position={[0, -6.6, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[2.2, 2.2, 24]} /><meshStandardMaterial {...dark} /></mesh>
      {[-3, 0, 3].map((y) => (
        <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[2.75, 2.75, 0.35, 24]} /><meshStandardMaterial color="#2ee6ff" emissive="#2ee6ff" emissiveIntensity={1.4} /></mesh>
      ))}
      {/* rotating habitat ring */}
      <group ref={ring}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[9, 0.95, 18, 64]} /><meshStandardMaterial {...hull} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[9, 0.5, 10, 64]} /><meshStandardMaterial {...dark} /></mesh>
        <instancedMesh ref={lights} args={[null, null, 36]} frustumCulled={false}>
          <boxGeometry args={[0.55, 0.3, 0.9]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, 0, 0]}>
            <boxGeometry args={[18, 0.3, 0.3]} /><meshStandardMaterial {...dark} />
          </mesh>
        ))}
      </group>
      {/* solar arrays */}
      {[1, -1].map((s) => (
        <group key={s} position={[0, s * 7.2, 0]}>
          <mesh position={[0, 0, 0]}><boxGeometry args={[15, 0.14, 4.4]} /><meshStandardMaterial {...panelMat} /></mesh>
          <mesh position={[0, 0.1, 0]}><boxGeometry args={[15.2, 0.04, 0.2]} /><meshStandardMaterial {...hull} /></mesh>
          <mesh position={[0, 0.1, 1.5]}><boxGeometry args={[15.2, 0.04, 0.12]} /><meshStandardMaterial {...hull} /></mesh>
          <mesh position={[0, 0.1, -1.5]}><boxGeometry args={[15.2, 0.04, 0.12]} /><meshStandardMaterial {...hull} /></mesh>
        </group>
      ))}
      {/* comm dish + beacon */}
      <mesh position={[0, 8.6, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[1.5, 0.7, 20, 1, true]} /><meshStandardMaterial {...hull} side={THREE.DoubleSide} /></mesh>
      <mesh ref={beacon} position={[0, 9.4, 0]}><sphereGeometry args={[0.28, 12, 12]} /><meshBasicMaterial color="#ff2a2a" toneMapped={false} /></mesh>
      <GlowSprite color="#6ee0ff" size={34} pow={3.2} intensity={0.45} pulse={1} />
    </group>
  );
}
