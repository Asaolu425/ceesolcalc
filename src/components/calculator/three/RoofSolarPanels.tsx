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

/** Find best grid layout for a given count on one slope */
function findBestGrid(count: number, usableSlant: number, usableDepth: number, gap: number) {
  let bestRows = 1, bestCols = 1;
  for (let r = 1; r <= count; r++) {
    const c = Math.ceil(count / r);
    const pw = (usableSlant - (r - 1) * gap) / r;
    const pd = (usableDepth - (c - 1) * gap) / c;
    if (pw >= 0.3 && pd >= 0.4 && pw / pd < 1.5 && pw / pd > 0.3) {
      bestRows = r;
      bestCols = c;
    }
  }
  return { rows: bestRows, cols: bestCols, maxFit: bestRows * bestCols };
}

const SolarPanel = ({ panelW, panelD }: { panelW: number; panelD: number }) => (
  <>
    <mesh castShadow>
      <boxGeometry args={[panelW, 0.04, panelD]} />
      <meshStandardMaterial color="#c0c8d0" metalness={0.85} roughness={0.15} />
    </mesh>
    <mesh position={[0, 0.021, 0]}>
      <boxGeometry args={[panelW - 0.04, 0.003, panelD - 0.04]} />
      <meshStandardMaterial color="#0a0e18" roughness={0.9} />
    </mesh>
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
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={`v-${i}`} position={[
        -panelW / 2 + 0.06 + (i * (panelW - 0.12)) / 5, 0.028, 0
      ]}>
        <boxGeometry args={[0.002, 0.002, panelD - 0.06]} />
        <meshStandardMaterial color="#a0aab4" metalness={0.8} roughness={0.2} />
      </mesh>
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <mesh key={`h-${i}`} position={[
        0, 0.028, -panelD / 2 + 0.06 + (i * (panelD - 0.12)) / 9
      ]}>
        <boxGeometry args={[panelW - 0.06, 0.002, 0.001]} />
        <meshStandardMaterial color="#7888a0" metalness={0.6} roughness={0.3} />
      </mesh>
    ))}
    {([
      [-panelW / 2 + 0.05, -0.025, -panelD / 2 + 0.08],
      [panelW / 2 - 0.05, -0.025, -panelD / 2 + 0.08],
      [-panelW / 2 + 0.05, -0.025, panelD / 2 - 0.08],
      [panelW / 2 - 0.05, -0.025, panelD / 2 - 0.08],
    ] as [number, number, number][]).map(([cx, cy, cz], ci) => (
      <mesh key={`clamp-${ci}`} position={[cx, cy, cz]}>
        <boxGeometry args={[0.04, 0.02, 0.04]} />
        <meshStandardMaterial color="#888" metalness={0.9} roughness={0.2} />
      </mesh>
    ))}
  </>
);

interface SlopeGroupProps {
  side: "left" | "right";
  count: number;
  roofAngle: number;
  roofHalfW: number;
  wallHeight: number;
  usableSlant: number;
  usableDepth: number;
  gap: number;
  roofSlantLength: number;
}

const SlopeGroup = ({ side, count, roofAngle, roofHalfW, wallHeight, usableSlant, usableDepth, gap, roofSlantLength }: SlopeGroupProps) => {
  if (count <= 0) return null;

  const { rows, cols } = findBestGrid(count, usableSlant, usableDepth, gap);
  const actualCount = Math.min(count, rows * cols);

  const panelW = Math.min(0.9, (usableSlant - (rows - 1) * gap) / rows);
  const panelD = Math.min(1.4, (usableDepth - (cols - 1) * gap) / cols);

  const totalSlopeUsed = rows * panelW + (rows - 1) * gap;
  const slopeStart = (roofSlantLength - totalSlopeUsed) / 2;
  const totalDepthUsed = cols * panelD + (cols - 1) * gap;
  const depthStart = -totalDepthUsed / 2;

  const panels: { row: number; col: number }[] = [];
  for (let r = 0; r < rows && panels.length < actualCount; r++) {
    for (let c = 0; c < cols && panels.length < actualCount; c++) {
      panels.push({ row: r, col: c });
    }
  }

  const sign = side === "left" ? -1 : 1;
  const rotZ = side === "left" ? roofAngle : -roofAngle;

  return (
    <group>
      {panels.map(({ row, col }, idx) => {
        const slopePos = slopeStart + row * (panelW + gap) + panelW / 2;
        const zPos = depthStart + col * (panelD + gap) + panelD / 2;

        const x = sign * (slopePos * Math.cos(roofAngle));
        const y = wallHeight + roofHalfW * Math.tan(roofAngle) - slopePos * Math.sin(roofAngle) + 0.04;

        return (
          <group key={idx} position={[x, y, zPos]} rotation={[0, 0, rotZ]}>
            <SolarPanel panelW={panelW} panelD={panelD} />
          </group>
        );
      })}

      {/* Mounting rails */}
      {[0.15, 0.85].map((fraction, ri) => {
        const slopePos = slopeStart + fraction * totalSlopeUsed;
        const rx = sign * (slopePos * Math.cos(roofAngle));
        const ry = wallHeight + roofHalfW * Math.tan(roofAngle) - slopePos * Math.sin(roofAngle) - 0.01;
        return (
          <group key={`rail-${ri}`} position={[rx, ry, 0]} rotation={[0, 0, rotZ]}>
            <mesh>
              <boxGeometry args={[0.03, 0.03, totalDepthUsed + 0.3]} />
              <meshStandardMaterial color="#999" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const RoofSolarPanels = ({ widthM, depthM, wallHeight, roofPitch, panelCount, panelLabel = "" }: Props) => {
  const roofAngle = (roofPitch * Math.PI) / 180;
  const roofHalfW = widthM / 2;
  const roofSlantLength = roofHalfW / Math.cos(roofAngle);

  const usableSlant = roofSlantLength - 0.4;
  const usableDepth = depthM - 0.6;
  const gap = 0.06;

  // Calculate max panels that fit on one slope
  const { maxFit: leftMax } = findBestGrid(panelCount, usableSlant, usableDepth, gap);

  // Split panels across slopes if needed
  const leftCount = Math.min(panelCount, leftMax);
  const rightCount = panelCount > leftMax ? panelCount - leftMax : 0;

  const commonProps = { roofAngle, roofHalfW, wallHeight, usableSlant, usableDepth, gap, roofSlantLength };

  return (
    <group>
      <SlopeGroup side="left" count={leftCount} {...commonProps} />
      <SlopeGroup side="right" count={rightCount} {...commonProps} />

      {/* Floating panel label */}
      {panelLabel && panelCount > 0 && (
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
            ☀️ {panelLabel}{rightCount > 0 ? ` (${leftCount}L + ${rightCount}R)` : ""}
          </div>
        </Html>
      )}
    </group>
  );
};

export default RoofSolarPanels;
