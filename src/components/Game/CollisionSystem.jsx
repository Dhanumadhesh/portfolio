import { useFrame } from '@react-three/fiber';
import { PLANETS } from '../../data/planets';
import { ASTEROIDS } from '../../game/asteroids';
import { segmentSphereHit } from '../../game/collision';
import { ship, world } from '../../game/state';
import { useGame } from '../../store';
import { playBlip } from '../../game/audio';

const DETECT_RANGE = 110;   // distance from planet surface → "PLANET DETECTED"
const NOTICE_AT = 1.4;      // real seconds after impact: "PLANET DESTROYED" card
const REVEAL_AT = 4.0;      // real seconds after impact: information panel opens

export default function CollisionSystem() {
  useFrame(() => {
    const st = useGame.getState();
    if (st.phase !== 'playing') return;

    // ── cinematic sequencer: impact → burst → notice → information reveal ──
    if (!st.reveal && world.queue.length) {
      const head = world.queue[0];
      head.t += world.raw;
      if (head.t > NOTICE_AT && !head.noticed) {
        head.noticed = true;
        const done = useGame.getState().destroyed.length;
        st.setNotice({
          title: 'PLANET DESTROYED', sub: 'NEW INFORMATION UNLOCKED',
          extra: `MISSION ${String(done).padStart(2, '0')} COMPLETE  ·  +${PLANETS.find((p) => p.id === head.id).xp} XP`,
        });
        playBlip(st.sound);
      }
      if (head.t > REVEAL_AT) { world.queue.shift(); st.openReveal(head.id, true); }
    }
    if (st.reveal || world.dt <= 0) return;

    // ── planets: swept sphere test + proximity detection ──
    let nearest = null, nd = Infinity;
    for (const p of PLANETS) {
      if (st.destroyed.includes(p.id)) continue;
      const t = segmentSphereHit(ship.prev, ship.position, p.vec, p.hitRadius + ship.radius);
      if (t >= 0) { st.destroyPlanet(p.id); continue; }
      const d = ship.position.distanceTo(p.vec) - p.radius;
      if (d < nd) { nd = d; nearest = p; }
    }
    const near = nearest && nd < DETECT_RANGE ? nearest.id : null;
    if (near !== st.nearby) st.setNearby(near);

    // ── asteroid belt: solid obstacles, the ship bounces ──
    const px = ship.position.x, py = ship.position.y, pz = ship.position.z;
    for (let i = 0; i < ASTEROIDS.length; i++) {
      const a = ASTEROIDS[i];
      const dx = px - a.x, dy = py - a.y, dz = pz - a.z;
      const rr = a.r * 0.9 + ship.radius;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.001;
        const nx = dx / d, ny = dy / d, nz = dz / d;
        ship.position.x += nx * (rr - d); ship.position.y += ny * (rr - d); ship.position.z += nz * (rr - d);
        const vn = ship.velocity.x * nx + ship.velocity.y * ny + ship.velocity.z * nz;
        if (vn < 0) { ship.velocity.x -= 1.5 * vn * nx; ship.velocity.y -= 1.5 * vn * ny; ship.velocity.z -= 1.5 * vn * nz; }
        ship.impulse.x += nx * 9; ship.impulse.y += ny * 9; ship.impulse.z += nz * 9;
        world.shake = Math.max(world.shake, 0.4);
      }
    }
  }, -1);
  return null;
}
