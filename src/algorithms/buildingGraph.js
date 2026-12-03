export const buildingGraph = {
  nodes: {
    'f0-hall': { label: 'Ground floor hall', floor: 0, position: [0, 1.65, 1.4], type: 'room' },
    'f0-west': { label: 'West corridor', floor: 0, position: [-6, 1.65, 0], type: 'corridor' },
    'f0-east': { label: 'East corridor', floor: 0, position: [6, 1.65, 0], type: 'corridor' },
    'f0-west-exit': { label: 'West exit', floor: 0, position: [-11, 1.65, 0], type: 'exit' },
    'f0-east-exit': { label: 'East exit', floor: 0, position: [11, 1.65, 0], type: 'exit' },
    'f0-stairs': { label: 'Ground floor stairs', floor: 0, position: [8, 1.65, -4], type: 'stairs' },
    'f1-hall': { label: 'First floor hall', floor: 1, position: [0, 5.65, 1.4], type: 'room' },
    'f1-stairs': { label: 'First floor stairs', floor: 1, position: [8, 5.65, -4], type: 'stairs' },
    'f2-hall': { label: 'Second floor hall', floor: 2, position: [0, 9.65, 1.4], type: 'room' },
    'f2-stairs': { label: 'Second floor stairs', floor: 2, position: [8, 9.65, -4], type: 'stairs' },
  },
  edges: [
    { from: 'f0-hall', to: 'f0-west', distance: 6 }, { from: 'f0-west', to: 'f0-west-exit', distance: 5 },
    { from: 'f0-hall', to: 'f0-east', distance: 6 }, { from: 'f0-east', to: 'f0-east-exit', distance: 5 },
    { from: 'f1-hall', to: 'f1-stairs', distance: 9 }, { from: 'f1-stairs', to: 'f0-stairs', distance: 4 },
    { from: 'f0-stairs', to: 'f0-hall', distance: 9 },
    { from: 'f2-hall', to: 'f2-stairs', distance: 9 }, { from: 'f2-stairs', to: 'f1-stairs', distance: 4 },
  ],
  exits: ['f0-west-exit', 'f0-east-exit'],
}

// Extend the original route graph vertically while retaining its existing node
// identifiers and two ground-floor exits for compatibility with guided mode.
for (const floor of [3, 4]) {
  buildingGraph.nodes[`f${floor}-hall`] = { label: `${['', '', '', 'Third', 'Fourth'][floor]} floor hall`, floor, position: [0, floor * 4 + 1.65, 1.4], type: 'room' }
  buildingGraph.nodes[`f${floor}-stairs`] = { label: `${['', '', '', 'Third', 'Fourth'][floor]} floor stairs`, floor, position: [8, floor * 4 + 1.65, -4], type: 'stairs' }
  buildingGraph.edges.push({ from: `f${floor}-hall`, to: `f${floor}-stairs`, distance: 9 }, { from: `f${floor}-stairs`, to: `f${floor - 1}-stairs`, distance: 4 })
}

// A second protected stair core runs down the west side of all five floors.
for (let floor = 0; floor < 5; floor++) {
  const id = `f${floor}-west-stairs`
  buildingGraph.nodes[id] = { label: `Floor ${floor + 1} west stair`, floor, position: [-8, floor * 4 + 1.65, -4], type: 'stairs' }
  buildingGraph.edges.push({ from: `f${floor}-hall`, to: id, distance: 9 })
  if (floor > 0) buildingGraph.edges.push({ from: id, to: `f${floor - 1}-west-stairs`, distance: 4 })
}
buildingGraph.edges.push({ from: 'f0-west-stairs', to: 'f0-west-exit', distance: 4 })

export const sampleGraph = buildingGraph
