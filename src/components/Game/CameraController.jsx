import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ship, world } from '../../game/state';
import { useGame } from '../../store';

const _des = new THREE.Vector3(), _look = new THREE.Vector3(), _fwd = new THREE.Vector3(), _dir = new THREE.Vector3();
const cam = { off: new THREE.Vector3(0, 2.6, 9), fwd: new THREE.Vector3(0, 0, -1) };

export default function CameraController() {
  useFrame(({ camera }) => {
    world.camera = camera;
    const st = useGame.getState();
    const raw = st.phase === 'paused' ? 0 : world.raw;

    if (st.phase === 'intro') {
      // cinematic showcase: slow sweep around the ship, planets beyond
      const t = world.time; const a = Math.sin(t * 0.2) * 0.95;
      camera.position.set(Math.sin(a) * 9.5 + 1.5, 2.2 + Math.sin(t * 0.33) * 0.9, Math.cos(a) * 9.5);
      camera.lookAt(-4, 0.6, -40);
      camera.fov = 55; camera.updateProjectionMatrix();
      cam.off.set(0, 2.6, 9); cam.fwd.set(0, 0, -1);
      return;
    }
    if (raw <= 0) return;

    // chase camera: translation is locked to the ship, orientation lags (smooth, cinematic)
    _des.set(0, 2.5 + ship.boostAmt * 0.4, 8.6 + ship.boostAmt * 3.6).applyQuaternion(ship.quaternion);
    cam.off.lerp(_des, 1 - Math.exp(-5 * raw));
    camera.position.copy(ship.position).add(cam.off);

    _fwd.copy(ship.forward);
    if (world.focusOn) { // after an impact the camera drifts to frame the debris
      _dir.copy(world.focus).sub(ship.position);
      if (_dir.length() > 8) _fwd.lerp(_dir.normalize(), 0.7);
    }
    cam.fwd.lerp(_fwd, 1 - Math.exp(-4 * raw)).normalize();
    _look.copy(ship.position).addScaledVector(cam.fwd, 14); _look.y += 0.6;
    camera.lookAt(_look);

    if (world.shake > 0.01) {
      const s = world.shake * world.shake;
      camera.position.x += (Math.random() - 0.5) * s * 1.4;
      camera.position.y += (Math.random() - 0.5) * s * 1.4;
      camera.position.z += (Math.random() - 0.5) * s * 1.4;
    }
    const targetFov = 62 + ship.boostAmt * 16 + world.fovKick * 16;
    camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * raw));
    camera.updateProjectionMatrix();
  }, 0);
  return null;
}
