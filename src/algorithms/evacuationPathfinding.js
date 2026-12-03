const keyFor = (a, b) => `${a}->${b}`

export function findSafestRoute(graph, start, exits = graph.exits, hazards = {}) {
  if (!graph.nodes[start]) return { path: [], cost: Infinity, destination: null, warning: 'Starting location is not connected to the building map.' }
  const costs = new Map(Object.keys(graph.nodes).map((id) => [id, Infinity]))
  const previous = new Map()
  const remaining = new Set(Object.keys(graph.nodes))
  costs.set(start, 0)
  while (remaining.size) {
    let current = null
    for (const id of remaining) if (current === null || costs.get(id) < costs.get(current)) current = id
    if (current === null || costs.get(current) === Infinity) break
    remaining.delete(current)
    const nextEdges = graph.edges.filter((edge) => edge.from === current || edge.to === current)
    for (const edge of nextEdges) {
      const next = edge.from === current ? edge.to : edge.from
      if (!remaining.has(next)) continue
      const hazard = hazards[keyFor(edge.from, edge.to)] ?? hazards[keyFor(edge.to, edge.from)] ?? 0
      if (hazard === Infinity || hazard === 'blocked') continue
      const hazardCost = typeof hazard === 'number' ? hazard : 0
      const weight = edge.distance * (1 + hazardCost) + hazardCost * 2
      const candidate = costs.get(current) + weight
      if (candidate < costs.get(next)) { costs.set(next, candidate); previous.set(next, current) }
    }
  }
  const destination = exits.filter((id) => costs.get(id) < Infinity).sort((a, b) => costs.get(a) - costs.get(b))[0]
  if (!destination) return { path: [], cost: Infinity, destination: null, warning: 'No safe route is available. Stay in a protected area and call for help.' }
  const path = [destination]
  while (path[0] !== start) {
    const parent = previous.get(path[0])
    if (!parent) return { path: [], cost: Infinity, destination: null, warning: 'No connected route is available.' }
    path.unshift(parent)
  }
  return { path, cost: costs.get(destination), destination, warning: null }
}

export const calculateEvacuationRoute = findSafestRoute
