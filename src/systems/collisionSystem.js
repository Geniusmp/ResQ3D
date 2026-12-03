const SOLID_VOLUMES = [
  [-10.4, -9.6, -8, -1.7], [-10.4, -9.6, 1.7, 8], [9.6, 10.4, -6, -1.45], [9.6, 10.4, 1.45, 8],
  [-10, -2.6, -2, -1.8], [2.6, 6.1, -2, -1.8], [8, 10, -2, -1.8],
  [-6.3, -5.45, -2.8, -1], [5.45, 6.3, -2.8, -1],
  [-5.9, -4.5, 2.7, 4.1], [-2.7, -.3, 3.2, 4.4], [6.6, 8.4, 3, 4.2],
]

export function canMoveTo(x, z, floor = 0, doorOpen = true) {
  const volumes = doorOpen ? SOLID_VOLUMES : [...SOLID_VOLUMES, [-2.6, 2.6, -2, -1.75]]
  // A modest player radius keeps collision close to the actual furniture footprint.
  const radius = .18
  const hitsObject = volumes.some(([x1, x2, z1, z2]) => x > x1 - radius && x < x2 + radius && z > z1 - radius && z < z2 + radius)
  const westWall = x < -9.5 && !(floor === 0 && Math.abs(z) < 1.7)
  const eastWall = x > 9.5 && !(floor === 0 && (Math.abs(z) < 1.7 || (x < 14.5 && z > -3.5 && z < 4)))
  const hitsWall = westWall || eastWall || z < -7.5 || z > 7.5
  return !hitsObject && !hitsWall
}
