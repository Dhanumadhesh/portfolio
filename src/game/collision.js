// Pure swept-sphere test: did the segment a→b (the ship's path this frame)
// pass within radius r of centre c?  Returns t∈[0,1] of closest approach or -1.
// Sweeping (instead of a point test) means a fast boosting ship can never
// "tunnel" through a planet between two frames.
export function segmentSphereHit(a, b, c, r) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (len2 > 1e-9) {
    t = ((c.x - a.x) * abx + (c.y - a.y) * aby + (c.z - a.z) * abz) / len2;
    t = Math.max(0, Math.min(1, t));
  }
  const px = a.x + abx * t - c.x;
  const py = a.y + aby * t - c.y;
  const pz = a.z + abz * t - c.z;
  return px * px + py * py + pz * pz <= r * r ? t : -1;
}
