import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { galaxyVert, glowFrag } from '../../game/shaders';

// Camera-facing additive glow billboard.
export default function GlowSprite({ color = '#6ee0ff', size = 10, pow = 2.5, intensity = 1, position = [0, 0, 0], pulse = 0 }) {
  const mesh = useRef();
  const uniforms = useMemo(() => ({ uColor: { value: new THREE.Color(color).multiplyScalar(intensity) }, uPow: { value: pow } }), [color, intensity, pow]);
  useFrame(({ camera }) => {
    if (!mesh.current) return;
    mesh.current.quaternion.copy(camera.quaternion);
    if (pulse) mesh.current.scale.setScalar(size * (1 + Math.sin(performance.now() * 0.004 * pulse) * 0.12));
  });
  return (
    <mesh ref={mesh} position={position} scale={size} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial uniforms={uniforms} vertexShader={galaxyVert} fragmentShader={glowFrag} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}
