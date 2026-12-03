// Deterministic, fixed-step building emergency model. Values are pedagogical
// indices (0–1), not a fire engineering or life-safety prediction.
export const FLOOR_COUNT = 5
const FLOOR_HEIGHT = 3.5
const floorNames = ['Ground', 'First', 'Second', 'Third', 'Fourth']

export function createBuilding() {
  const nodes = {}, edges = []
  const rooms = [
    { id: 'west-office', x: -7, z: -4.6, navX: -9.8, navZ: -4.6 },
    { id: 'west-store', x: -2.5, z: -4.6, navX: -4.5, navZ: -4.6 },
    { id: 'hall', x: 0, z: 0, navX: 0, navZ: 1.5 },
    { id: 'east-office', x: 7, z: 0, navX: 9.5, navZ: 1.2 },
    { id: 'server', x: 7, z: -4.6, navX: 9.6, navZ: -4.6 },
    { id: 'pantry', x: 4, z: 4.6, navX: 6.5, navZ: 5.7 },
  ]
  for (let floor = 0; floor < FLOOR_COUNT; floor++) {
    rooms.forEach(({ id: room, ...position }) => {
      const id = `f${floor}-${room}`
      nodes[id] = { id, label: `${floorNames[floor]} ${room.replace('-', ' ')}`, floor, ...position, room: true }
    })
    const west = `f${floor}-west-stair`, east = `f${floor}-east-stair`
    nodes[west] = { id: west, label: `${floorNames[floor]} west stair`, floor, x: -9, z: 5, stair: true }
    nodes[east] = { id: east, label: `${floorNames[floor]} east stair`, floor, x: 9, z: 5, stair: true }
    const connect = (a, b, distance, kind = 'corridor', waypoints = []) => edges.push({ from: a, to: b, distance, kind, waypoints, door: false })
    connect(`f${floor}-west-office`, `f${floor}-west-store`, 5, 'door', [[-9.8, -3.1], [-4.5, -3.1]])
    connect(`f${floor}-west-office`, `f${floor}-hall`, 7, 'door', [[-9.8, -3.1], [-6.7, -3.1], [-6.7, -2.45]])
    connect(`f${floor}-west-store`, `f${floor}-hall`, 8, 'door', [[-4.5, -3.1], [-2.6, -3.1], [-2.6, -2.45]])
    connect(`f${floor}-hall`, `f${floor}-east-office`, 7)
    connect(`f${floor}-east-office`, `f${floor}-server`, 5, 'door', [[6.7, -2.45]])
    connect(`f${floor}-east-office`, `f${floor}-pantry`, 6, 'door')
    connect(`f${floor}-hall`, west, 9)
    connect(`f${floor}-hall`, east, 9)
    if (floor > 0) {
      connect(`f${floor}-west-stair`, `f${floor - 1}-west-stair`, 7, 'stair')
      connect(`f${floor}-east-stair`, `f${floor - 1}-east-stair`, 7, 'stair')
    }
  }
  nodes['west-exit'] = { id: 'west-exit', label: 'West emergency exit', floor: 0, x: -12, z: 5, exit: true }
  nodes['east-exit'] = { id: 'east-exit', label: 'East emergency exit', floor: 0, x: 12, z: 5, exit: true }
  nodes['assembly-west'] = { id: 'assembly-west', label: 'West assembly area', floor: 0, x: -7, z: 10, assembly: true }
  nodes['assembly-east'] = { id: 'assembly-east', label: 'East assembly area', floor: 0, x: 7, z: 10, assembly: true }
  edges.push({ from: 'f0-west-stair', to: 'west-exit', distance: 4, kind: 'exit' }, { from: 'f0-east-stair', to: 'east-exit', distance: 4, kind: 'exit' }, { from: 'west-exit', to: 'assembly-west', distance: 8, kind: 'outdoor' }, { from: 'east-exit', to: 'assembly-east', distance: 8, kind: 'outdoor' })
  return { nodes, edges, exits: ['assembly-west', 'assembly-east'], exitNodes: ['west-exit', 'east-exit'], ignition: 'f2-server' }
}

export function getMovementPath(graph, from, to) {
  const start = graph.nodes[from], end = graph.nodes[to]
  if (!start || !end) return []
  const pointFor = (node) => [node.navX ?? node.x, node.floor * FLOOR_HEIGHT + .1, node.navZ ?? node.z]
  const edge = graph.edges.find((candidate) => (candidate.from === from && candidate.to === to) || (candidate.from === to && candidate.to === from))
  if (edge?.kind === 'stair') {
    const lower = start.floor < end.floor ? start : end
    const x = lower.x, y = lower.floor * FLOOR_HEIGHT + .1, rise = FLOOR_HEIGHT / 2, run = 2.2, steps = 10
    const firstX = x - .8, secondX = x + .8
    const path = [[x, y, 5], [firstX, y, 5]]
    for (let i = 1; i <= steps; i++) path.push([firstX, y + rise * i / steps, 5 - run * i / steps])
    path.push([x, y + rise, 2.4], [secondX, y + rise, 2.8])
    for (let i = 1; i <= steps; i++) path.push([secondX, y + rise + rise * i / steps, 2.8 + run * i / steps])
    path.push([x, y + FLOOR_HEIGHT, 5])
    return start.floor < end.floor ? path : path.reverse()
  }
  const forward = edge?.from === from
  const waypoints = edge?.waypoints || []
  const ordered = forward ? waypoints : [...waypoints].reverse()
  return [pointFor(start), ...ordered.map(([x, z]) => [x, start.floor * FLOOR_HEIGHT + .1, z]), pointFor(end)]
}

export function samplePath(path, progress) {
  if (!path.length) return [0, 0, 0]
  if (path.length === 1) return path[0]
  const lengths = path.slice(1).map((point, index) => Math.hypot(point[0] - path[index][0], point[1] - path[index][1], point[2] - path[index][2]))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  let remaining = Math.max(0, Math.min(1, progress)) * total
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? remaining / lengths[i] : 0
      return path[i].map((value, axis) => value + (path[i + 1][axis] - value) * t)
    }
    remaining -= lengths[i]
  }
  return path[path.length - 1]
}

function pathLength(path) {
  return path.slice(1).reduce((total, point, index) => total + Math.hypot(point[0] - path[index][0], point[1] - path[index][1], point[2] - path[index][2]), 0)
}

export function findRoute(graph, start, hazard, occupancy, exitLoads) {
  const g = new Map([[start, 0]]), prev = new Map(), open = new Set([start]), closed = new Set()
  const heuristic = (id) => { const n = graph.nodes[id]; return Math.abs(n.x) + n.floor * 4 + Math.abs(n.z) * .25 }
  while (open.size) {
    const current = [...open].sort((a, b) => g.get(a) + heuristic(a) - g.get(b) - heuristic(b))[0]
    if (graph.exits.includes(current)) {
      const path = [current]; while (prev.has(path[0])) path.unshift(prev.get(path[0]))
      return { path, cost: g.get(current) }
    }
    open.delete(current); closed.add(current)
    for (const edge of graph.edges) {
      if (edge.from !== current && edge.to !== current) continue
      const next = edge.from === current ? edge.to : edge.from
      if (closed.has(next)) continue
      const risk = hazard[next] || 0, crowd = occupancy[next] || 0
      // High exposure remains routable with a steep penalty. Cutting every
      // route at an arbitrary index would strand occupants when the model
      // eventually makes the whole building smoky.
      if (edge.closed && edge.kind !== 'stair') continue
      const cost = edge.distance * (1 + risk * 4 + crowd * .17) + (edge.kind === 'stair' ? 2.2 : 0) + (graph.exitNodes.includes(next) ? (exitLoads[next] || 0) * 3 : 0)
      const candidate = g.get(current) + cost
      if (candidate < (g.get(next) ?? Infinity)) { g.set(next, candidate); prev.set(next, current); open.add(next) }
    }
  }
  return { path: [], cost: Infinity }
}

export function createSimulation(seed = 7, population = 72) {
  const graph = createBuilding(), random = (() => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) })()
  const roomIds = Object.keys(graph.nodes).filter((id) => graph.nodes[id].room)
  const occupants = Array.from({ length: population }, (_, i) => ({ id: i + 1, node: roomIds[Math.floor(random() * roomIds.length)], progress: 0, speed: .65 + random() * .5, reaction: 2 + random() * 12, profile: random() < .18 ? 'cautious' : random() < .14 ? 'assisted' : 'standard', evacuated: false, exposure: 0, route: [], arrivalTime: null, chosenExit: null }))
  return { graph, occupants, hazard: Object.fromEntries(Object.keys(graph.nodes).map((id) => [id, 0])), fire: { [graph.ignition]: .12 }, smoke: Object.fromEntries(Object.keys(graph.nodes).map((id) => [id, 0])), time: 0, accumulator: 0, running: true, speed: 1, sprinkler: true, ventilation: true, doorClosed: true, alarm: false, evacuationStarted: false, routeEvents: 0, unsafeSelections: 0, peakCrowd: 0, exitLoads: { 'west-exit': 0, 'east-exit': 0 }, stairLoads: { west: 0, east: 0 }, floorAtIgnition: graph.nodes[graph.ignition].floor, random: (() => { let state = seed + 773; return () => ((state = (state * 1664525 + 1013904223) >>> 0) / 4294967296) })() }
}

function simulateStep(s, dt) {
  s.time += dt; s.alarm = s.time > 1; s.evacuationStarted ||= s.alarm
  const { graph } = s
  for (const [id, intensity] of Object.entries(s.fire)) {
    const suppression = s.sprinkler ? .035 : 0
    s.fire[id] = Math.max(0, Math.min(1, intensity + (.04 - suppression) * dt))
    s.smoke[id] = Math.min(1, s.smoke[id] + (s.fire[id] * .11 + .012 - (s.ventilation ? .009 : 0)) * dt)
  }
  // Compartment transfers; closed doors attenuate transfer and stairs carry smoke upward.
  for (const edge of graph.edges) {
    const a = s.fire[edge.from] || 0, b = s.fire[edge.to] || 0
    const doorFactor = edge.kind === 'door' && s.doorClosed ? .08 : edge.kind === 'stair' ? .48 : .25
    const ignitionChance = (source) => Math.min(.8, source * doorFactor * dt * 4)
    if (a > .18 && (s.fire[edge.to] || 0) < .08 && s.random() < ignitionChance(a)) s.fire[edge.to] = .09
    if (b > .18 && (s.fire[edge.from] || 0) < .08 && s.random() < ignitionChance(b)) s.fire[edge.from] = .09
    const transfer = (s.smoke[edge.from] - s.smoke[edge.to]) * doorFactor * dt * .16
    s.smoke[edge.to] = Math.max(0, Math.min(1, s.smoke[edge.to] + transfer))
  }
  const occupancy = {}
  for (const o of s.occupants) if (!o.evacuated) occupancy[o.node] = (occupancy[o.node] || 0) + 1
  s.peakCrowd = Math.max(s.peakCrowd, ...Object.values(occupancy))
  for (const o of s.occupants) {
    if (o.evacuated) continue
    o.exposure += ((s.fire[o.node] || 0) * .45 + (s.smoke[o.node] || 0) * .08) * dt
    s.hazard[o.node] = Math.min(1, (s.fire[o.node] || 0) + (s.smoke[o.node] || 0) * .65)
    if (s.time < o.reaction) continue
    const route = findRoute(graph, o.node, s.hazard, occupancy, s.exitLoads)
    if (route.path.length > 1 && route.path.join('|') !== o.route.join('|')) { o.route = route.path; s.routeEvents++ }
    if (route.path.length < 2) { o.exposure += dt * .1; continue }
    const next = route.path[1], pace = o.speed * (o.profile === 'cautious' ? .82 : o.profile === 'assisted' ? .62 : 1)
    o.progress += pace * dt / Math.max(2.2, pathLength(getMovementPath(graph, o.node, next))) * Math.max(.4, 1 - (occupancy[next] || 0) * .035)
    if (o.progress >= 1) {
      o.node = next; o.progress = 0
      if (graph.exitNodes.includes(next)) { o.chosenExit = next; s.exitLoads[next] = (s.exitLoads[next] || 0) + 1 }
      if (graph.exits.includes(next)) { o.evacuated = true; o.arrivalTime = s.time }
      if (graph.nodes[next]?.stair) s.stairLoads[next.includes('west') ? 'west' : 'east']++
    }
  }
}

export function advanceSimulation(s, frameDelta) {
  if (!s.running) return
  s.accumulator += Math.min(frameDelta, .25) * s.speed
  const step = 1 / 10
  while (s.accumulator >= step) { simulateStep(s, step); s.accumulator -= step }
}
