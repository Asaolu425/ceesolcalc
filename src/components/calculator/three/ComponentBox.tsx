import type { PlacedComponent } from "../VisualDesigner";

const PIXELS_PER_METER = 100;

const TYPE_CONFIGS: Record<string, { color: string; height: number; metalness: number; roughness: number; accentColor: string }> = {
  inverter: { color: "#e8e0d0", height: 0.35, metalness: 0.3, roughness: 0.5, accentColor: "#2563eb" },
  battery: { color: "#1a1a2e", height: 0.45, metalness: 0.4, roughness: 0.4, accentColor: "#22c55e" },
  "circuit-breaker": { color: "#2a2a2a", height: 0.1, metalness: 0.5, roughness: 0.4, accentColor: "#ef4444" },
  "distribution-board": { color: "#d4d4d4", height: 0.18, metalness: 0.6, roughness: 0.3, accentColor: "#f59e0b" },
  "surge-protector": { color: "#333", height: 0.1, metalness: 0.5, roughness: 0.4, accentColor: "#eab308" },
  "energy-meter": { color: "#e0e0e0", height: 0.12, metalness: 0.3, roughness: 0.5, accentColor: "#06b6d4" },
  "junction-box": { color: "#888", height: 0.1, metalness: 0.6, roughness: 0.3, accentColor: "#a855f7" },
  "mounting-rail": { color: "#c0c0c0", height: 0.04, metalness: 0.85, roughness: 0.15, accentColor: "#94a3b8" },
  conduit: { color: "#777", height: 0.03, metalness: 0.7, roughness: 0.25, accentColor: "#64748b" },
};

const DEFAULT_CFG = { color: "#555", height: 0.15, metalness: 0.3, roughness: 0.6, accentColor: "#888" };

interface Props {
  comp: PlacedComponent;
  roofW: number;
  roofH: number;
}

const ComponentBox = ({ comp, roofW, roofH }: Props) => {
  const w = comp.width / PIXELS_PER_METER;
  const h = comp.height / PIXELS_PER_METER;
  const cfg = TYPE_CONFIGS[comp.type] || DEFAULT_CFG;
  const x = (comp.x / PIXELS_PER_METER) - roofW / 2 + w / 2;
  const z = (comp.y / PIXELS_PER_METER) - roofH / 2 + h / 2;

  const isInverter = comp.type === "inverter";
  const isBattery = comp.type === "battery";

  return (
    <group position={[x, cfg.height / 2 + 0.02, z]} rotation={[0, (comp.rotation * Math.PI) / 180, 0]}>
      {/* Main body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, cfg.height, h]} />
        <meshStandardMaterial
          color={cfg.color}
          metalness={cfg.metalness}
          roughness={cfg.roughness}
        />
      </mesh>

      {/* Front face panel / display */}
      <mesh position={[0, 0, h / 2 + 0.001]}>
        <planeGeometry args={[w * 0.7, cfg.height * 0.5]} />
        <meshStandardMaterial
          color={isInverter ? "#111827" : isBattery ? "#0f172a" : "#222"}
          metalness={0.1}
          roughness={0.3}
        />
      </mesh>

      {/* Status LED indicator */}
      <mesh position={[w * 0.25, cfg.height * 0.3, h / 2 + 0.002]}>
        <circleGeometry args={[0.008, 16]} />
        <meshStandardMaterial
          color={cfg.accentColor}
          emissive={cfg.accentColor}
          emissiveIntensity={1.5}
        />
      </mesh>

      {/* Brand label strip */}
      <mesh position={[0, -cfg.height * 0.35, h / 2 + 0.001]}>
        <planeGeometry args={[w * 0.5, 0.015]} />
        <meshStandardMaterial color={cfg.accentColor} metalness={0.4} roughness={0.5} />
      </mesh>

      {/* Ventilation slits for inverter */}
      {isInverter &&
        Array.from({ length: 5 }).map((_, i) => (
          <mesh key={`vent-${i}`} position={[0, cfg.height * 0.1 - i * 0.03, -h / 2 - 0.001]}>
            <planeGeometry args={[w * 0.6, 0.005]} />
            <meshStandardMaterial color="#1a1a1a" />
          </mesh>
        ))}

      {/* Battery terminals */}
      {isBattery &&
        [[-w * 0.2, cfg.height / 2 + 0.01, 0], [w * 0.2, cfg.height / 2 + 0.01, 0]].map(([tx, ty, tz], i) => (
          <mesh key={`term-${i}`} position={[tx!, ty!, tz!]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.02, 8]} />
            <meshStandardMaterial
              color={i === 0 ? "#dc2626" : "#1a1a1a"}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        ))}

      {/* Mounting bracket shadow */}
      <mesh position={[0, -cfg.height / 2 - 0.005, 0]}>
        <boxGeometry args={[w + 0.01, 0.01, h + 0.01]} />
        <meshStandardMaterial color="#333" metalness={0.5} roughness={0.5} transparent opacity={0.5} />
      </mesh>
    </group>
  );
};

export default ComponentBox;
