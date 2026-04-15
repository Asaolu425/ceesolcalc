import { useMemo } from "react";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { Appliance } from "@/lib/solar-calculations";

/* ── tiny floating label ── */
const Tag = ({ text, color = "#64FFDA" }: { text: string; color?: string }) => (
  <Html center distanceFactor={6} style={{ pointerEvents: "none" }}>
    <div
      style={{
        background: "rgba(10,25,47,0.85)",
        color,
        padding: "2px 6px",
        borderRadius: 4,
        fontSize: 8,
        fontWeight: 700,
        fontFamily: "system-ui,sans-serif",
        whiteSpace: "nowrap",
        border: `1px solid ${color}44`,
        boxShadow: `0 1px 6px ${color}33`,
      }}
    >
      {text}
    </div>
  </Html>
);

/* ══════════════════════════════════════════════
   Individual appliance meshes
   ══════════════════════════════════════════════ */

/** Flat-screen TV on a short stand */
const TVModel = () => (
  <group>
    {/* screen */}
    <mesh castShadow>
      <boxGeometry args={[0.7, 0.42, 0.03]} />
      <meshStandardMaterial color="#111" metalness={0.3} roughness={0.4} />
    </mesh>
    {/* screen face */}
    <mesh position={[0, 0, 0.016]}>
      <boxGeometry args={[0.62, 0.36, 0.002]} />
      <meshStandardMaterial color="#1a2a44" emissive="#1a3a66" emissiveIntensity={0.6} metalness={0.1} roughness={0.2} />
    </mesh>
    {/* stand */}
    <mesh position={[0, -0.26, 0]} castShadow>
      <boxGeometry args={[0.3, 0.08, 0.15]} />
      <meshStandardMaterial color="#222" metalness={0.5} roughness={0.4} />
    </mesh>
  </group>
);

/** Standing / pedestal fan */
const FanModel = () => (
  <group>
    {/* pole */}
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.02, 0.02, 0.6, 8]} />
      <meshStandardMaterial color="#ccc" metalness={0.7} roughness={0.3} />
    </mesh>
    {/* base */}
    <mesh position={[0, 0, 0]} castShadow>
      <cylinderGeometry args={[0.15, 0.18, 0.04, 16]} />
      <meshStandardMaterial color="#333" metalness={0.4} roughness={0.5} />
    </mesh>
    {/* cage / head */}
    <mesh position={[0, 0.62, 0]}>
      <sphereGeometry args={[0.16, 16, 16]} />
      <meshStandardMaterial color="#ddd" metalness={0.3} roughness={0.4} wireframe />
    </mesh>
    {/* hub */}
    <mesh position={[0, 0.62, 0.04]}>
      <circleGeometry args={[0.04, 16]} />
      <meshStandardMaterial color="#2563eb" metalness={0.5} roughness={0.3} />
    </mesh>
  </group>
);

/** Refrigerator (tall box, double door) */
const FridgeModel = () => (
  <group>
    <mesh castShadow>
      <boxGeometry args={[0.45, 0.9, 0.35]} />
      <meshStandardMaterial color="#e0e0e0" metalness={0.4} roughness={0.35} />
    </mesh>
    {/* door line */}
    <mesh position={[0, 0.15, 0.176]}>
      <boxGeometry args={[0.005, 0.85, 0.002]} />
      <meshStandardMaterial color="#999" />
    </mesh>
    {/* handle */}
    <mesh position={[0.08, 0.15, 0.18]} castShadow>
      <boxGeometry args={[0.02, 0.25, 0.02]} />
      <meshStandardMaterial color="#aaa" metalness={0.8} roughness={0.2} />
    </mesh>
    {/* brand strip */}
    <mesh position={[0, 0.35, 0.177]}>
      <boxGeometry args={[0.2, 0.02, 0.002]} />
      <meshStandardMaterial color="#64FFDA" emissive="#64FFDA" emissiveIntensity={0.5} />
    </mesh>
  </group>
);

/** Wall-mounted split AC indoor unit */
const ACModel = () => (
  <group>
    <mesh castShadow>
      <boxGeometry args={[0.6, 0.18, 0.14]} />
      <meshStandardMaterial color="#f5f5f5" metalness={0.3} roughness={0.4} />
    </mesh>
    {/* vents */}
    {Array.from({ length: 8 }).map((_, i) => (
      <mesh key={i} position={[-0.24 + i * 0.07, -0.05, 0.071]}>
        <boxGeometry args={[0.04, 0.06, 0.002]} />
        <meshStandardMaterial color="#ddd" />
      </mesh>
    ))}
    {/* LED */}
    <mesh position={[0.25, 0.06, 0.071]}>
      <circleGeometry args={[0.01, 8]} />
      <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={3} />
    </mesh>
  </group>
);

/** Ceiling light / LED bulb */
const LightModel = () => (
  <group>
    {/* fixture */}
    <mesh>
      <cylinderGeometry args={[0.08, 0.1, 0.04, 12]} />
      <meshStandardMaterial color="#eee" metalness={0.4} roughness={0.4} />
    </mesh>
    {/* bulb glow */}
    <mesh position={[0, -0.04, 0]}>
      <sphereGeometry args={[0.05, 12, 12]} />
      <meshStandardMaterial
        color="#FFD700"
        emissive="#FFD700"
        emissiveIntensity={4}
        transparent
        opacity={0.85}
      />
    </mesh>
  </group>
);

/** Washing machine */
const WasherModel = () => (
  <group>
    <mesh castShadow>
      <boxGeometry args={[0.4, 0.5, 0.35]} />
      <meshStandardMaterial color="#e8e8e8" metalness={0.35} roughness={0.4} />
    </mesh>
    {/* door circle */}
    <mesh position={[0, -0.02, 0.176]}>
      <ringGeometry args={[0.1, 0.14, 24]} />
      <meshStandardMaterial color="#888" metalness={0.6} roughness={0.3} />
    </mesh>
    {/* glass */}
    <mesh position={[0, -0.02, 0.177]}>
      <circleGeometry args={[0.1, 24]} />
      <meshStandardMaterial color="#1a2a44" transparent opacity={0.5} metalness={0.2} />
    </mesh>
    {/* control panel */}
    <mesh position={[0, 0.2, 0.176]}>
      <boxGeometry args={[0.3, 0.06, 0.005]} />
      <meshStandardMaterial color="#ccc" metalness={0.4} roughness={0.5} />
    </mesh>
  </group>
);

/** Laptop / computer */
const LaptopModel = () => (
  <group>
    {/* base */}
    <mesh castShadow>
      <boxGeometry args={[0.3, 0.015, 0.2]} />
      <meshStandardMaterial color="#555" metalness={0.6} roughness={0.3} />
    </mesh>
    {/* screen (angled) */}
    <mesh position={[0, 0.1, -0.09]} rotation={[-0.3, 0, 0]} castShadow>
      <boxGeometry args={[0.28, 0.19, 0.008]} />
      <meshStandardMaterial color="#333" metalness={0.4} roughness={0.3} />
    </mesh>
    {/* screen face */}
    <mesh position={[0, 0.1, -0.085]} rotation={[-0.3, 0, 0]}>
      <boxGeometry args={[0.24, 0.15, 0.002]} />
      <meshStandardMaterial color="#0a1628" emissive="#1a3a66" emissiveIntensity={0.4} />
    </mesh>
  </group>
);

/** Water pump */
const PumpModel = () => (
  <group>
    {/* motor body */}
    <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.1, 0.1, 0.3, 12]} />
      <meshStandardMaterial color="#2563eb" metalness={0.5} roughness={0.35} />
    </mesh>
    {/* pump head */}
    <mesh position={[0.2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.08, 0.08, 0.12, 12]} />
      <meshStandardMaterial color="#888" metalness={0.7} roughness={0.3} />
    </mesh>
    {/* inlet pipe */}
    <mesh position={[0.2, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 0.1, 8]} />
      <meshStandardMaterial color="#666" metalness={0.6} roughness={0.3} />
    </mesh>
  </group>
);

/** Generic box appliance fallback */
const GenericApplianceModel = () => (
  <mesh castShadow>
    <boxGeometry args={[0.25, 0.2, 0.2]} />
    <meshStandardMaterial color="#8899aa" metalness={0.3} roughness={0.5} />
  </mesh>
);

/* ══════════════════════════════════════════════
   Category classifier
   ══════════════════════════════════════════════ */

type ApplianceCategory = "tv" | "fan" | "fridge" | "ac" | "light" | "washer" | "computer" | "pump" | "generic";

const CATEGORY_KEYWORDS: [ApplianceCategory, RegExp][] = [
  ["tv", /\b(tv|television|led tv|oled|plasma|screen|monitor|projector)\b/i],
  ["fan", /\b(fan|ceiling fan|standing fan|pedestal|table fan|wall fan)\b/i],
  ["fridge", /\b(fridge|refrigerator|freezer|chest freezer|deep freezer|cooler|chiller|dispenser)\b/i],
  ["ac", /\b(air.?condition|ac |split ac|window ac|inverter ac|hvac)\b/i],
  ["light", /\b(light|bulb|led bulb|lamp|lantern|tube|flood|chandelier|strip)\b/i],
  ["washer", /\b(wash|laundry|dryer|iron|pressing|vacuum|dishwash)\b/i],
  ["computer", /\b(laptop|computer|desktop|pc|monitor|printer|scanner|pos|router)\b/i],
  ["pump", /\b(pump|water pump|submersible|booster|motor)\b/i],
];

function classifyAppliance(name: string): ApplianceCategory {
  const lower = name.toLowerCase();
  for (const [category, regex] of CATEGORY_KEYWORDS) {
    if (regex.test(lower)) return category;
  }
  return "generic";
}

const MODEL_MAP: Record<ApplianceCategory, () => JSX.Element> = {
  tv: TVModel,
  fan: FanModel,
  fridge: FridgeModel,
  ac: ACModel,
  light: LightModel,
  washer: WasherModel,
  computer: LaptopModel,
  pump: PumpModel,
  generic: GenericApplianceModel,
};

/* Heights above floor for placement */
const CATEGORY_Y: Record<ApplianceCategory, number> = {
  tv: 0.8,
  fan: 0,
  fridge: 0.45,
  ac: 2.0,
  light: 2.6,
  washer: 0.25,
  computer: 0.6,
  pump: 0.15,
  generic: 0.15,
};

/* Whether the appliance sits against the wall */
const WALL_MOUNT: Set<ApplianceCategory> = new Set(["tv", "ac", "light"]);

/* ══════════════════════════════════════════════
   Layout engine – positions up to 10 unique
   appliance types inside the house
   ══════════════════════════════════════════════ */

interface PlacedAppliance {
  appliance: Appliance;
  category: ApplianceCategory;
  position: [number, number, number];
}

function layoutAppliances(
  appliances: Appliance[],
  widthM: number,
  depthM: number,
  wallHeight: number,
): PlacedAppliance[] {
  // Deduplicate by category – show max 1 model per category
  const seen = new Map<ApplianceCategory, Appliance>();
  for (const a of appliances) {
    const cat = classifyAppliance(a.name);
    if (!seen.has(cat)) seen.set(cat, a);
  }

  const unique = Array.from(seen.entries()).slice(0, 10);
  const placed: PlacedAppliance[] = [];

  // Divide the front half of the house into slots
  const frontZ = depthM / 2 - 0.6;
  const midZ = 0;
  const slots: [number, number][] = [];

  const cols = Math.min(unique.length, 5);
  const rows = Math.ceil(unique.length / cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = -widthM / 2 + 0.8 + (c / Math.max(cols - 1, 1)) * (widthM - 1.6);
      const z = frontZ - r * (frontZ - midZ) / Math.max(rows, 1);
      slots.push([x, z]);
    }
  }

  unique.forEach(([cat, appliance], i) => {
    const [x, z] = slots[i] || [0, 0];
    const y = Math.min(CATEGORY_Y[cat], wallHeight - 0.2);
    const finalZ = WALL_MOUNT.has(cat) ? -depthM / 2 + 0.3 : z;
    placed.push({ appliance, category: cat, position: [x, y, finalZ] });
  });

  return placed;
}

/* ══════════════════════════════════════════════
   Wiring from Distribution Board to appliances
   ══════════════════════════════════════════════ */

const ApplianceWire = ({
  from,
  to,
  color = "#3b82f6",
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color?: string;
}) => {
  const curve = useMemo(() => {
    const mid1 = new THREE.Vector3(from.x, from.y - 0.15, from.z + 0.15);
    const mid2 = new THREE.Vector3(to.x, to.y + 0.15, to.z - 0.1);
    return new THREE.CatmullRomCurve3([from, mid1, mid2, to], false, "catmullrom", 0.3);
  }, [from, to]);

  const geo = useMemo(() => new THREE.TubeGeometry(curve, 20, 0.008, 6, false), [curve]);

  return (
    <mesh>
      <primitive object={geo} attach="geometry" />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} metalness={0.5} roughness={0.4} />
    </mesh>
  );
};

/* ══════════════════════════════════════════════
   Main component
   ══════════════════════════════════════════════ */

interface Props {
  appliances: Appliance[];
  widthM: number;
  depthM: number;
  wallHeight: number;
}

const ApplianceModels = ({ appliances, widthM, depthM, wallHeight }: Props) => {
  const placed = useMemo(
    () => layoutAppliances(appliances, widthM, depthM, wallHeight),
    [appliances, widthM, depthM, wallHeight],
  );

  if (!placed.length) return null;

  // Distribution board position (must match InteriorComponents)
  const dbPos = new THREE.Vector3(widthM / 3, wallHeight * 0.6, -depthM / 2 + 0.15);

  return (
    <group>
      {placed.map(({ appliance, category, position }, i) => {
        const Model = MODEL_MAP[category];
        const appPos = new THREE.Vector3(...position);

        return (
          <group key={`app-${i}`}>
            <group position={position}>
              <Model />
              <group position={[0, category === "light" ? -0.15 : 0.35, 0]}>
                <Tag
                  text={`${appliance.name} · ${appliance.watts}W × ${appliance.quantity}`}
                  color="#64FFDA"
                />
              </group>
            </group>
            {/* Wire from DB to appliance */}
            <ApplianceWire from={dbPos} to={appPos} color="#3b82f6" />
          </group>
        );
      })}
    </group>
  );
};

export default ApplianceModels;