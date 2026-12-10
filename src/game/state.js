import * as THREE from 'three';

// Mutable per-frame state (kept OUTSIDE React so 60fps updates never re-render UI).
export const input = { forward: false, back: false, left: false, right: false, boost: false, mx: 0, my: 0 };

export const ship = {
  position: new THREE.Vector3(),
  prev: new THREE.Vector3(),
  velocity: new THREE.Vector3(),
  impulse: new THREE.Vector3(),
  quaternion: new THREE.Quaternion(),
  forward: new THREE.Vector3(0, 0, -1),
  yaw: 0, pitch: 0, roll: 0,
  steerX: 0, steerY: 0,
  speed: 0, thr: 0, boostAmt: 0, strafe: 0,
  radius: 1.4,
};

export const world = {
  dt: 0,          // scaled simulation delta (0 while paused, slow during impact)
  raw: 0,         // real delta (0 while paused)
  maxDt: 0.05,
  timeScale: 1,
  slowT: -1,      // >=0 while the impact slow-motion is playing
  time: 0,
  shake: 0,
  fovKick: 0,
  camera: null,
  queue: [],      // pending information reveals  [{id,t,noticed}]
  burst: {},      // planetId -> true once the planet has burst
  crack: {},      // planetId -> 0..1 pre-burst "cracking" progress
  focus: new THREE.Vector3(),
  focusOn: false,
  needRecenter: false, // mouse steering is ignored until the cursor returns near screen centre
  flash: { pos: new THREE.Vector3(), intensity: 0, color: new THREE.Color('#ffd9a0') },
};

export function resetShip() {
  ship.position.set(0, 0, 0);
  ship.prev.set(0, 0, 0);
  ship.velocity.set(0, 0, 0);
  ship.impulse.set(0, 0, 0);
  ship.yaw = 0; ship.pitch = 0; ship.roll = 0;
  ship.steerX = 0; ship.steerY = 0;
  ship.speed = 0; ship.thr = 0; ship.boostAmt = 0;
  ship.quaternion.identity();
  ship.forward.set(0, 0, -1);
}

export function resetWorld() {
  world.queue.length = 0;
  world.burst = {};
  world.crack = {};
  world.timeScale = 1;
  world.slowT = -1;
  world.shake = 0;
  world.fovKick = 0;
  world.focusOn = false;
  world.needRecenter = true;
  world.flash.intensity = 0;
}
