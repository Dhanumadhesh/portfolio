// Deterministic asteroid belt shared by the renderer and the collision system.
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const BELT_CENTER = { x: 20, y: -10, z: -430 };
export const BELT_OUTER = 160;
export const ASTEROID_COUNT = 320;

export const ASTEROIDS = (() => {
  const rnd = mulberry32(1337);
  const list = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = 70 + rnd() * 90;
    const size = 1.1 + Math.pow(rnd(), 2.6) * 6;
    list.push({
      x: BELT_CENTER.x + Math.cos(ang) * rad,
      y: BELT_CENTER.y + (rnd() - 0.5) * 55 * (0.4 + rnd()),
      z: BELT_CENTER.z + Math.sin(ang) * rad,
      r: size,
      rx: rnd() * 6.28, ry: rnd() * 6.28, rz: rnd() * 6.28,
      sx: 0.7 + rnd() * 0.6, sy: 0.7 + rnd() * 0.6, sz: 0.7 + rnd() * 0.6,
      spin: (rnd() - 0.5) * 0.5,
      shade: 0.35 + rnd() * 0.45,
    });
  }
  return list;
})();
