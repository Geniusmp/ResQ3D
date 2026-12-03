import { useCallback, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, PointerLockControls, Text } from '@react-three/drei'
import * as THREE from 'three'
import { canMoveTo } from '../systems/collisionSystem.js'
import Environment from './Environment.jsx'

const vecs = {
  'f0-hall': [0, 1.66, 1.4], 'f0-west': [-6, 1.66, 0], 'f0-east': [6, 1.66, 0], 'f0-west-exit': [-10.8, 1.66, 0], 'f0-east-exit': [10.8, 1.66, 0],
  'f0-stairs': [8, 1.66, -4], 'f1-hall': [0, 5.66, 1.4], 'f1-stairs': [8, 5.66, -4], 'f2-hall': [0, 9.66, 1.4], 'f2-stairs': [8, 9.66, -4],
  'f3-hall': [0, 13.66, 1.4], 'f3-stairs': [8, 13.66, -4], 'f4-hall': [0, 17.66, 1.4], 'f4-stairs': [8, 17.66, -4],
}
for (let i = 0; i < 5; i++) vecs[`f${i}-west-stairs`] = [-8, i * 4 + 1.66, -4]
const floorY = (floor) => floor * 4

function Block({ position, scale, color = '#b5c2b9', emissive, ...props }) {
  return <mesh position={position} scale={scale} castShadow receiveShadow {...props}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={color} roughness={0.86} emissive={emissive || '#000000'} emissiveIntensity={emissive ? 1.2 : 0} /></mesh>
}

function TrainingFloor({ floor, doorOpen }) {
  const y = floorY(floor)
  const wall = '#aab8ae'
  return <group position={[0, y, 0]}>
    <Block position={[0, -0.12, 0]} scale={[21, 0.24, 16]} color={floor % 2 ? '#9daea3' : '#aebdb2'} />
    <Block position={[0, 1.8, -8]} scale={[20, 3.6, 0.24]} color={wall} />
    {floor === 0 ? <><Block position={[-10, 1.8, -5.2]} scale={[0.24, 3.6, 5.6]} color={wall} /><Block position={[-10, 1.8, 5.2]} scale={[0.24, 3.6, 5.6]} color={wall} /></> : <Block position={[-10, 1.8, 0]} scale={[0.24, 3.6, 16]} color={wall} />}
    <Block position={[10, 1.8, -3.3]} scale={[0.24, 3.6, 9.4]} color={wall} />
    <Block position={[10, 1.8, 6.1]} scale={[0.24, 3.6, 3.8]} color={wall} />
    {/* The east exit gap is left open on ground floor; upper floors have a solid end wall. */}
    {floor > 0 && <Block position={[10, 1.8, 0]} scale={[0.24, 3.6, 2.8]} color={wall} />}
    {/* Interior partition with broad door opening. */}
    <Block position={[-6.3, 1.8, -1.9]} scale={[7.4, 3.6, 0.2]} color={wall} />
    <Block position={[4.35, 1.8, -1.9]} scale={[3.5, 3.6, 0.2]} color={wall} />
    <Block position={[9, 1.8, -1.9]} scale={[2, 3.6, 0.2]} color={wall} />
    <Block position={[0, 3.57, -1.9]} scale={[5.2, 0.18, 0.25]} color="#d0d7d1" />
    <Block position={[-8.8, 0.9, -4.8]} scale={[1.5, 1.8, 0.12]} color="#74877a" />
    <Block position={[-8.8, 1.85, -4.8]} scale={[1.6, 0.12, 0.18]} color="#aa8a62" />
    <Block position={[-8.8, 0.9, -4.8]} scale={[0.12, 1.8, 1.15]} color="#aa8a62" />
    <Block position={[7.5, 0.65, 3.6]} scale={[1.6, 1.3, 0.9]} color="#818e85" />
    <Block position={[7.5, 1.34, 3.6]} scale={[1.72, 0.1, 0.98]} color="#a8b5aa" />
    {/* Dining / work table */}
    <Block position={[-5.2, 0.95, 3.4]} scale={[2.2, 0.14, 1.2]} color="#987454" />
    {[-6, -4.4].flatMap((x) => [2.95, 3.85].map((z) => <Block key={`${x}-${z}`} position={[x, 0.46, z]} scale={[0.12, 0.9, 0.12]} color="#695643" />))}
    {/* Resting / meeting table, also a cover target during a quake. */}
    <Block position={[-1.5, 0.92, 3.8]} scale={[2.1, 0.16, 1.2]} color="#987454" />
    {[-2.3, -.7].flatMap((x) => [3.4, 4.2].map((z) => <Block key={`s-${x}-${z}`} position={[x, 0.45, z]} scale={[0.13, 0.9, 0.13]} color="#695643" />))}
    {/* Stair core and clearly visible stair treads. */}
    {Array.from({ length: 8 }, (_, i) => <Block key={i} position={[7.7, 0.16 + i * 0.15, -6.5 + i * 0.48]} scale={[2.2, 0.2, 0.55]} color={i % 2 ? '#8f9d93' : '#bcc6bf'} />)}
    {Array.from({ length: 8 }, (_, i) => <Block key={`west-${i}`} position={[-7.7, 0.16 + i * 0.15, -6.5 + i * 0.48]} scale={[2.2, 0.2, 0.55]} color={i % 2 ? '#8f9d93' : '#bcc6bf'} />)}
    <Block position={[7.7, 1.95, -4.2]} scale={[2.5, 0.14, 0.28]} color="#75867b" />
    {/* Door that opens and closes through E. */}
    <group position={[0, 0, -1.75]} rotation={[0, doorOpen ? -0.95 : 0, 0]}>
      <Block position={[0, 1.35, 0]} scale={[1.35, 2.7, 0.12]} color="#87664a" />
      <Block position={[0.48, 1.35, 0.08]} scale={[0.06, 0.08, 0.06]} color="#e6c783" />
    </group>
    {/* Emergency exit sign */}
    <Block position={[8.95, 3.15, 5.8]} scale={[1.2, 0.32, 0.09]} color="#24734f" emissive="#126b3a" />
    <Text position={[8.95, 3.15, 5.87]} fontSize={0.17} color="white" anchorX="center" anchorY="middle">EXIT →</Text>
    {/* Extinguisher */}
    <mesh position={[0, 0.78, 5.8]} castShadow><cylinderGeometry args={[0.19, 0.24, 1.35, 16]} /><meshStandardMaterial color="#c84537" roughness={0.45} /></mesh>
    <Block position={[0, 1.5, 5.8]} scale={[0.2, 0.12, 0.18]} color="#323b34" />
    <Block position={[0, 1.75, 5.78]} scale={[0.5, 0.34, 0.06]} color="#24352b" />
    <Text position={[0, 1.75, 5.83]} fontSize={0.08} color="#d7f3df" anchorX="center" anchorY="middle">EXT</Text>
  </group>
}

function Fire({ position }) {
  const flame = useRef(), glow = useRef(), smoke = useRef([])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (flame.current) { flame.current.scale.set(1 + Math.sin(t * 8) * .1, 1 + Math.sin(t * 12) * .17, 1); flame.current.rotation.y = Math.sin(t * 2) * .15 }
    if (glow.current) glow.current.intensity = 2.8 + Math.sin(t * 13) * .55
    smoke.current.forEach((particle, i) => {
      if (!particle) return
      const rise = (t * .48 + i * .31) % 2.1
      particle.position.set(Math.sin(t * 1.2 + i) * .14, .95 + rise, Math.cos(t + i) * .12)
      particle.material.opacity = .23 * (1 - rise / 2.3)
      particle.scale.setScalar(.3 + rise * .28)
    })
  })
  return <group position={position}>
    <mesh ref={flame} position={[0, 0.55, 0]}><coneGeometry args={[0.65, 1.4, 8]} /><meshStandardMaterial color="#ff722d" emissive="#ff4314" emissiveIntensity={2.5} transparent opacity={0.94} /></mesh>
    <mesh position={[0.12, 0.42, 0.08]}><coneGeometry args={[0.34, 0.93, 7]} /><meshStandardMaterial color="#ffd16c" emissive="#ff861f" emissiveIntensity={3} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} ref={(node) => { smoke.current[i] = node }}><sphereGeometry args={[0.48, 9, 8]} /><meshStandardMaterial color="#56615a" transparent opacity={0.18} depthWrite={false} /></mesh>)}
    <pointLight ref={glow} position={[0, 1.25, 0]} color="#ff7a30" intensity={3} distance={9} />
  </group>
}

function EmergencyLights({ powerCut = false }) {
  const lights = useRef([])
  useFrame(({ clock }) => lights.current.forEach((light, i) => { if (light) light.intensity = Math.sin(clock.elapsedTime * 4 + i * Math.PI) > -.25 ? (powerCut ? 2.7 : 1.8) : .08 }))
  return <>{[-7, -2.4, 2.4, 7].map((x, i) => <pointLight key={x} ref={(node) => { lights.current[i] = node }} position={[x, 3.25, 6.9]} color={powerCut ? '#ffad4d' : '#ff5c45'} distance={powerCut ? 8 : 5} intensity={.2} />)}</>
}

function SmokeCloud({ position, level }) {
  if (level <= 0) return null
  const centerY = 3.35 - level * 2.25
  return <group position={position}>{[[0, 0, 0, 2.1], [-1.15, -.22, .28, 1.45], [1.1, -.12, -.24, 1.55]].map(([x, y, z, size], i) => <mesh key={i} position={[x, centerY + y, z]} scale={[size, .56 + level * .55, size * .8]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#69706a" transparent opacity={.05 + level * .24} depthWrite={false} roughness={1} /></mesh>)}</group>
}

function Colleague() {
  return <group position={[0, 0, 1.4]}>
    <mesh position={[0, 1.05, 0]} castShadow><capsuleGeometry args={[.2, .55, 4, 8]} /><meshStandardMaterial color="#997552" roughness={.9} /></mesh>
    <mesh position={[0, 1.67, 0]} castShadow><sphereGeometry args={[.15, 12, 10]} /><meshStandardMaterial color="#c98f6a" roughness={.9} /></mesh>
    <mesh position={[0, 1.74, -.035]}><sphereGeometry args={[.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * .58]} /><meshStandardMaterial color="#342b27" roughness={1} /></mesh>
    <mesh position={[-.24, 1.02, .04]} rotation={[0, 0, -.65]}><capsuleGeometry args={[.06, .43, 3, 6]} /><meshStandardMaterial color="#997552" /></mesh>
    <mesh position={[.24, 1.02, .04]} rotation={[0, 0, .65]}><capsuleGeometry args={[.06, .43, 3, 6]} /><meshStandardMaterial color="#997552" /></mesh>
  </group>
}

function Route({ route, playerFloor }) {
  if (!route?.length) return null
  const pts = route.map((id) => vecs[id]).filter((p) => p && Math.floor(p[1] / 4) === playerFloor).map(([x, y, z]) => [x, Math.floor(y / 4) * 4 + .18, z])
  if (pts.length < 2) return null
  return <Line points={pts} color="#49e58d" lineWidth={5} transparent opacity={0.82} dashed dashSize={0.4} gapSize={0.22} />
}

function World({ scenario, floor, route, doorOpen, earthquake, fireActive, fireLocation = 'east', setNearby, interact, onArrive, onPosition, paused, timeOfDay, crouched = false, smokeIntensity = 0, blockedExit = null, smokeStairwell = null, powerCut = false, fireBurst = false }) {
  const { camera } = useThree()
  const keys = useRef(new Set()), initial = useRef(true), lastFloor = useRef(floor)
  const interactRef = useRef(interact); interactRef.current = interact
  const arriveRef = useRef(onArrive); arriveRef.current = onArrive
  const nearbyRef = useRef(setNearby); nearbyRef.current = setNearby
  const positionRef = useRef(onPosition); positionRef.current = onPosition
  const lastNear = useRef(''); const lastPositionSent = useRef(0)
  useEffect(() => {
    const down = (e) => { if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'KeyE'].includes(e.code)) { e.preventDefault(); keys.current.add(e.code) } }
    const up = (e) => keys.current.delete(e.code)
    const blur = () => keys.current.clear()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur) }
  }, [])
  useEffect(() => {
    if (floor !== lastFloor.current) camera.position.set(7.7, floorY(floor) + 1.66, -4.2)
    else camera.position.set(0, floorY(floor) + 1.66, 5.2)
    lastFloor.current = floor; initial.current = false
  }, [floor, camera])
  const tryMove = (x, z, floorIndex) => {
    // Resolve the axes separately so a wall blocks only the blocked direction;
    // the player can keep moving along it instead of getting pinned in place.
    const currentX = camera.position.x, currentZ = camera.position.z
    const nextX = canMoveTo(x, currentZ, floorIndex, doorOpen) ? x : currentX
    const nextZ = canMoveTo(nextX, z, floorIndex, doorOpen) ? z : currentZ
    camera.position.set(nextX, floorY(floorIndex) + 1.66, nextZ)
  }
  useFrame((state, delta) => {
    if (initial.current) return
    if (!paused) {
      const active = keys.current
      let forward = Number(active.has('KeyW')) - Number(active.has('KeyS'))
      let side = Number(active.has('KeyD')) - Number(active.has('KeyA'))
      if (forward || side) {
        const speed = (active.has('ShiftLeft') || active.has('ShiftRight') ? 5.2 : 3.3) * Math.min(delta, .04)
        const direction = new THREE.Vector3(); camera.getWorldDirection(direction); direction.y = 0; direction.normalize()
        const right = new THREE.Vector3().crossVectors(direction, camera.up).normalize()
        const dx = (direction.x * forward + right.x * side) * speed, dz = (direction.z * forward + right.z * side) * speed
        tryMove(camera.position.x + dx, camera.position.z + dz, floor)
      }
      if (earthquake) { camera.position.x += (Math.random() - .5) * .045; camera.position.z += (Math.random() - .5) * .045 }
    }
    const { x, z } = camera.position
    const objects = [
      { id: 'door', label: doorOpen ? 'Close the corridor door' : 'Open the corridor door', at: [0, -1.7], radius: 2.2 },
      { id: 'extinguisher', label: 'Inspect fire extinguisher · E', at: [0, 5.8], radius: 2.6 },
      { id: 'shelter', label: 'Drop, cover and hold on · E', at: [-1.5, 3.8], radius: 2.4 },
      { id: 'stairs', label: floor === 0 ? 'Take east stairs to first floor · E' : floor === 4 ? 'Take east stairs down · E' : `Use east stair choices · Floor ${floor + 1} · E`, at: [7.7, -4.2], radius: 2.8 },
      { id: 'stairs-west', label: floor === 0 ? 'Take west stairs to first floor · E' : floor === 4 ? 'Take west stairs down · E' : `Use west stair choices · Floor ${floor + 1} · E`, at: [-7.7, -4.2], radius: 2.8 },
      { id: 'sign', label: 'Inspect emergency exit sign · E', at: [8.9, 5.7], radius: 2.3 },
      { id: 'exit', label: 'Continue to the safe assembly point · E', at: [10.5, 0], radius: 2.5 },
    ]
    const nearest = objects.map((o) => ({ ...o, distance: Math.hypot(o.at[0] - x, o.at[1] - z) })).filter((o) => o.distance < o.radius).sort((a, b) => a.distance - b.distance)[0]
    const nearKey = nearest ? `${nearest.id}:${nearest.label}` : ''
    if (nearKey !== lastNear.current) { lastNear.current = nearKey; nearbyRef.current(nearest || null) }
    if (state.clock.elapsedTime - lastPositionSent.current > .22) { lastPositionSent.current = state.clock.elapsedTime; positionRef.current?.({ x, z, floor }) }
    if (activeE.current && nearest) { activeE.current = false; if (!paused) interactRef.current(nearest.id) }
    if (floor === 0 && x > 11 && x < 15 && Math.abs(z - 1.8) < 2.2) arriveRef.current()
    if (floor === 0 && x < -10.5 && Math.abs(z) < 1.6) arriveRef.current()
    camera.position.y = floorY(floor) + (crouched ? .98 : 1.66) + (earthquake ? Math.sin(state.clock.elapsedTime * 24) * .025 : 0)
  })
  const activeE = useRef(false)
  useEffect(() => { const key = (e) => { if (e.code === 'KeyE' && !e.repeat) activeE.current = true }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [])

  const firePositions = scenario === 'fire' && fireActive ? [[fireLocation === 'east' ? 5.8 : -5.8, floorY(0), -0.15]] : []
  if (fireBurst) firePositions.push([0, floorY(0), -1.7])
  const stairX = smokeStairwell === 'west' ? -7.7 : 7.7
  return <>
    <color attach="background" args={[powerCut ? '#080d0b' : scenario === 'fire' ? '#111816' : '#1b2821']} />
    <fog attach="fog" args={[powerCut ? '#141815' : scenario === 'fire' ? '#26322b' : '#314037', 19, 42]} />
    <ambientLight intensity={powerCut ? .16 : scenario === 'fire' ? .48 : 1.05} />
    <directionalLight position={[8, 22, 11]} intensity={powerCut ? .22 : scenario === 'fire' ? .7 : 2.1} castShadow shadow-mapSize={[1024, 1024]} />
    <spotLight position={[0, 11, 5]} angle={.7} penumbra={.5} intensity={1.5} distance={30} color="#e6f2e8" />
    {[0, 1, 2, 3, 4].map((i) => <TrainingFloor key={i} floor={i} doorOpen={doorOpen} />)}
    {[1, 2, 3, 4].map((i) => <Block key={i} position={[0, i * 4 - .16, 0]} scale={[20, .28, 16]} color="#66766c" />)}
    <Environment layout="guided" timeOfDay={timeOfDay} showAssembly powerCut={powerCut} />
    <Colleague />
    {scenario === 'fire' && <SmokeCloud position={[fireLocation === 'east' ? 5.8 : -5.8, 0, -.15]} level={smokeIntensity} />}
    {smokeStairwell && <SmokeCloud position={[stairX, floorY(floor), -4]} level={Math.max(.55, smokeIntensity)} />}
    {blockedExit && <group position={[blockedExit === 'east' ? 9.25 : -9.25, .1, 0]}><Block position={[0, 1.05, 0]} scale={[1.3, 2.1, .55]} color="#b76b43" /><Block position={[0, 1.08, .3]} scale={[1.05, .45, .05]} color="#3d2d22" /><Text position={[0, 1.08, .34]} fontSize={.14} color="#fff0ce" anchorX="center" anchorY="middle">EXIT BLOCKED</Text></group>}
    {firePositions.map((p, i) => <Fire key={i} position={p} />)}
    {(scenario === 'fire' && fireActive || powerCut) && <EmergencyLights powerCut={powerCut} />}
    {scenario === 'fire' && fireActive && <Line points={fireLocation === 'east' ? [[0, .18, 1.4], [6, .18, 0], [10.8, .18, 0]] : [[0, .18, 1.4], [-6, .18, 0], [-10.8, .18, 0]]} color="#ff5145" lineWidth={3} transparent opacity={.55} dashed dashSize={.42} gapSize={.24} />}
    {earthquake && <EarthquakeObjects />}
    <Route route={route} playerFloor={floor} />
    {!paused && <PointerLockControls selector="#game-canvas" />}
  </>
}

function EarthquakeObjects() {
  const group = useRef()
  useFrame(({ clock }) => { if (group.current) { group.current.rotation.z = Math.sin(clock.elapsedTime * 18) * .035; group.current.rotation.x = Math.cos(clock.elapsedTime * 15) * .018 } })
  return <group ref={group} position={[-5, 1, 1]}><Block position={[0, 0, 0]} scale={[1, 1, 1]} color="#a87d58" /><Block position={[0.3, -.3, 0]} scale={[.6, .12, .6]} color="#d0b184" /></group>
}

export default function GameScene(props) {
  const paused = props.paused
  const onInteract = useCallback((id) => props.onInteract(id), [props.onInteract])
  const timeOfDay = props.timeOfDay || (props.scenario === 'fire' ? 'sunset' : 'day')
  return <Canvas id="game-canvas" fallback={<div className="webgl-fallback">3D rendering is unavailable in this browser. Enable WebGL to use the simulator.</div>} shadows dpr={[1, 1.5]} camera={{ position: [0, 1.66, 5.2], fov: 74, near: .1, far: 90 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <World {...props} paused={paused} timeOfDay={timeOfDay} interact={onInteract} />
  </Canvas>
}
