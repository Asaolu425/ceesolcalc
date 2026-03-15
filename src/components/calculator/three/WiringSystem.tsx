import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
}

/** Creates a tube along a path of points */
const CableRun = ({
  points,
  color,
  thickness = 0.012,
  emissive,
  emissiveIntensity = 0.4,
}: {
  points: THREE.Vector3[];
  color: string;
  thickness?: number;
  emissive?: string;
  emissiveIntensity?: number;
}) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.3), [points]);
  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 32, thickness, 8, false), [curve, thickness]);

  return (
    <mesh>
      <primitive object={tubeGeo} attach="geometry" />
      <meshStandardMaterial
        color={color}
        metalness={0.6}
        roughness={0.3}
        emissive={emissive || color}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
};

/** Animated pulse along a cable path */
const PulseIndicator = ({ points, color }: { points: THREE.Vector3[]; color: string }) => {
  const ref = useRef<THREE.Mesh>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.3), [points]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * 0.3) % 1;
    const pos = curve.getPoint(t);
    ref.current.position.copy(pos);
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.025, 12, 12]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} transparent opacity={0.9} />
    </mesh>
  );
};

const WiringSystem = ({ widthM, depthM, wallHeight }: Props) => {
  const backZ = -depthM / 2 + 0.15;
  const floorY = 0.07;

  // Component positions (must match InteriorComponents)
  const breakerX = -widthM / 4;
  const breakerY = wallHeight * 0.55;
  const inverterX = 0;
  const inverterY = wallHeight * 0.45;
  const batteryX = widthM / 4;
  const batteryY = floorY + 0.275;
  const dbX = widthM / 3;
  const dbY = wallHeight * 0.6;

  // ── Cable paths ──

  // 1. Solar panels (roof) → Junction box → Breaker (DC - Red)
  const roofToBreakerPoints = useMemo(() => [
    new THREE.Vector3(0, wallHeight + 0.1, -depthM / 4),     // from roof
    new THREE.Vector3(0, wallHeight + 0.05, backZ + 0.3),     // down wall
    new THREE.Vector3(0, wallHeight * 0.7, backZ + 0.2),      // along wall
    new THREE.Vector3(breakerX, wallHeight * 0.7, backZ + 0.2),
    new THREE.Vector3(breakerX, breakerY + 0.25, backZ + 0.1),
  ], [widthM, depthM, wallHeight, backZ, breakerX, breakerY]);

  // 2. Breaker → Inverter (DC - Red)
  const breakerToInverterPoints = useMemo(() => [
    new THREE.Vector3(breakerX, breakerY - 0.15, backZ + 0.1),
    new THREE.Vector3(breakerX + 0.1, breakerY - 0.2, backZ + 0.15),
    new THREE.Vector3(inverterX - 0.15, inverterY - 0.1, backZ + 0.15),
    new THREE.Vector3(inverterX, inverterY - 0.2, backZ + 0.1),
  ], [breakerX, breakerY, inverterX, inverterY, backZ]);

  // 3. Inverter → Battery (DC - Orange)
  const inverterToBatteryPoints = useMemo(() => [
    new THREE.Vector3(inverterX + 0.15, inverterY - 0.25, backZ + 0.1),
    new THREE.Vector3(inverterX + 0.2, inverterY - 0.3, backZ + 0.25),
    new THREE.Vector3(batteryX - 0.1, batteryY + 0.35, backZ + 0.3),
    new THREE.Vector3(batteryX, batteryY + 0.28, backZ + 0.25),
  ], [inverterX, inverterY, batteryX, batteryY, backZ]);

  // 4. Inverter → Distribution Board (AC - Blue)
  const inverterToDBPoints = useMemo(() => [
    new THREE.Vector3(inverterX + 0.2, inverterY + 0.1, backZ + 0.1),
    new THREE.Vector3(inverterX + 0.3, inverterY + 0.15, backZ + 0.12),
    new THREE.Vector3(dbX - 0.2, dbY + 0.1, backZ + 0.12),
    new THREE.Vector3(dbX, dbY, backZ + 0.1),
  ], [inverterX, inverterY, dbX, dbY, backZ]);

  // 5. Ground wire (Green - from inverter down)
  const groundPoints = useMemo(() => [
    new THREE.Vector3(inverterX - 0.2, inverterY - 0.3, backZ + 0.08),
    new THREE.Vector3(inverterX - 0.2, floorY + 0.05, backZ + 0.08),
    new THREE.Vector3(inverterX - 0.3, floorY + 0.02, backZ + 0.08),
  ], [inverterX, inverterY, floorY, backZ]);

  return (
    <group>
      {/* DC cables - Red (Solar → Breaker) */}
      <CableRun points={roofToBreakerPoints} color="#dc2626" emissive="#dc2626" thickness={0.014} />
      <PulseIndicator points={roofToBreakerPoints} color="#ff4444" />

      {/* DC cables - Red (Breaker → Inverter) */}
      <CableRun points={breakerToInverterPoints} color="#dc2626" emissive="#dc2626" />
      <PulseIndicator points={breakerToInverterPoints} color="#ff4444" />

      {/* DC cables - Orange (Inverter → Battery) */}
      <CableRun points={inverterToBatteryPoints} color="#ea580c" emissive="#ea580c" />
      <PulseIndicator points={inverterToBatteryPoints} color="#ff8833" />

      {/* AC cables - Blue (Inverter → DB) */}
      <CableRun points={inverterToDBPoints} color="#2563eb" emissive="#2563eb" />
      <PulseIndicator points={inverterToDBPoints} color="#4488ff" />

      {/* Earth/Ground - Green */}
      <CableRun points={groundPoints} color="#16a34a" emissive="#16a34a" thickness={0.01} emissiveIntensity={0.2} />

      {/* ── Cable Labels (small colored markers at junctions) ── */}
      {/* DC+ marker at roof entry */}
      <mesh position={[0, wallHeight + 0.12, -depthM / 4]}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshStandardMaterial color="#dc2626" emissive="#dc2626" emissiveIntensity={2} />
      </mesh>

      {/* AC marker near DB */}
      <mesh position={[dbX + 0.05, dbY + 0.05, backZ + 0.12]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={2} />
      </mesh>
    </group>
  );
};

export default WiringSystem;
