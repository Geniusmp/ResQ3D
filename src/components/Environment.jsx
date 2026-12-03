import { useLayoutEffect, useMemo, useRef } from 'react'
import { Sky, Text } from '@react-three/drei'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'

const layouts = {
  preview: { roadZ: 13, roadX: 19, lotZ: 20, buildings: [[-19, -16], [19, -16], [-25, 4], [25, 4]], assembly: [5.5, .04, .7] },
  guided: { roadZ: 28, roadX: 24, lotZ: 34, buildings: [[-29, -24], [29, -24], [-31, 2], [31, 2]], assembly: [12, .04, 1.8] },
  autonomous: { roadZ: 27, roadX: 27, lotZ: 34, buildings: [[-33, -20], [-23, -23], [23, -23], [33, -20]], assembly: [0, .04, 19] },
}
const palette = {
  day: { sky: '#94b9c5', fog: '#a8b9ae', ambient: 1.0, sun: 2.15 },
  sunset: { sky: '#bd8065', fog: '#9b7668', ambient: .56, sun: 1.15 },
  night: { sky: '#101c2c', fog: '#26313a', ambient: .22, sun: .35 },
}

function Box({ position, scale, color, map, roughness = .88, metalness = 0, ...props }) {
  return <mesh position={position} scale={scale} castShadow receiveShadow {...props}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={color} map={map} roughness={roughness} metalness={metalness} /></mesh>
}

function makeFacadeTexture(night) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 256; canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#9ca79e'; ctx.fillRect(0, 0, 256, 512)
  for (let row = 0; row < 10; row++) for (let col = 0; col < 5; col++) {
    const lit = night && (row * 7 + col * 3) % 5 === 0
    ctx.fillStyle = lit ? '#e2b978' : (row + col) % 3 ? '#48656b' : '#617b7e'
    ctx.fillRect(17 + col * 47, 14 + row * 49, 28, 33)
    ctx.fillStyle = '#c3c7bb'; ctx.fillRect(14 + col * 47, 48 + row * 49, 34, 4)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function foliageLayout(layout) {
  const positions = []
  const sideX = layout === 'preview' ? 15 : 18
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (sideX + (i % 5) * 2.5)
    const z = -16 + Math.floor(i / 2) * 4.8
    positions.push([x, 0, z, .75 + (i % 4) * .11])
  }
  for (let i = 0; i < 12; i++) positions.push([-18 + i * 3.25, 0, layout === 'preview' ? 9 : 12, .75 + (i % 3) * .12])
  return positions
}

function InstancedLandscaping({ layout }) {
  const trunks = useRef(), canopies = useRef(), bushes = useRef()
  const trees = useMemo(() => foliageLayout(layout), [layout])
  const shrubPositions = useMemo(() => trees.filter((_, i) => i % 2 === 0).map(([x, , z, s]) => [x + (x < 0 ? 1.5 : -1.5), .4, z + 1.3, s]), [trees])
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    trees.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y + .95 * s, z); dummy.scale.set(s, 1.9 * s, s); dummy.updateMatrix(); trunks.current?.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, y + 2.55 * s, z); dummy.scale.set(1.65 * s, 1.8 * s, 1.65 * s); dummy.updateMatrix(); canopies.current?.setMatrixAt(i, dummy.matrix)
    })
    shrubPositions.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z); dummy.scale.set(1.4 * s, .75 * s, 1.2 * s); dummy.updateMatrix(); bushes.current?.setMatrixAt(i, dummy.matrix)
    })
    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true
    if (canopies.current) canopies.current.instanceMatrix.needsUpdate = true
    if (bushes.current) bushes.current.instanceMatrix.needsUpdate = true
  }, [trees, shrubPositions])
  return <>
    <instancedMesh ref={trunks} args={[null, null, trees.length]} castShadow><cylinderGeometry args={[.15, .22, 1, 7]} /><meshStandardMaterial color="#69513b" roughness={1} /></instancedMesh>
    <instancedMesh ref={canopies} args={[null, null, trees.length]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#456d49" roughness={1} /></instancedMesh>
    <instancedMesh ref={bushes} args={[null, null, shrubPositions.length]} castShadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#587b50" roughness={1} /></instancedMesh>
  </>
}

function Neighborhood({ layout, windows }) {
  const config = layouts[layout]
  const facades = useMemo(() => config.buildings.map(([x, z], i) => ({ x, z, w: 7 + (i % 2) * 2.5, h: 8 + (i % 3) * 3.8, d: 6 + (i % 2) * 1.5 })), [config])
  return <>
    {facades.map(({ x, z, w, h, d }, i) => <group key={i}>
      <Box position={[x, h / 2, z]} scale={[w, h, d]} color={i % 2 ? '#9a9d91' : '#a79e8e'} roughness={.78} />
      <mesh position={[x, h / 2, z + d / 2 + .012]}><planeGeometry args={[w - .45, h - .45]} /><meshStandardMaterial map={windows} roughness={.28} metalness={.1} /></mesh>
      <Box position={[x, h + .08, z]} scale={[w + .18, .16, d + .18]} color="#5c655e" />
    </group>)}
  </>
}

function ParkedCars({ layout, night }) {
  const config = layouts[layout]
  const colors = ['#b65b49', '#d0cec2', '#536d79', '#bd984f', '#4c6058']
  return <>{colors.map((color, i) => {
    const x = -8 + i * 4
    const z = config.lotZ + (i % 2) * 3.2
    return <group key={i} position={[x, 0, z]} rotation={[0, i % 2 ? Math.PI : 0, 0]}>
      <Box position={[0, .55, 0]} scale={[2.5, .68, 1.18]} color={color} roughness={.48} metalness={.14} />
      <Box position={[0, .98, -.05]} scale={[1.35, .44, 1.03]} color="#52676b" roughness={.18} metalness={.22} />
      {[-.76, .76].map(wx => [-.53, .53].map(wz => <mesh key={`${wx}-${wz}`} position={[wx, .32, wz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.23, .23, .14, 12]} /><meshStandardMaterial color="#222726" roughness={.94} /></mesh>))}
      <mesh position={[1.25, .62, 0]}><boxGeometry args={[.035, .16, .25]} /><meshStandardMaterial color={night ? '#ffbf73' : '#f1e9cf'} emissive={night ? '#ff8c32' : '#000000'} emissiveIntensity={night ? 1.1 : 0} /></mesh>
    </group>
  })}</>
}

function AssemblyPoint({ position }) {
  return <group position={position}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .01, 0]} receiveShadow><circleGeometry args={[3.2, 40]} /><meshStandardMaterial color="#347d55" roughness={.92} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .025, 0]}><ringGeometry args={[2.75, 2.9, 40]} /><meshBasicMaterial color="#d8e7bf" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 1.55, -2.7]} castShadow><cylinderGeometry args={[.07, .09, 3.1, 8]} /><meshStandardMaterial color="#e2e5dc" metalness={.25} /></mesh>
    <Box position={[0, 2.55, -2.7]} scale={[2.9, .85, .14]} color="#216744" />
    <Text position={[0, 2.55, -2.61]} fontSize={.28} color="white" anchorX="center" anchorY="middle">ASSEMBLY POINT</Text>
    {[-1.55, 1.55].map((x, i) => <group key={x} position={[x, 2.05, -2.7]}>
      <mesh><boxGeometry args={[.04, 1.1, .04]} /><meshStandardMaterial color="#e6e8e0" /></mesh>
      <mesh position={[i ? .28 : -.28, .25, 0]}><coneGeometry args={[.3, .48, 3]} /><meshStandardMaterial color={i ? '#d5b565' : '#e6e6d8'} side={THREE.DoubleSide} /></mesh>
    </group>)}
  </group>
}

function StreetLamps({ config }) {
  return <>{[-1, 1].map(side => <group key={side} position={[side * (config.roadX - 2), 0, config.roadZ - 4]}>
    <mesh position={[0, 3.2, 0]}><cylinderGeometry args={[.08, .12, 6.4, 8]} /><meshStandardMaterial color="#424c49" metalness={.45} roughness={.5} /></mesh>
    <mesh position={[side * -.55, 6.35, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[.1, .12, 1.1, 8]} /><meshStandardMaterial color="#424c49" metalness={.45} roughness={.5} /></mesh>
    <mesh position={[side * -1.05, 6.3, 0]}><sphereGeometry args={[.18, 10, 8]} /><meshStandardMaterial color="#ffe0a0" emissive="#ffb65c" emissiveIntensity={1.8} /></mesh>
    <pointLight position={[side * -1.05, 6.05, 0]} color="#ffbd73" intensity={1.1} distance={13} decay={2} />
  </group>)}</>
}

export default function Environment({ layout = 'guided', timeOfDay = 'day', showAssembly = true, powerCut = false }) {
  const config = layouts[layout] || layouts.guided
  const lighting = powerCut ? { ...palette.night, ambient: .08, sun: .06 } : palette[timeOfDay] || palette.day
  const windows = useMemo(() => makeFacadeTexture(timeOfDay === 'night'), [timeOfDay])
  return <>
    <Sky distance={450000} sunPosition={timeOfDay === 'night' ? [-.1, -.15, -1] : timeOfDay === 'sunset' ? [-1, .18, .2] : [80, 35, 60]} inclination={.48} azimuth={.25} turbidity={timeOfDay === 'sunset' ? 10 : 7} rayleigh={timeOfDay === 'night' ? .15 : 1.8} />
    <fog attach="fog" args={[lighting.fog, layout === 'guided' ? 45 : 38, layout === 'guided' ? 105 : 88]} />
    <ambientLight intensity={lighting.ambient} color={timeOfDay === 'sunset' ? '#ffd4ae' : '#e4efe8'} />
    <hemisphereLight args={[timeOfDay === 'night' ? '#354b69' : '#dbe9ef', '#58604b', .55]} />
    <directionalLight position={timeOfDay === 'night' ? [-20, 12, -10] : [-25, 35, 22]} intensity={lighting.sun} color={timeOfDay === 'sunset' ? '#ffc18e' : '#fff1d3'} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-far={100} shadow-camera-left={-45} shadow-camera-right={45} shadow-camera-top={45} shadow-camera-bottom={-45} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -.12, 0]} receiveShadow><planeGeometry args={[150, 140]} /><meshStandardMaterial color={timeOfDay === 'night' ? '#34453b' : '#637b55'} roughness={1} /></mesh>
    <Box position={[0, -.025, config.roadZ]} scale={[config.roadX * 2, .18, 8]} color="#3f4644" roughness={.98} />
    <Box position={[0, .075, config.roadZ - 4.25]} scale={[config.roadX * 2, .12, .45]} color="#c6c0ae" />
    <Box position={[0, .075, config.roadZ + 4.25]} scale={[config.roadX * 2, .12, .45]} color="#c6c0ae" />
    <Box position={[0, -.06, config.lotZ + 4]} scale={[25, .12, 13]} color="#676d69" />
    {Array.from({ length: 7 }, (_, i) => <Box key={`park-${i}`} position={[-10 + i * 3.3, .01, config.lotZ + 4]} scale={[.055, .025, 5.8]} color="#e1ddc9" />)}
    <Box position={[0, .07, config.roadZ]} scale={[.07, .025, 8]} color="#eee3bc" />
    {[-1, 1].map(side => <group key={side}>
      <Box position={[side * (config.roadX - 4), -.025, 0]} scale={[8, .18, config.roadZ * 2 + 12]} color="#3f4644" roughness={.98} />
      {Array.from({ length: 15 }, (_, i) => <Box key={i} position={[side * (config.roadX - 4), .07, -config.roadZ + i * (config.roadZ * 2 / 14)]} scale={[.09, .025, 1.8]} color="#e4dfca" />)}
      <Box position={[side * (config.roadX + .25), .075, 0]} scale={[.45, .12, config.roadZ * 2 + 12]} color="#c6c0ae" />
    </group>)}
    <InstancedLandscaping layout={layout} />
    <Neighborhood layout={layout} windows={windows} />
    <ParkedCars layout={layout} night={timeOfDay === 'night'} />
    {showAssembly && <AssemblyPoint position={config.assembly} />}
    {timeOfDay === 'night' && <StreetLamps config={config} />}
    <EffectComposer multisampling={0}><Bloom intensity={.36} luminanceThreshold={.82} luminanceSmoothing={.22} mipmapBlur /></EffectComposer>
  </>
}
