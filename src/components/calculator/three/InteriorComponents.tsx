import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

const FloatingLabel = ({ text, color, yOffset = 0.45 }: { text: string; color: string; yOffset?: number }) => (
  <Html position={[0, yOffset, 0.15]} center distanceFactor={5} style={{ pointerEvents: "none" }}>
    <div style={{
      background: color,
      color: "#fff",
      padding: "2px 8px",
      borderRadius: "4px",
      fontSize: "10px",
      fontWeight: 700,
      fontFamily: "system-ui, sans-serif",
      whiteSpace: "nowrap",
      boxShadow: `0 2px 8px ${color}88`,
      border: "1px solid rgba(255,255,255,0.2)",
    }}>
      {text}
    </div>
  </Html>
);

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
  panelCount: number;
}

/** Detailed inverter on back wall */
const InverterUnit = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Main body */}
    <mesh castShadow>
      <boxGeometry args={[0.45, 0.6, 0.15]} />
      <meshStandardMaterial color="#e8e0d0" metalness={0.3} roughness={0.5} />
    </mesh>
    {/* Display screen */}
    <mesh position={[0, 0.08, 0.076]}>
      <boxGeometry args={[0.25, 0.12, 0.005]} />
      <meshStandardMaterial color="#0a1628" metalness={0.1} roughness={0.2} emissive="#0a2040" emissiveIntensity={0.3} />
    </mesh>
    {/* LED indicators */}
    {[[-0.1, 0.22], [0, 0.22], [0.1, 0.22]].map(([x, y], i) => (
      <mesh key={i} position={[x!, y!, 0.076]}>
        <circleGeometry args={[0.012, 16]} />
        <meshStandardMaterial
          color={i === 0 ? "#22c55e" : i === 1 ? "#eab308" : "#3b82f6"}
          emissive={i === 0 ? "#22c55e" : i === 1 ? "#eab308" : "#3b82f6"}
          emissiveIntensity={2}
        />
      </mesh>
    ))}
    {/* Ventilation slits */}
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={`vent-${i}`} position={[0, -0.1 - i * 0.03, 0.076]}>
        <boxGeometry args={[0.3, 0.008, 0.002]} />
        <meshStandardMaterial color="#888" metalness={0.5} roughness={0.4} />
      </mesh>
    ))}
    {/* Brand strip */}
    <mesh position={[0, -0.26, 0.076]}>
      <boxGeometry args={[0.3, 0.02, 0.002]} />
      <meshStandardMaterial color="#2563eb" metalness={0.4} roughness={0.5} />
    </mesh>
    {/* Label: INVERTER */}
    <mesh position={[0, 0.32, 0.01]}>
      <boxGeometry args={[0.25, 0.04, 0.01]} />
      <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

/** Battery bank on floor */
const BatteryUnit = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Main battery body */}
    <mesh castShadow>
      <boxGeometry args={[0.5, 0.55, 0.25]} />
      <meshStandardMaterial color="#1a1a2e" metalness={0.4} roughness={0.4} />
    </mesh>
    {/* Front panel */}
    <mesh position={[0, 0.05, 0.126]}>
      <boxGeometry args={[0.4, 0.35, 0.005]} />
      <meshStandardMaterial color="#111827" metalness={0.2} roughness={0.3} />
    </mesh>
    {/* Battery level indicator bars */}
    {Array.from({ length: 5 }).map((_, i) => (
      <mesh key={i} position={[0, -0.08 + i * 0.06, 0.13]}>
        <boxGeometry args={[0.25, 0.03, 0.003]} />
        <meshStandardMaterial
          color={i < 4 ? "#22c55e" : "#374151"}
          emissive={i < 4 ? "#22c55e" : "#000"}
          emissiveIntensity={i < 4 ? 1.2 : 0}
        />
      </mesh>
    ))}
    {/* Terminals on top */}
    {[[-0.12, 0.285, 0], [0.12, 0.285, 0]].map(([x, y, z], i) => (
      <mesh key={`term-${i}`} position={[x!, y!, z!]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.03, 8]} />
        <meshStandardMaterial color={i === 0 ? "#dc2626" : "#1a1a1a"} metalness={0.8} roughness={0.2} />
      </mesh>
    ))}
    {/* Label: BATTERY */}
    <mesh position={[0, 0.32, 0.01]}>
      <boxGeometry args={[0.25, 0.04, 0.01]} />
      <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

/** Circuit breaker panel on wall */
const BreakerPanel = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Enclosure */}
    <mesh castShadow>
      <boxGeometry args={[0.35, 0.45, 0.1]} />
      <meshStandardMaterial color="#d4d4d4" metalness={0.5} roughness={0.4} />
    </mesh>
    {/* Door */}
    <mesh position={[0, 0, 0.051]}>
      <boxGeometry args={[0.3, 0.4, 0.005]} />
      <meshStandardMaterial color="#e5e5e5" metalness={0.4} roughness={0.5} />
    </mesh>
    {/* Breaker switches */}
    {Array.from({ length: 4 }).map((_, i) => (
      <group key={i}>
        <mesh position={[-0.05, 0.12 - i * 0.08, 0.056]}>
          <boxGeometry args={[0.06, 0.04, 0.015]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.6} />
        </mesh>
        {/* Toggle */}
        <mesh position={[-0.05, 0.13 - i * 0.08, 0.07]}>
          <boxGeometry args={[0.02, 0.02, 0.01]} />
          <meshStandardMaterial color={i < 3 ? "#22c55e" : "#ef4444"} emissive={i < 3 ? "#22c55e" : "#ef4444"} emissiveIntensity={1} />
        </mesh>
      </group>
    ))}
    {/* Label: BREAKER */}
    <mesh position={[0, 0.26, 0.01]}>
      <boxGeometry args={[0.2, 0.04, 0.01]} />
      <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

/** Distribution board on wall */
const DistributionBoard = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Main box */}
    <mesh castShadow>
      <boxGeometry args={[0.5, 0.4, 0.1]} />
      <meshStandardMaterial color="#f0f0f0" metalness={0.5} roughness={0.35} />
    </mesh>
    {/* Bus bars inside */}
    {Array.from({ length: 3 }).map((_, i) => (
      <mesh key={i} position={[-0.15 + i * 0.15, 0, 0.051]}>
        <boxGeometry args={[0.02, 0.3, 0.008]} />
        <meshStandardMaterial color="#b87333" metalness={0.9} roughness={0.1} />
      </mesh>
    ))}
    {/* Output breakers */}
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={`out-${i}`} position={[-0.18 + i * 0.07, -0.1, 0.055]}>
        <boxGeometry args={[0.04, 0.06, 0.012]} />
        <meshStandardMaterial color="#333" roughness={0.5} />
      </mesh>
    ))}
    {/* Label: DB */}
    <mesh position={[0, 0.24, 0.01]}>
      <boxGeometry args={[0.15, 0.04, 0.01]} />
      <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.3} />
    </mesh>
  </group>
);

const InteriorComponents = ({ widthM, depthM, wallHeight, panelCount }: Props) => {
  const backWallZ = -depthM / 2 + 0.15;
  const floorY = 0.07;

  // Positions on back wall
  const breakerPos: [number, number, number] = [-widthM / 4, wallHeight * 0.55, backWallZ];
  const inverterPos: [number, number, number] = [0, wallHeight * 0.45, backWallZ];
  const batteryPos: [number, number, number] = [widthM / 4, floorY + 0.275, backWallZ + 0.2];
  const dbPos: [number, number, number] = [widthM / 3, wallHeight * 0.6, backWallZ];

  return (
    <group>
      <group position={breakerPos}>
        <BreakerPanel position={[0, 0, 0]} />
        <FloatingLabel text="⚡ BREAKER" color="#ef4444" yOffset={0.35} />
      </group>
      <group position={inverterPos}>
        <InverterUnit position={[0, 0, 0]} />
        <FloatingLabel text="🔄 INVERTER" color="#2563eb" yOffset={0.45} />
      </group>
      <group position={batteryPos}>
        <BatteryUnit position={[0, 0, 0]} />
        <FloatingLabel text="🔋 BATTERY" color="#22c55e" yOffset={0.4} />
      </group>
      <group position={dbPos}>
        <DistributionBoard position={[0, 0, 0]} />
        <FloatingLabel text="📦 DISTRIBUTION BOARD" color="#f59e0b" yOffset={0.35} />
      </group>
    </group>
  );
};

export default InteriorComponents;
export { InverterUnit, BatteryUnit, BreakerPanel, DistributionBoard };
