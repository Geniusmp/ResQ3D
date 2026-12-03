# ResQ3D
<<<<<<< HEAD

ResQ3D is a local, browser-based disaster preparedness simulator for the Computer Graphics and Virtual Reality laboratory. It uses procedural Three.js geometry and generated Web Audio cues; it needs no headset, paid API, or external service.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. `cgrun.bat` is also included for Windows. To create a production bundle, run `npm run build`; to preview that bundle, run `npm run preview`.

## Controls

- Click the 3D scene to capture the mouse, then move the mouse to look around.
- **W/A/S/D** move, **Shift** runs, **E** uses the nearby object, and **Escape** pauses.
- Use the pause overlay to resume. Restart returns to the same scenario at its initial state.
- The speaker button mutes audio; the adjacent slider adjusts its volume.

## Scenarios

### Fire

Fire and smoke are shown with animated procedural geometry, emissive materials, and a flickering point light. The fire can be moved between the east and west corridors from the route panel. The system blocks the fire side in the route graph and recommends the available alternate exit. Approach the extinguisher to review the PASS demonstration. This is an educational interaction; leave a spreading fire and evacuate.

### Earthquake

The environment shakes for 8.5 seconds and nearby objects animate. During that period, approach the sturdy table and press **E** to record “Drop, Cover and Hold On.” After shaking stops, inspect the building, take the stairs, and follow the route to the assembly point. The report records whether the protective action happened during the shaking phase.

## Route model

`src/algorithms/buildingGraph.js` defines the deterministic building graph. `src/algorithms/evacuationPathfinding.js` runs Dijkstra's algorithm with edge distance and hazard cost; `Infinity` and `blocked` edges are excluded. Fire placement updates those edge costs and the scene guidance together. If there is no reachable exit, the router returns an explicit warning.

## Project map

- `src/components/BuildingScene.jsx` — isometric training-facility preview and reusable 3D building pieces.
- `src/components/GameScene.jsx` — first-person scene, keyboard movement, simplified collision volumes, environmental effects, route lines, and contextual interactions.
- `src/algorithms/` — building graph and route recommendation.
- `src/systems/` — scoring and Web Audio sound generation.
- `src/App.jsx` — landing page, scenario state, simulation HUD, pause flow, and performance report.

## Demonstration notes

1. Start in the fire scenario. Show the glowing fire, red unsafe connection, and green alternate route.
2. Change the fire location to demonstrate route recalculation; inspect the extinguisher and exit sign.
3. Use the stairs to show the three building levels and the exit objective.
4. Restart into the earthquake scenario, press **E** by the sturdy table while shaking, then evacuate.
5. Reach the marked outdoor assembly area to view time, route, decisions, action completion, hazards, score, and suggestions.

ResQ3D is an educational simulation, not a certified real-world evacuation system. Its procedural scene and simplified collision model are designed for a laboratory demonstration, not building-specific safety planning.

It is a 3D simulation of how to escape buildings in case of emergency situations such as fire breakout or incase of earthquake.
>>>>>>> 5dcaf611b3421e35da3df00fc6140bba3bbd523f
