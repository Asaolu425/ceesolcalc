import * as THREE from "three";

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
  roofPitch: number;
  panelCount: number;
}

const RoofSolarPanels = ({ widthM, depthM, wallHeight, roofPitch, panelCount }: Props) => {
  const roofAngle = (roofPitch * Math.PI) / 180;
  const roofHalfW = widthM / 2;

  // Place panels on the left slope (south-facing)
  const panelW = 1.0;
  const panelH = 0.5;
  const cols = Math.min(Math.floor((widthM / 2 - 0.3) / (panelW * 0.55)), 3);
  const rows = Math.min(Math.ceil(panelCount / cols), 4);
  const actualCount = Math.min(panelCount, rows * cols);

  const panels: { row: number; col: number }[] = [];
  for (let r = 0; r < rows && panels.length < actualCount; r++) {
    for (let c = 0; c < cols && panels.length < actualCount; c++) {
      panels.push({ row: r, col: c });
    }
  }

  return (
    <group>
      {panels.map(({ row, col }, idx) => {
        // Position along the left roof slope
        const slopeOffset = 0.3 + row * 0.55;
        const lateralOffset = -depthM / 2 + 0.5 + col * 1.1;

        const x = -(slopeOffset * Math.cos(roofAngle));
        const y = wallHeight + slopeOffset * Math.sin(roofAngle) + 0.06;
        const z = lateralOffset;

        return (
          <group key={idx} position={[x, y, z]} rotation={[0, 0, roofAngle]}>
            {/* Frame */}
            <mesh castShadow>
              <boxGeometry args={[panelW, 0.03, panelH]} />
              <meshStandardMaterial color="#bcc3cc" metalness={0.9} roughness={0.15} />
            </mesh>
            {/* Dark backing */}
            <mesh position={[0, 0.016, 0]}>
              <boxGeometry args={[panelW - 0.02, 0.002, panelH - 0.02]} />
              <meshStandardMaterial color="#0a0e14" roughness={0.95} />
            </mesh>
            {/* Glass surface */}
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[panelW - 0.03, 0.004, panelH - 0.03]} />
              <meshPhysicalMaterial
                color="#0d1b3e"
                metalness={0.15}
                roughness={0.02}
                clearcoat={1}
                clearcoatRoughness={0.03}
                reflectivity={1}
                ior={1.52}
                envMapIntensity={1.5}
              />
            </mesh>
            {/* Grid lines */}
            {Array.from({ length: 7 }).map((_, i) => (
              <mesh key={`v-${i}`} position={[-panelW / 2 + 0.02 + (i * (panelW - 0.04)) / 6, 0.023, 0]}>
                <boxGeometry args={[0.001, 0.001, panelH - 0.04]} />
                <meshStandardMaterial color="#8899aa" metalness={0.7} roughness={0.3} />
              </mesh>
            ))}
            {Array.from({ length: 4 }).map((_, i) => (
              <mesh key={`h-${i}`} position={[0, 0.023, -panelH / 2 + 0.02 + (i * (panelH - 0.04)) / 3]}>
                <boxGeometry args={[panelW - 0.04, 0.001, 0.0005]} />
                <meshStandardMaterial color="#667788" metalness={0.6} roughness={0.4} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

export default RoofSolarPanels;
