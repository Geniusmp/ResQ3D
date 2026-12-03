import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment as DreiEnvironment, Float, OrbitControls, Text } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import * as THREE from 'three'
import { makeSurfaceTexture } from '../systems/surfaceTextures.js'
import Environment from './Environment.jsx'

const wall = '#c8d2cc', wallDark = '#9eaea5', floor = '#b8c4bd', glass = '#87bac1', wood = '#9b7151'

function Box({ position, scale, color, map, bumpMap, roughness = .82, metalness = 0, ...props }) {
  return <mesh position={position} scale={scale} castShadow receiveShadow {...props}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={color} map={map} bumpMap={bumpMap} bumpScale={.035} roughness={roughness} metalness={metalness} /></mesh>
}

function Window({ position }) {
  return <group position={position}><Box position={[0, 0, 0]} scale={[1.12, 1.02, 0.12]} color="#66716d" /><mesh position={[0, 0, 0.075]} scale={[0.91, 0.8, 0.025]}><boxGeometry /><meshPhysicalMaterial color={glass} roughness={.12} metalness={.18} transmission={.32} thickness={.12} /></mesh><Box position={[0, 0, 0.1]} scale={[0.035, 0.82, 0.025]} color="#dae4db" metalness={.5} /><Box position={[0, 0, 0.1]} scale={[0.92, 0.035, 0.025]} color="#dae4db" metalness={.5} /></group>
}

function Door({ position }) {
  return <group position={position}><Box position={[0, 0.62, 0]} scale={[0.77, 1.24, 0.1]} color="#866348" /><Box position={[0, 0.62, 0.058]} scale={[0.59, 1.03, 0.025]} color="#a47b58" /><mesh position={[0.2, 0.61, 0.08]}><sphereGeometry args={[0.035, 10, 10]} /><meshStandardMaterial color="#dfc27d" metalness={0.5} /></mesh></group>
}

function Furniture({ floorIndex, surfaces }) {
  const lift = floorIndex * 1.7
  return <group position={[0, lift, 0]}>
    <Box position={[-2.55, 0.48, -1.45]} scale={[1.25, 0.12, 0.82]} color={wood} map={surfaces.wood} bumpMap={surfaces.wood} />
    {[[-3, 0.23, -1.75], [-2.1, 0.23, -1.75], [-3, 0.23, -1.15], [-2.1, 0.23, -1.15]].map((p, i) => <Box key={i} position={p} scale={[0.09, 0.46, 0.09]} color="#594b3f" />)}
    <Box position={[2.28, 0.4, -1.5]} scale={[0.76, 0.8, 0.78]} color="#8c9991" /><Box position={[2.28, 0.83, -1.5]} scale={[0.84, 0.08, 0.87]} color="#a7b3aa" />
    <Box position={[-2.55, 0.28, 1.38]} scale={[1.3, 0.55, 0.82]} color="#718078" /><Box position={[-2.55, 0.58, 1.38]} scale={[1.38, 0.1, 0.9]} color="#96a69a" />
    <Box position={[2.55, 0.34, 1.37]} scale={[1.12, 0.68, 0.74]} color={floorIndex === 1 ? '#8c7765' : '#73877c'} /><Box position={[2.55, 0.72, 1.37]} scale={[1.18, 0.12, 0.8]} color="#b4b39e" />
    <Box position={[0.2, 0.58, 1.25]} scale={[0.8, 0.1, 0.55]} color="#a1805c" map={surfaces.wood} bumpMap={surfaces.wood} />{[-0.12, 0.52].map((x, i) => <group key={i}><Box position={[x, 0.3, 1.25]} scale={[0.08, 0.5, 0.08]} color="#665544" /></group>)}
    <Box position={[-2.55, .68, -1.55]} scale={[.48, .34, .035]} color="#263a40" metalness={.25} roughness={.28} />
    <Box position={[-2.55, .68, -1.52]} scale={[.4, .25, .018]} color="#6d9ca2" roughness={.24} />
  </group>
}

function Floor({ index, surfaces }) {
  const y = index * 1.7
  return <group position={[0, y, 0]}>
    <Box position={[0, 0, 0]} scale={[8, 0.16, 6]} color={floor} map={surfaces.floor} bumpMap={surfaces.floor} roughness={.74} />
    {/* A cutaway shell leaves the room plan visible from the isometric camera. */}
    <Box position={[0, 0.82, -3]} scale={[8, 1.64, 0.14]} color={wallDark} map={surfaces.concrete} bumpMap={surfaces.concrete} />
    <Box position={[-4, 0.82, 0]} scale={[0.14, 1.64, 6]} color={wallDark} map={surfaces.concrete} bumpMap={surfaces.concrete} />
    <Box position={[4, 0.82, 0]} scale={[0.14, 1.64, 6]} color={wallDark} map={surfaces.concrete} bumpMap={surfaces.concrete} />
    <Box position={[-1.38, 0.82, -1.48]} scale={[0.12, 1.64, 3.04]} color={wall} />
    <Box position={[1.48, 0.82, 1.02]} scale={[5.04, 1.64, 0.12]} color={wall} />
    <Door position={[-1.26, 0, -0.2]} /><Door position={[1.25, 0, 1.08]} />
    <Window position={[-2.65, 1.08, -2.91]} /><Window position={[2.5, 1.08, -2.91]} />
    <Furniture floorIndex={index} surfaces={surfaces} />
    <group position={[-3.72, 1.42, 2.67]}><Box position={[0, 0, 0]} scale={[0.42, 0.22, 0.06]} color="#267b58" /><Text position={[0, 0, 0.04]} fontSize={0.1} color="white" anchorX="center" anchorY="middle">EXIT →</Text></group>
    <group position={[3.63, 0.22, 2.54]}><Box position={[0, 0.34, 0]} scale={[0.27, 0.65, 0.23]} color="#b84f3c" /><Box position={[0, 0.67, 0]} scale={[0.34, 0.08, 0.28]} color="#d36b51" /></group>
    <group position={[0.1, 0.12, -2.7]}>{[0, 1, 2, 3].map(i => <Box key={i} position={[0.1, 0.08 + i * 0.16, i * 0.22]} scale={[1.05, 0.08, 0.42]} color={i % 2 ? '#a8b7ae' : '#8f9e95'} />)}</group>
  </group>
}

function Building({ surfaces }) {
  return <group position={[0, 0, 0]}>
    {[0, 1, 2, 3, 4].map(i => <Floor key={i} index={i} surfaces={surfaces} />)}
    <Box position={[0, 8.53, 0]} scale={[8.15, 0.12, 6.15]} color="#72837a" />
    <Box position={[0, 8.63, 0]} scale={[5.9, 0.08, 3.9]} color="#87968d" />
  </group>
}

function SceneContent({ preview, timeOfDay }) {
  const surfaces = useMemo(() => ({ concrete: makeSurfaceTexture('concrete'), floor: makeSurfaceTexture('floor'), wood: makeSurfaceTexture('wood') }), [])
  return <>
    <color attach="background" args={[preview ? '#111d19' : '#17231f']} />
    <hemisphereLight args={['#e5f1f1', '#586258', 1.15]} /><ambientLight intensity={0.35} /><directionalLight position={[7, 14, 7]} intensity={2.7} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-far={38} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={14} shadow-camera-bottom={-14} />
    <pointLight position={[-3, 5, 2]} intensity={8} distance={18} color="#ffd098" />
    <Environment layout="preview" timeOfDay={timeOfDay} showAssembly />
    <Float speed={preview ? 0.55 : 0} rotationIntensity={0.015} floatIntensity={preview ? 0.06 : 0}>
      <Building surfaces={surfaces} />
    </Float>
    <ContactShadows position={[0, -0.12, 0]} opacity={0.38} scale={18} blur={2.5} far={8} />
    <DreiEnvironment preset="city" />
    {preview && <OrbitControls makeDefault target={[0.2, 4.1, 0]} minDistance={14} maxDistance={20} minPolarAngle={Math.PI * 0.27} maxPolarAngle={Math.PI * 0.48} enablePan={false} autoRotate autoRotateSpeed={0.45} />}
    {!preview && <OrbitControls makeDefault target={[0.4, 4.1, 0]} minDistance={12} maxDistance={23} minPolarAngle={0.15} maxPolarAngle={Math.PI / 2.05} enablePan />}
  </>
}

export default function BuildingScene({ preview = false, timeOfDay = 'day' }) {
  return <Canvas fallback={<div className="webgl-fallback">This browser could not start the 3D preview. Try a browser with WebGL enabled.</div>} shadows dpr={[1, 1.5]} camera={{ position: preview ? [14, 12.6, 16.5] : [14, 13, 18], fov: 35 }} gl={{ antialias: true, powerPreference: 'high-performance' }}>
    <Suspense fallback={null}><SceneContent preview={preview} timeOfDay={timeOfDay} /></Suspense>
  </Canvas>
}
