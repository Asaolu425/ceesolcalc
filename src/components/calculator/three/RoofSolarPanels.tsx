import * as THREE from "three";
import { Html } from "@react-three/drei";

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
  roofPitch: number;
  panelCount: number;
  panelLabel?: string;
}

const RoofSolarPanels = ({ widthM, depthM, wallHeight, roofPitch, panelCount, panelLabel = "" }: Props) => {
  const roofAngle = (roofPitch * Math.PI) / 180;
  const roofHalfW = widthM / 2;
  const roofSlantLength = roofHalfW / Math.cos(roofAngle);

  // Available roof area
  const usableSlant = roofSlantLength - 0.4;
  const usableDepth = depthM - 0.6;
  const gap = 0.06;

  // Dynamically size panels to fit the requested count on the roof
  // Try different grid layouts and pick the best fit
  let bestRows = 1, bestCols = 1;
  for (let r = 1; r <= panelCount; r++) {
    const c = Math.ceil(panelCount / r);
    const pw = (usableSlant - (r - 1) * gap) / r;
    const pd = (usableDepth - (c - 1) * gap) / c;
    if (pw >= 0.3 && pd >= 0.4 && pw / pd < 1.5 && pw / pd > 0.3) {
      bestRows = r;
      bestCols = c;
    }
  }

  const panelW = Math.min(0.9, (usableSlant - (bestRows - 1) * gap) / bestRows);
  const panelD = Math.min(1.4, (usableDepth - (bestCols - 1) * gap) / bestCols);
  const rows = bestRows;
  const cols = bestCols;
  const actualCount = Math.min(panelCount, rows * cols);

  const panels: { row: number; col: number }[] = [];
  for (let r = 0; r < rows && panels.length < actualCount; r++) {
    for (let c = 0; c < cols && panels.length < actualCount; c++) {
      panels.push({ row: r, col: c });
    }
  }

  // Center the grid on the roof slope
  const totalSlopeUsed = rows * panelW + (rows - 1) * gap;
  const slopeStart = (roofSlantLength - totalSlopeUsed) / 2;
  const totalDepthUsed = cols * panelD + (cols - 1) * gap;
  const depthStart = -totalDepthUsed / 2;

  return (
    <group>
      {panels.map(({ row, col }, idx) => {
        // Distance along the slope from the ridge
        const slopePos = slopeStart + row * (panelW + gap) + panelW / 2;

        // Position along the roof depth (z-axis)
        const zPos = depthStart + col * (panelD + gap) + panelD / 2;

        // Convert slope position to world coordinates on left roof
        const x = -(slopePos * Math.cos(roofAngle));
        const y = wallHeight + (roofHalfW / 2) * Math.sin(roofAngle) * 2 - slopePos * Math.sin(roofAngle) + 0.04;
        const z = zPos;

        // Roof peak Y
        const roofPeakY = wallHeight + roofHalfW * Math.tan(roofAngle);

        return (
          <group key={idx} position={[x, y, z]} rotation={[0, 0, roofAngle]}>
            {/* Aluminum frame */}
            <mesh castShadow>
              <boxGeometry args={[panelW, 0.04, panelD]} />
              <meshStandardMaterial color="#c0c8d0" metalness={0.85} roughness={0.15} />
            </mesh>

            {/* Dark cell backing */}
            <mesh position={[0, 0.021, 0]}>
              <boxGeometry args={[panelW - 0.04, 0.003, panelD - 0.04]} />
              <meshStandardMaterial color="#0a0e18" roughness={0.9} />
            </mesh>

            {/* Glass surface - photovoltaic cells */}
            <mesh position={[0, 0.025, 0]} receiveShadow>
              <boxGeometry args={[panelW - 0.05, 0.005, panelD - 0.05]} />
              <meshPhysicalMaterial
                color="#0c1a3d"
                metalness={0.2}
                roughness={0.05}
                clearcoat={1}
                clearcoatRoughness={0.02}
                reflectivity={1}
                ior={1.52}
                envMapIntensity={2}
              />
            </mesh>

            {/* Vertical grid lines (busbars) */}
            {Array.from({ length: 6 }).map((_, i) => (
              <mesh key={`v-${i}`} position={[
                -panelW / 2 + 0.06 + (i * (panelW - 0.12)) / 5,
                0.028,
                0
              ]}>
                <boxGeometry args={[0.002, 0.002, panelD - 0.06]} />
                <meshStandardMaterial color="#a0aab4" metalness={0.8} roughness={0.2} />
              </mesh>
            ))}

            {/* Horizontal grid lines */}
            {Array.from({ length: 10 }).map((_, i) => (
              <mesh key={`h-${i}`} position={[
                0,
                0.028,
                -panelD / 2 + 0.06 + (i * (panelD - 0.12)) / 9
              ]}>
                <boxGeometry args={[panelW - 0.06, 0.002, 0.001]} />
                <meshStandardMaterial color="#7888a0" metalness={0.6} roughness={0.3} />
              </mesh>
            ))}

            {/* Mounting clamps (4 corners) */}
            {[
              [-panelW / 2 + 0.05, -0.025, -panelD / 2 + 0.08],
              [panelW / 2 - 0.05, -0.025, -panelD / 2 + 0.08],
              [-panelW / 2 + 0.05, -0.025, panelD / 2 - 0.08],
              [panelW / 2 - 0.05, -0.025, panelD / 2 - 0.08],
            ].map(([cx, cy, cz], ci) => (
              <mesh key={`clamp-${ci}`} position={[cx!, cy!, cz!]}>
                <boxGeometry args={[0.04, 0.02, 0.04]} />
                <meshStandardMaterial color="#888" metalness={0.9} roughness={0.2} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* Mounting rails running along z-axis under panels */}
      {rows > 0 && [0.15, 0.85].map((fraction, ri) => {
        const slopePos = slopeStart + fraction * totalSlopeUsed;
        const rx = -(slopePos * Math.cos(roofAngle));
        const ry = wallHeight + roofHalfW * Math.tan(roofAngle) - slopePos * Math.sin(roofAngle) - 0.01;
        return (
          <group key={`rail-${ri}`} position={[rx, ry, 0]} rotation={[0, 0, roofAngle]}>
            <mesh>
              <boxGeometry args={[0.03, 0.03, totalDepthUsed + 0.3]} />
              <meshStandardMaterial color="#999" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        );
      })}

      {/* Floating panel label */}
      {panelLabel && panels.length > 0 && (
        <Html
          position={[-(roofHalfW * 0.5), wallHeight + roofHalfW * Math.tan(roofAngle) * 0.7 + 0.5, 0]}
          center
          distanceFactor={5}
          style={{ pointerEvents: "none" }}
        >
          <div style={{
            background: "#0ea5e9",
            color: "#fff",
            padding: "2px 8px",
            borderRadius: "4px",
            fontSize: "10px",
            fontWeight: 700,
            fontFamily: "system-ui, sans-serif",
            whiteSpace: "nowrap",
            boxShadow: "0 2px 8px #0ea5e988",
            border: "1px solid rgba(255,255,255,0.2)",
          }}>
            ☀️ {panelLabel}
          </div>
        </Html>
      )}
    </group>
  );
};

export default RoofSolarPanels;
