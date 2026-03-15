import { useMemo } from "react";
import * as THREE from "three";

interface Props {
  widthM: number;
  heightM: number;
  type: string;
  pitchDeg: number;
}

const RoofSurface = ({ widthM, heightM, type }: Props) => {
  const roofConfig: Record<string, { color: string; metalness: number; roughness: number }> = {
    tile: { color: "#7a3b1e", metalness: 0.05, roughness: 0.85 },
    metal: { color: "#6b7b8d", metalness: 0.85, roughness: 0.15 },
    flat: { color: "#5a5a5a", metalness: 0.1, roughness: 0.9 },
    ground: { color: "#2d4a1e", metalness: 0.0, roughness: 1.0 },
  };
  const cfg = roofConfig[type] || roofConfig.metal;

  // Create a subtle tile pattern via geometry
  const tileRows = type === "tile" ? Math.floor(heightM / 0.3) : 0;

  return (
    <group>
      {/* Main roof slab */}
      <mesh receiveShadow position={[0, -0.02, 0]}>
        <boxGeometry args={[widthM, 0.04, heightM]} />
        <meshStandardMaterial color={cfg.color} metalness={cfg.metalness} roughness={cfg.roughness} />
      </mesh>

      {/* Tile ridges for tile roof */}
      {type === "tile" &&
        Array.from({ length: tileRows }).map((_, i) => (
          <mesh key={`ridge-${i}`} position={[0, 0.005, -heightM / 2 + (i + 0.5) * 0.3]} receiveShadow>
            <boxGeometry args={[widthM - 0.02, 0.015, 0.02]} />
            <meshStandardMaterial color="#8a4a28" roughness={0.9} />
          </mesh>
        ))}

      {/* Metal seams */}
      {type === "metal" &&
        Array.from({ length: Math.floor(widthM / 0.6) }).map((_, i) => (
          <mesh key={`seam-${i}`} position={[-widthM / 2 + (i + 0.5) * 0.6, 0.005, 0]}>
            <boxGeometry args={[0.015, 0.02, heightM]} />
            <meshStandardMaterial color="#7a8a9a" metalness={0.9} roughness={0.1} />
          </mesh>
        ))}

      {/* Edge fascia */}
      {[
        { pos: [-widthM / 2 - 0.025, 0, 0] as [number, number, number], size: [0.05, 0.1, heightM + 0.1] as [number, number, number] },
        { pos: [widthM / 2 + 0.025, 0, 0] as [number, number, number], size: [0.05, 0.1, heightM + 0.1] as [number, number, number] },
        { pos: [0, 0, -heightM / 2 - 0.025] as [number, number, number], size: [widthM + 0.1, 0.1, 0.05] as [number, number, number] },
        { pos: [0, 0, heightM / 2 + 0.025] as [number, number, number], size: [widthM + 0.1, 0.1, 0.05] as [number, number, number] },
      ].map((edge, i) => (
        <mesh key={`fascia-${i}`} position={edge.pos} castShadow>
          <boxGeometry args={edge.size} />
          <meshStandardMaterial color="#4a4a4a" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

export default RoofSurface;
