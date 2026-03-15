import { useRef } from "react";
import * as THREE from "three";

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
  roofPitch: number;
}

const HouseStructure = ({ widthM, depthM, wallHeight, roofPitch }: Props) => {
  const roofPeakY = wallHeight + (widthM / 2) * Math.tan((roofPitch * Math.PI) / 180);

  // Roof geometry (two sloped planes)
  const roofHalfW = widthM / 2;
  const roofSlantLength = roofHalfW / Math.cos((roofPitch * Math.PI) / 180);
  const roofAngle = (roofPitch * Math.PI) / 180;

  // Gable triangle shape
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-widthM / 2, wallHeight);
  gableShape.lineTo(0, roofPeakY);
  gableShape.lineTo(widthM / 2, wallHeight);
  gableShape.lineTo(-widthM / 2, wallHeight);

  return (
    <group>
      {/* ── Foundation / Floor ── */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <boxGeometry args={[widthM + 0.3, 0.05, depthM + 0.3]} />
        <meshStandardMaterial color="#6b6b6b" roughness={0.9} />
      </mesh>
      {/* Floor interior */}
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[widthM - 0.1, 0.02, depthM - 0.1]} />
        <meshStandardMaterial color="#c4a882" roughness={0.8} metalness={0.05} />
      </mesh>

      {/* ── Walls (semi-transparent so you can see inside) ── */}
      {/* Back wall (solid) */}
      <mesh castShadow receiveShadow position={[0, wallHeight / 2 + 0.05, -depthM / 2]}>
        <boxGeometry args={[widthM, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" roughness={0.85} />
      </mesh>

      {/* Left wall (semi-transparent) */}
      <mesh castShadow position={[-widthM / 2, wallHeight / 2 + 0.05, 0]}>
        <boxGeometry args={[0.08, wallHeight, depthM]} />
        <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
      </mesh>

      {/* Right wall (semi-transparent) */}
      <mesh castShadow position={[widthM / 2, wallHeight / 2 + 0.05, 0]}>
        <boxGeometry args={[0.08, wallHeight, depthM]} />
        <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
      </mesh>

      {/* Front wall - left portion */}
      <mesh castShadow position={[-widthM / 2 + 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
        <boxGeometry args={[1.0, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
      </mesh>
      {/* Front wall - right portion */}
      <mesh castShadow position={[widthM / 2 - 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
        <boxGeometry args={[1.0, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
      </mesh>

      {/* ── Gable ends ── */}
      {/* Back gable */}
      <mesh position={[0, 0, -depthM / 2 + 0.001]}>
        <shapeGeometry args={[gableShape]} />
        <meshStandardMaterial color="#f5f0e8" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* ── Roof ── */}
      {/* Left roof slope */}
      <group position={[0, wallHeight, 0]}>
        <mesh
          castShadow
          receiveShadow
          position={[-roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
          rotation={[0, 0, roofAngle]}
        >
          <boxGeometry args={[roofSlantLength + 0.15, 0.04, depthM + 0.4]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
        </mesh>
        {/* Right roof slope */}
        <mesh
          castShadow
          receiveShadow
          position={[roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
          rotation={[0, 0, -roofAngle]}
        >
          <boxGeometry args={[roofSlantLength + 0.15, 0.04, depthM + 0.4]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
        </mesh>
      </group>

      {/* Roof ridge cap */}
      <mesh position={[0, roofPeakY + 0.02, 0]}>
        <boxGeometry args={[0.08, 0.04, depthM + 0.5]} />
        <meshStandardMaterial color="#6b3410" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* ── Roof tiles / texture lines ── */}
      {Array.from({ length: 8 }).map((_, i) => (
        <group key={`tile-row-${i}`}>
          <mesh
            position={[
              -roofHalfW / 2 * Math.cos(roofAngle),
              wallHeight + (roofHalfW / 2) * Math.sin(roofAngle),
              -depthM / 2 + 0.3 + i * (depthM / 8),
            ]}
            rotation={[0, 0, roofAngle]}
          >
            <boxGeometry args={[roofSlantLength + 0.1, 0.008, 0.03]} />
            <meshStandardMaterial color="#a0522d" roughness={0.8} />
          </mesh>
          <mesh
            position={[
              roofHalfW / 2 * Math.cos(roofAngle),
              wallHeight + (roofHalfW / 2) * Math.sin(roofAngle),
              -depthM / 2 + 0.3 + i * (depthM / 8),
            ]}
            rotation={[0, 0, -roofAngle]}
          >
            <boxGeometry args={[roofSlantLength + 0.1, 0.008, 0.03]} />
            <meshStandardMaterial color="#a0522d" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export default HouseStructure;
