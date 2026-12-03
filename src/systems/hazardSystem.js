export function getFireHazards(location = 'east', active = true) {
  if (!active) return {}
  return location === 'east'
    ? { 'f0-hall->f0-east': Infinity, 'f0-east->f0-east-exit': Infinity, 'f0-west->f0-west-exit': 0.25 }
    : { 'f0-hall->f0-west': Infinity, 'f0-west->f0-west-exit': Infinity, 'f0-east->f0-east-exit': 0.25 }
}

export function isNearFire(x, z, location = 'east', radius = 2.1) {
  const fireX = location === 'east' ? 5.8 : -5.8
  return Math.hypot(fireX - x, -0.15 - z) < radius
}
