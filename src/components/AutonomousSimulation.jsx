import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls, Text } from '@react-three/drei'
import { ArrowLeft, Download, Flame, GitCompare, Pause, Play, RotateCcw, Users } from 'lucide-react'
import { advanceSimulation, createSimulation, getMovementPath, samplePath } from '../systems/simulationEngine.js'
import { makeSurfaceTexture } from '../systems/surfaceTextures.js'
import Environment from './Environment.jsx'
import '../styles.css'

function Block({ position, scale, color, transparent = false, opacity = 1, roughness = .78, metalness = 0, map, bumpMap, bumpScale = .035, transmission = 0 }) {
  const Material = transmission ? 'meshPhysicalMaterial' : 'meshStandardMaterial'
  return <mesh position={position} scale={scale} castShadow receiveShadow><boxGeometry /><Material color={color} map={map} bumpMap={bumpMap} bumpScale={bumpScale} transparent={transparent || transmission > 0} opacity={opacity} roughness={roughness} metalness={metalness} transmission={transmission} thickness={transmission ? .18 : 0} envMapIntensity={.8} /></mesh>
}
const clothes = ['#315b68', '#6f7651', '#875648', '#566b91', '#766087', '#9b7846', '#456a59', '#7b5361']
const skinTones = ['#e8bb93', '#c98f6a', '#9e694e', '#f0c9a1', '#744c3a', '#d8a27e']
function Person({ index, personRef, gaitRef }) {
  const outfit = clothes[(index * 5 + 2) % clothes.length], skin = skinTones[(index * 3 + 1) % skinTones.length]
  const trousers = index % 3 === 0 ? '#303b47' : index % 3 === 1 ? '#45433e' : '#343d35'
  return <group ref={personRef}>
    {/* Human-scale, articulated office occupants with varied clothing, complexion and hair. */}
    <mesh position={[0, 1.1, 0]} castShadow><capsuleGeometry args={[.19, .52, 4, 9]} /><meshStandardMaterial color={outfit} roughness={.9} /></mesh>
    <mesh position={[0, 1.57, 0]}><cylinderGeometry args={[.065, .075, .17, 9]} /><meshStandardMaterial color={skin} roughness={.9} /></mesh>
    <mesh position={[0, 1.73, 0]} castShadow><sphereGeometry args={[.145, 14, 12]} /><meshStandardMaterial color={skin} roughness={.88} /></mesh>
    <mesh position={[0, 1.79, -.025]} castShadow><sphereGeometry args={[.148, 14, 9, 0, Math.PI * 2, 0, Math.PI * .55]} /><meshStandardMaterial color={['#241f1b', '#47362b', '#171b1e', '#776047'][index % 4]} roughness={.94} /></mesh>
    {[-1, 1].map((side) => <group key={`face-${side}`}>
      <mesh position={[side * .055, 1.735, .128]}><sphereGeometry args={[.022, 8, 6]} /><meshStandardMaterial color="#f0e6d9" roughness={.45} /></mesh>
      <mesh position={[side * .055, 1.735, .146]}><sphereGeometry args={[.01, 7, 5]} /><meshBasicMaterial color="#253038" /></mesh>
      <mesh position={[side * .15, 1.71, 0]}><sphereGeometry args={[.035, 7, 6]} /><meshStandardMaterial color={skin} roughness={.9} /></mesh>
    </group>)}
    <mesh position={[0, 1.695, .151]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[.035, .095, 6]} /><meshStandardMaterial color={skin} roughness={.9} /></mesh>
    <mesh position={[0, 1.655, .136]}><boxGeometry args={[.06, .012, .009]} /><meshStandardMaterial color="#744f49" roughness={.9} /></mesh>
    {index % 4 === 0 && <group><mesh position={[0, 1.27, .182]}><coneGeometry args={[.085, .22, 3]} /><meshStandardMaterial color="#e1e2d8" roughness={.75} /></mesh><Block position={[0, .99, .19]} scale={[.035, .34, .018]} color="#bd554a" /></group>}
    {[-1, 1].map((side) => <group key={`arm-${side}`} ref={(el) => { gaitRef.current[side < 0 ? 0 : 1] = el }} position={[0, 1.1, 0]}>
      <mesh position={[side * .245, -.01, 0]} rotation={[0, 0, side * -.08]}><capsuleGeometry args={[.057, .34, 3, 6]} /><meshStandardMaterial color={outfit} roughness={.92} /></mesh>
      <mesh position={[side * .245, -.29, .012]}><sphereGeometry args={[.065, 8, 6]} /><meshStandardMaterial color={skin} roughness={.92} /></mesh>
    </group>)}
    {[-1, 1].map((side) => <group key={`leg-${side}`} ref={(el) => { gaitRef.current[side < 0 ? 2 : 3] = el }} position={[0, .66, 0]}>
      <mesh position={[side * .095, -.26, 0]} castShadow><capsuleGeometry args={[.068, .43, 3, 6]} /><meshStandardMaterial color={trousers} roughness={.94} /></mesh>
      <mesh position={[side * .095, -.52, .07]}><boxGeometry args={[.13, .09, .25]} /><meshStandardMaterial color="#292d30" roughness={.86} /></mesh>
    </group>)}
  </group>
}
function RoomFurniture({ node, surfaces }) {
  const { id, x, z, floor: floorIndex } = node, y = floorIndex * 3.5 + .12
  if (id.endsWith('server')) return <group>
    {[x - .48, x + .48].map((rackX, i) => <group key={i}>
      <Block position={[rackX, y + .85, z - .1]} scale={[.62, 1.55, .8]} color="#303a40" roughness={.38} metalness={.48} />
      {[0, 1, 2, 3, 4].map((n) => <Block key={n} position={[rackX, y + .35 + n * .23, z + .312]} scale={[.45, .025, .018]} color={n % 2 ? '#468d88' : '#697982'} roughness={.4} metalness={.5} />)}
      {[0, 1, 2].map((n) => <mesh key={n} position={[rackX - .18 + n * .16, y + .58, z + .33]}><sphereGeometry args={[.025, 7, 6]} /><meshBasicMaterial color={n === 1 ? '#61db9c' : '#5bc9dc'} /></mesh>)}
    </group>)}
    <Block position={[x, y + .06, z + .66]} scale={[1.8, .12, .1]} color="#343c3d" />
  </group>
  if (id.endsWith('pantry')) return <group>
    <Block position={[x, y + .55, z - .25]} scale={[2.5, 1.05, .52]} color="#a9b1a9" />
    <Block position={[x, y + 1.1, z - .25]} scale={[2.58, .08, .58]} color="#d5d1c5" roughness={.38} />
    <Block position={[x + .85, y + .7, z + .35]} scale={[.45, 1.4, .45]} color="#818f89" />
    {[-.45, .3].map((dx) => <group key={dx}><mesh position={[x + dx, y + .48, z + .52]}><cylinderGeometry args={[.16, .16, .08, 12]} /><meshStandardMaterial color="#8c6748" roughness={.62} /></mesh><Block position={[x + dx, y + .22, z + .52]} scale={[.07, .48, .07]} color="#555a55" /></group>)}
  </group>
  if (id.endsWith('store')) return <group>
    {[-.45, .35].map((dx, i) => <group key={i}>
      <Block position={[x + dx, y + .78, z]} scale={[.08, 1.5, .9]} color="#58665f" metalness={.55} />
      {[.35, .78, 1.2].map((h) => <Block key={h} position={[x + dx, y + h, z]} scale={[.86, .06, .9]} color="#786b56" />)}
      {[.45, .9].map((h, j) => <Block key={h} position={[x + dx, y + h, z + (j ? -.18 : .18)]} scale={[.31, .31, .28]} color={j ? '#a1815a' : '#87968b'} />)}
    </group>)}
  </group>
  return <group>
    <Block position={[x, y + .78, z]} scale={[1.85, .12, .88]} color="#8c7458" roughness={.5} map={surfaces.wood} bumpMap={surfaces.wood} />
    <Block position={[x, y + .84, z - .2]} scale={[.68, .48, .055]} color="#303b40" roughness={.35} metalness={.3} />
    <Block position={[x, y + .84, z - .16]} scale={[.58, .36, .025]} color="#6e99a0" roughness={.28} metalness={.12} />
    <Block position={[x - .68, y + .48, z + .68]} scale={[.48, .08, .45]} color="#536b65" />
    <Block position={[x - .68, y + .25, z + .68]} scale={[.32, .42, .32]} color="#424c49" />
    <Block position={[x + .55, y + .44, z - .05]} scale={[.12, .68, .12]} color="#695b4c" />
    <mesh position={[x + .55, y + .8, z - .05]}><sphereGeometry args={[.23, 12, 8]} /><meshStandardMaterial color="#60766e" roughness={.8} /></mesh>
    <Block position={[x + .55, y + .08, z - .05]} scale={[.72, .1, .68]} color="#515c58" />
  </group>
}

function FloorPlatform({ surfaces }) {
  const panels = [
    [0, -2.325, 24.3, 8.65],
    [0, 4.325, 14.4, 4.65],
    [-11.475, 4.325, 1.35, 4.65],
    [11.475, 4.325, 1.35, 4.65],
  ]
  return <>
    {panels.map(([x, z, width, depth], i) => <group key={i}>
      <Block position={[x, -.04, z]} scale={[width, .2, depth]} color="#737c76" roughness={.96} map={surfaces.concrete} bumpMap={surfaces.concrete} bumpScale={.055} />
      <Block position={[x, .075, z]} scale={[width, .045, depth]} color={i % 2 ? '#b6b9ab' : '#c4c5b7'} roughness={.88} map={surfaces.floor} bumpMap={surfaces.floor} bumpScale={.02} />
    </group>)}
    {Array.from({ length: 11 }, (_, i) => {
      const x = -10 + i * 2
      const segments = Math.abs(x) > 7.2 && Math.abs(x) < 10.8 ? [[-6.4, 2]] : [[-6.4, 6.4]]
      return segments.map(([z1, z2], j) => <Block key={`${i}-${j}`} position={[x, .1, (z1 + z2) / 2]} scale={[.012, .006, z2 - z1]} color="#8f988f" />)
    })}
    {Array.from({ length: 7 }, (_, i) => {
      const z = -6 + i * 2
      const segments = z > 2 ? [[-12, -10.8], [-7.2, 7.2], [10.8, 12]] : [[-12, 12]]
      return segments.map(([x1, x2], j) => <Block key={`${i}-${j}`} position={[(x1 + x2) / 2, .1, z]} scale={[x2 - x1, .006, .012]} color="#8f988f" />)
    })}
  </>
}

function Staircase({ floor, x }) {
  const rise = 1.75, run = 2.2, steps = 10
  return <group position={[0, floor * 3.5, 0]}>
    <Block position={[x, .02, 5]} scale={[3.2, .16, 2.4]} color="#a9afa6" roughness={.75} />
    {Array.from({ length: steps }, (_, i) => <Block key={`lower-${i}`} position={[x - .8, .1 + rise * (i + 1) / steps - .08, 5 - (i + .5) * run / steps]} scale={[1.15, .16, .26]} color={i % 2 ? '#777f7a' : '#a9afa6'} roughness={.75} />)}
    <Block position={[x, 1.77, 2.4]} scale={[3.2, .16, .8]} color="#a9afa6" roughness={.75} />
    {Array.from({ length: steps }, (_, i) => <Block key={`upper-${i}`} position={[x + .8, 1.85 + rise * (i + 1) / steps - .08, 2.8 + (i + .5) * run / steps]} scale={[1.15, .16, .26]} color={i % 2 ? '#777f7a' : '#a9afa6'} roughness={.75} />)}
    <Block position={[x, 3.52, 5]} scale={[3.2, .16, 2.4]} color="#a9afa6" roughness={.75} />
  </group>
}

function Model({ simRef, options, cameraMode, timeOfDay }) {
  const occupants = useRef([]), limbRefs = useRef([]), fireMeshes = useRef([]), smokeMeshes = useRef([]), controls = useRef()
  const { size } = useThree()
  const surfaces = useMemo(() => ({ concrete: makeSurfaceTexture('concrete'), floor: makeSurfaceTexture('floor'), wood: makeSurfaceTexture('wood'), carpet: makeSurfaceTexture('carpet') }), [])
  const floorView = cameraMode.startsWith('Floor') ? Number(cameraMode.slice(-1)) - 1 : null
  useEffect(() => {
    let target, position
    if (floorView !== null) {
      const panelWidth = size.width <= 720 ? Math.min(300, size.width - 24) : 310
      const panelLeft = size.width <= 720 ? 9 : 16
      const visibleWidth = Math.max(1, size.width - panelLeft - panelWidth - 16)
      const visibleHeightRatio = Math.max(.6, (size.height - 120) / size.height)
      const aspect = size.width / size.height
      const tanHalfFov = Math.tan(42 * Math.PI / 360)
      const distance = Math.max(18, 24.3 / (2 * tanHalfFov * aspect * (visibleWidth / size.width) * .86), 13.3 / (2 * tanHalfFov * visibleHeightRatio * .86))
      const visibleCenter = (panelLeft + panelWidth + visibleWidth / 2) / size.width
      const targetX = -(visibleCenter - .5) * 2 * distance * tanHalfFov * aspect
      target = [targetX, floorView * 3.5 + 1.1, 0]
      position = [targetX, target[1] + distance, .1]
    } else {
      target = [0, 8, 0]
      position = cameraMode === 'Top down' ? [0, 35, .1] : [22, 21, 25]
    }
    controls.current?.object.position.set(...position)
    controls.current?.target.set(...target)
    controls.current?.update()
  }, [cameraMode, floorView, size.width, size.height])
  useFrame((_, delta) => {
    const s = simRef.current
    advanceSimulation(s, delta)
    if (s.occupants.every((o) => o.evacuated)) s.running = false
    occupants.current.forEach((mesh, i) => {
      const o = s.occupants[i]
      if (!mesh) return
      if (o) {
        const from = o.evacuated ? (o.chosenExit === 'west-exit' ? 'assembly-west' : 'assembly-east') : o.node
        const to = o.evacuated ? from : o.route?.[1] || from
        const path = getMovementPath(s.graph, from, to)
        const position = samplePath(path, o.evacuated ? 0 : o.progress)
        mesh.visible = !!options.occupants && (!o.evacuated || floorView === null)
        if (floorView !== null) {
          const floorBase = floorView * 3.5 + .1
          mesh.visible = mesh.visible && position[1] >= floorBase - .05 && position[1] <= floorBase + 3.6 && Math.abs(position[0]) <= 12.2 && Math.abs(position[2]) <= 6.7
        }
        mesh.position.set(...position)
        const ahead = samplePath(path, Math.min(1, o.progress + .01))
        if (!o.evacuated && (ahead[0] !== position[0] || ahead[2] !== position[2])) mesh.rotation.y = Math.atan2(ahead[0] - position[0], ahead[2] - position[2])
        const stride = o.progress > 0 ? Math.sin(s.time * o.speed * 11 + i) * .35 : 0
        limbRefs.current[i]?.forEach((limb, limbIndex) => { if (limb) limb.rotation.x = limbIndex % 2 ? -stride : stride })
      }
    })
    const ids = Object.keys(s.graph.nodes)
    ids.forEach((id, i) => {
      const node = s.graph.nodes[id], fire = s.fire[id], smoke = s.smoke[id]
      const fm = fireMeshes.current[i], sm = smokeMeshes.current[i]
      if (fm) { fm.visible = options.fire && fire > .015; fm.scale.setScalar(.3 + fire * 1.3); fm.material.opacity = .45 + fire * .5 }
      if (sm) { sm.visible = options.smoke && smoke > .03; sm.scale.set(1 + smoke * 2, .5 + smoke * 1.6, 1 + smoke * 1.7); sm.material.opacity = smoke * .44 }
    })
  })
  const s = simRef.current, nodeIds = Object.keys(s.graph.nodes), floors = [0, 1, 2, 3, 4]
  return <>
    <color attach="background" args={['#101a17']} /><ambientLight intensity={.72} /><hemisphereLight args={['#e2f0ed', '#566050', 1.05]} /><directionalLight position={[8, 24, 12]} intensity={2.5} castShadow shadow-mapSize={[2048, 2048]} />
    {floorView === null && <Environment layout="autonomous" timeOfDay={timeOfDay} showAssembly />}
    {floors.filter((f) => floorView === null || floorView === f).map((f) => <group key={f} position={[0, f * 3.5, 0]}>
      <FloorPlatform surfaces={surfaces} />
      <Block position={[0, 1.38, -6.35]} scale={[24, 2.76, .3]} color="#aeb8b1" roughness={.92} map={surfaces.concrete} bumpMap={surfaces.concrete} />
      {[-9.1, -4.55, 0, 4.55, 9.1].map((x, i) => <group key={`win-${i}`}>
        <Block position={[x, 1.55, -6.17]} scale={[3.65, 1.48, .045]} color="#9abfc5" transparent opacity={.56} roughness={.12} metalness={.15} transmission={.35} />
        <Block position={[x, 2.31, -6.13]} scale={[3.72, .08, .1]} color="#d3d6c9" />
        <Block position={[x, .79, -6.13]} scale={[3.72, .08, .1]} color="#d3d6c9" />
        <Block position={[x - 1.84, 1.55, -6.13]} scale={[.08, 1.62, .1]} color="#d3d6c9" />
        <Block position={[x + 1.84, 1.55, -6.13]} scale={[.08, 1.62, .1]} color="#d3d6c9" />
        <Block position={[x, 1.55, -6.1]} scale={[.055, 1.42, .1]} color="#d3d6c9" />
      </group>)}
      {[-11.9, 11.9].map((x) => <group key={`side-wall-${x}`}>
        <Block position={[x, 1.38, -4.4]} scale={[.3, 2.76, 4.2]} color="#aeb8b1" map={surfaces.concrete} bumpMap={surfaces.concrete} />
        <Block position={[x, 1.38, .6]} scale={[.3, 2.76, 5.8]} color="#aeb8b1" map={surfaces.concrete} bumpMap={surfaces.concrete} />
        <Block position={[x + (x < 0 ? .18 : -.18), 2.25, 5]} scale={[.08, .24, 1.5]} color="#27764e" />
        <Text position={[x + (x < 0 ? .23 : -.23), 2.25, 5]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} fontSize={.14} color="white" anchorX="center" anchorY="middle">EXIT</Text>
      </group>)}
      {[[-9.4, 4.4], [-4.65, 3.1], [-1.55, 1.1], [3.6, 5.2], [9.4, 4.4]].map(([x, width], i) => <Block key={`partition-${i}`} position={[x, 1.34, -2.72]} scale={[width, 2.68, .16]} color="#d0d4cc" />)}
      {[[-11, -5.7], [11, -5.7], [-11, 5.7], [11, 5.7]].map(([x, z], i) => <Block key={`column-${i}`} position={[x, 1.38, z]} scale={[.48, 2.76, .48]} color="#d0d4cb" map={surfaces.concrete} bumpMap={surfaces.concrete} />)}
      {/* Recessed door panels at the office and service-room openings. */}
      {[-6.7, -2.6, 0, 6.7].map((x) => <group key={`door-${x}`} position={[x, .1, -2.68]}>
        <Block position={[0, .94, 0]} scale={[.95, 1.85, .1]} color="#765a42" roughness={.55} map={surfaces.wood} bumpMap={surfaces.wood} />
        <Block position={[0, .95, .06]} scale={[.78, 1.62, .025]} color="#987654" roughness={.5} map={surfaces.wood} bumpMap={surfaces.wood} />
        <mesh position={[.3, .92, .09]}><sphereGeometry args={[.035, 8, 6]} /><meshStandardMaterial color="#d8bb7a" metalness={.6} roughness={.3} /></mesh>
      </group>)}
      <Text position={[-10.7, 2.68, 5.45]} fontSize={.3} color="#24493a">FLOOR {f + 1}</Text>
    </group>)}
    {floors.filter((f) => f < 4 && (floorView === null || floorView === f || floorView === f + 1)).flatMap((f) => [-9, 9].map((x) => <Staircase key={`stair-${f}-${x}`} floor={f} x={x} />))}
    {nodeIds.map((id) => { const n = s.graph.nodes[id]; return n.room && (floorView === null || n.floor === floorView) ? <group key={id}>
      <RoomFurniture node={n} surfaces={surfaces} />
      <Text position={[n.x, n.floor * 3.5 + 2.15, n.z - .9]} fontSize={.2} color="#35493e" anchorX="center" anchorY="middle">{id.split('-').slice(1).join(' ').toUpperCase()}</Text>
      <mesh ref={(el) => { fireMeshes.current[nodeIds.indexOf(id)] = el }} position={[n.x, n.floor * 3.5 + .75, n.z]}><sphereGeometry args={[.48, 12, 10]} /><meshBasicMaterial color="#ff5426" transparent /></mesh>
    </group> : null })}
    {nodeIds.map((id, i) => { const n = s.graph.nodes[id]; return floorView === null || (n.floor === floorView && !n.assembly) ? <group key={`haz-${id}`}>
      <mesh ref={(el) => { smokeMeshes.current[i] = el }} position={[n.x, n.floor * 3.5 + 1.65, n.z]}><sphereGeometry args={[.7, 10, 8]} /><meshBasicMaterial color="#46504c" transparent depthWrite={false} /></mesh>
      {!n.room && <Block position={[n.x, n.floor * 3.5 + .2, n.z]} scale={[1.1, .4, .9]} color={n.exit ? '#258458' : '#44534a'} />}
      {options.heatmap && n.room && <mesh position={[n.x, n.floor * 3.5 + .012, n.z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.8, 2.2]} /><meshBasicMaterial color={s.hazard[id] > .62 ? '#fa422b' : s.hazard[id] > .28 ? '#efb544' : '#45b879'} transparent opacity={.22 + (s.hazard[id] || 0) * .42} depthWrite={false} /></mesh>}
    </group> : null })}
    {Array.from({ length: 100 }, (_, i) => <Person key={i} index={i} personRef={(el) => { occupants.current[i] = el }} gaitRef={{ current: limbRefs.current[i] || (limbRefs.current[i] = []) }} />)}
    {floorView === null && <>
      <Block position={[0, -.2, 4]} scale={[36, .2, 22]} color="#555d59" roughness={.96} />
      <Block position={[0, -.09, 4]} scale={[36, .025, 22]} color="#777b70" roughness={.9} />
      {[-7, 7].map((x, i) => <group key={`assembly-${i}`} position={[x, -.04, 10]}><mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.9, 32]} /><meshStandardMaterial color="#28734e" roughness={.9} /></mesh><mesh position={[0, .04, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[2.25, 2.43, 32]} /><meshBasicMaterial color="#b1d1a5" side={2} /></mesh><Text position={[0, .12, .35]} rotation={[-Math.PI / 2, 0, 0]} fontSize={.32} color="white" anchorX="center">ASSEMBLY {i ? 'EAST' : 'WEST'}</Text></group>)}
    </>}
    {options.routes && s.occupants.filter((o) => !o.evacuated && o.route.length > 1).flatMap((o) => o.route.slice(1).map((to, i) => {
      const from = o.route[i], start = s.graph.nodes[from], end = s.graph.nodes[to]
      const edge = s.graph.edges.find((candidate) => (candidate.from === from && candidate.to === to) || (candidate.from === to && candidate.to === from))
      if (floorView !== null && (edge?.kind === 'exit' || edge?.kind === 'outdoor' || start.assembly || end.assembly)) return null
      const points = getMovementPath(s.graph, from, to)
      const visiblePoints = floorView === null ? points : points.filter((point) => point[1] >= floorView * 3.5 + .05 && point[1] <= (floorView + 1) * 3.5 + .15)
      return visiblePoints.length > 1 ? <Line key={`route-${o.id}-${i}`} points={visiblePoints} color="#62dc92" lineWidth={1} transparent opacity={.13} /> : null
    }))}
    <OrbitControls ref={controls} makeDefault target={[0, 8, 0]} minDistance={12} maxDistance={100} maxPolarAngle={Math.PI * .48} />
  </>
}

export default function AutonomousSimulation({ onBack, timeOfDay = 'sunset' }) {
  const simRef = useRef(createSimulation()), [, render] = useState(0), [options, setOptions] = useState({ fire: true, smoke: true, occupants: true, heatmap: false, routes: true }), [benchmark, setBenchmark] = useState(null)
  const [cameraMode, setCameraMode] = useState('Building')
  useEffect(() => { const id = setInterval(() => render((v) => v + 1), 300); return () => clearInterval(id) }, [])
  const s = simRef.current, evacuated = s.occupants.filter((o) => o.evacuated).length, remaining = s.occupants.length - evacuated
  const toggle = (key) => setOptions((v) => ({ ...v, [key]: !v[key] }))
  const compareStrategies = () => {
    const run = (sprinkler) => {
      const candidate = createSimulation(7, s.occupants.length); candidate.sprinkler = sprinkler
      for (let i = 0; i < 9000 && candidate.occupants.some((o) => !o.evacuated); i++) advanceSimulation(candidate, .1)
      const arrivals = candidate.occupants.filter((o) => o.arrivalTime != null).map((o) => o.arrivalTime)
      return { evacuated: arrivals.length, total: candidate.occupants.length, completionTime: arrivals.length === candidate.occupants.length ? Math.max(...arrivals) : null, averageTime: arrivals.length ? arrivals.reduce((a, x) => a + x, 0) / arrivals.length : null, exposure: candidate.occupants.reduce((a, o) => a + o.exposure, 0) / candidate.occupants.length, westExit: candidate.exitLoads['west-exit'], eastExit: candidate.exitLoads['east-exit'] }
    }
    setBenchmark({ sprinklers: run(true), noSprinklers: run(false) })
  }
  const downloadReport = () => {
    const data = { generatedAt: new Date().toISOString(), model: 'ResQ3D simplified educational model', totalOccupants: s.occupants.length, evacuated, remaining, elapsedSeconds: s.time, averageEvacuationSeconds: s.occupants.filter((o) => o.arrivalTime != null).reduce((a, o, _, arr) => a + o.arrivalTime / arr.length, 0), exitUtilization: s.exitLoads, stairTransitions: s.stairLoads, averageExposureIndex: s.occupants.reduce((a, o) => a + o.exposure, 0) / s.occupants.length, peakCorridorNodeOccupancy: s.peakCrowd, routeRecalculations: s.routeEvents, unsafeRouteSelections: s.unsafeSelections, roomsWithFire: Object.values(s.fire).filter((v) => v > .08).length, smokeAffectedAreas: Object.values(s.smoke).filter((v) => v > .08).length }
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); link.download = 'resq3d-evacuation-report.json'; link.click(); URL.revokeObjectURL(link.href)
  }
  return <main className="auto-shell"><Canvas shadows dpr={[1, 1.4]} camera={{ position: [22, 21, 25], fov: 42 }}><Model simRef={simRef} options={options} cameraMode={cameraMode} timeOfDay={timeOfDay} /></Canvas>
    <header className="auto-header"><button onClick={onBack}><ArrowLeft size={15} /> BRIEFING</button><b>RESQ<span>3D</span> <small>EMERGENCY OPERATIONS</small></b><span className="auto-live"><i /> {remaining ? 'SIMULATION LIVE' : 'EVACUATION COMPLETE'}</span></header>
    <aside className="auto-panel"><div className="auto-kicker">BUILDING MONITOR <span>01</span></div><h1>Autonomous evacuation</h1><p>Five-storey commercial facility · Scenario 04 · Server room ignition</p>
    <div className="auto-actions"><button onClick={() => { s.running = !s.running; render((v) => v + 1) }}>{s.running ? <Pause size={14} /> : <Play size={14} />}{s.running ? 'Pause' : 'Resume'}</button><button onClick={() => { simRef.current = createSimulation(); setBenchmark(null); render((v) => v + 1) }}><RotateCcw size={14} /> Restart</button></div>
      <div className="auto-speed">SIMULATION SPEED {[1, 2, 4].map((n) => <button className={s.speed === n ? 'active' : ''} onClick={() => { s.speed = n; render((v) => v + 1) }}>{n}×</button>)}</div>
      <div className="auto-metrics"><div><span>OCCUPANTS</span><b><Users size={16} /> {s.occupants.length}</b></div><div><span>EVACUATED</span><b className="mint">{evacuated}</b></div><div><span>REMAINING</span><b>{remaining}</b></div><div><span>ELAPSED</span><b>{Math.floor(s.time / 60).toString().padStart(2, '0')}:{Math.floor(s.time % 60).toString().padStart(2, '0')}</b></div></div>
      <div className="auto-progress"><i style={{ width: `${evacuated / s.occupants.length * 100}%` }} /></div>
      <div className="auto-row"><Flame size={15} /> FIRE & SMOKE MODEL <span>{s.alarm ? 'ALARM ACTIVE' : 'DETECTING'}</span></div>
      <label className="auto-check"><input type="checkbox" checked={s.sprinkler} onChange={(e) => { s.sprinkler = e.target.checked }} /> Automatic sprinklers active</label><label className="auto-check"><input type="checkbox" checked={s.ventilation} onChange={(e) => { s.ventilation = e.target.checked }} /> Mechanical ventilation active</label><label className="auto-check"><input type="checkbox" checked={s.doorClosed} onChange={(e) => { s.doorClosed = e.target.checked }} /> Compartment doors closed</label>
      <div className="auto-divider" /><div className="auto-kicker">DISPLAY LAYERS</div>{Object.entries({ occupants: 'Occupants', fire: 'Fire intensity', smoke: 'Smoke concentration', heatmap: 'Risk heatmap', routes: 'Evacuation routes' }).map(([key, label]) => <label className="auto-check" key={key}><input type="checkbox" checked={options[key]} onChange={() => toggle(key)} /> {label}</label>)}
      <div className="auto-divider" /><div className="auto-kicker">CAMERA VIEW</div><div className="auto-camera">{['Building', 'Top down', 'Floor 1', 'Floor 2', 'Floor 3', 'Floor 4', 'Floor 5'].map((v) => <button key={v} className={cameraMode === v ? 'active' : ''} onClick={() => setCameraMode(v)}>{v}</button>)}</div>
      <div className="auto-divider" /><div className="auto-kicker">LIVE PERFORMANCE</div><div className="auto-report-row"><span>Peak node occupancy</span><b>{s.peakCrowd}</b></div><div className="auto-report-row"><span>Route recalculations</span><b>{s.routeEvents}</b></div><div className="auto-report-row"><span>Average exposure index</span><b>{(s.occupants.reduce((a, o) => a + o.exposure, 0) / s.occupants.length).toFixed(2)}</b></div><div className="auto-report-row"><span>West / east exit use</span><b>{s.exitLoads['west-exit']} / {s.exitLoads['east-exit']}</b></div><div className="auto-report-row"><span>Stair transitions W / E</span><b>{s.stairLoads.west} / {s.stairLoads.east}</b></div><div className="auto-report-row"><span>Fire affected rooms</span><b>{Object.values(s.fire).filter((x) => x > .08).length}</b></div><div className="auto-report-row"><span>Smoke affected areas</span><b>{Object.values(s.smoke).filter((x) => x > .08).length}</b></div>
      <button className="auto-report-button" onClick={compareStrategies}><GitCompare size={13} /> Compare: sprinklers on vs off</button>{benchmark && <div className="auto-benchmark"><b>Same seed and occupants · 15 minute limit</b><div>Sprinklers on <span>{benchmark.sprinklers.evacuated}/{benchmark.sprinklers.total} evacuated · {benchmark.sprinklers.completionTime?.toFixed(0) ?? 'incomplete'} s · exposure {benchmark.sprinklers.exposure.toFixed(2)}</span></div><div>Sprinklers off <span>{benchmark.noSprinklers.evacuated}/{benchmark.noSprinklers.total} evacuated · {benchmark.noSprinklers.completionTime?.toFixed(0) ?? 'incomplete'} s · exposure {benchmark.noSprinklers.exposure.toFixed(2)}</span></div></div>}
      {!remaining && <button className="auto-report-button" onClick={downloadReport}><Download size={13} /> Download final report</button>}
      <div className="auto-disclaimer">Simplified educational model. Not a certified fire or evacuation engineering tool.</div>
    </aside>
    <div className="auto-legend"><i className="fire-key" /> Fire <i className="smoke-key" /> Smoke <i className="people-key" /> Occupants <i className="exit-key" /> Exit / stair</div>
    <div className="auto-clock">SIM TIME <b>{s.time.toFixed(1)} s</b> <span>·</span> MODEL STEP 0.1 s</div>
  </main>
}
