import { Suspense, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Text, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import type { PlacedComponent } from "./VisualDesigner";
import { SOLAR_PANELS, INVERTERS, BATTERIES } from "@/lib/solar-equipment";

const PIXELS_PER_METER = 100;

// Color map for component types
const TYPE_COLORS: Record<string, string> = {
  panel: "#1a3a6b",
  inverter: "#6b4a1a",
  battery: "#1a6b3a",
  "circuit-breaker": "#6b5a1a",
  "distribution-board": "#4a4a4a",
  "surge-protector": "#2a5a2a",
  "energy-meter": "#2a4a6a",
  "junction-box": "#5a5a5a",
  "mounting-rail": "#8a8a8a",
  conduit: "#6a6a6a",
};

const TYPE_HEIGHTS: Record<string, number> = {
  panel: 0.04,
  inverter: 0.3,
  battery: 0.4,
  "circuit-breaker": 0.08,
  "distribution-board": 0.15,
  "surge-protector": 0.08,
  "energy-meter": 0.1,
  "junction-box": 0.1,
  "mounting-rail": 0.05,
  conduit: 0.03,
};

// Solar panel with glass effect
const SolarPanelMesh = ({ comp, roofW, roofH }: { comp: PlacedComponent; roofW: number; roofH: number }) => {
  const w = comp.width / PIXELS_PER_METER;
  const h = comp.height / PIXELS_PER_METER;
  const x = (comp.x / PIXELS_PER_METER) - roofW / 2 + w / 2;
  const z = (comp.y / PIXELS_PER_METER) - roofH / 2 + h / 2;
  const cellsX = Math.max(2, Math.round(w / 0.16));
  const cellsZ = Math.max(2, Math.round(h / 0.16));

  return (
    <group position={[x, 0.06, z]} rotation={[0, (comp.rotation * Math.PI) / 180, 0]}>
      {/* Frame */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[w, 0.04, h]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Glass surface */}
      <mesh position={[0, 0.025, 0]}>
        <boxGeometry args={[w - 0.02, 0.005, h - 0.02]} />
        <meshPhysicalMaterial color="#0a1a3a" metalness={0.1} roughness={0.05} clearcoat={1} clearcoatRoughness={0.05} reflectivity={0.9} />
      </mesh>
      {/* Cell grid lines */}
      {Array.from({ length: cellsX + 1 }).map((_, i) => (
        <mesh key={`vl-${i}`} position={[-w / 2 + 0.01 + (i * (w - 0.02)) / cellsX, 0.028, 0]}>
          <boxGeometry args={[0.002, 0.001, h - 0.03]} />
          <meshStandardMaterial color="#334466" />
        </mesh>
      ))}
      {Array.from({ length: cellsZ + 1 }).map((_, i) => (
        <mesh key={`hl-${i}`} position={[0, 0.028, -h / 2 + 0.01 + (i * (h - 0.02)) / cellsZ]}>
          <boxGeometry args={[w - 0.03, 0.001, 0.002]} />
          <meshStandardMaterial color="#334466" />
        </mesh>
      ))}
    </group>
  );
};

// Generic component box
const ComponentBox = ({ comp, roofW, roofH }: { comp: PlacedComponent; roofW: number; roofH: number }) => {
  const w = comp.width / PIXELS_PER_METER;
  const h = comp.height / PIXELS_PER_METER;
  const boxH = TYPE_HEIGHTS[comp.type] || 0.15;
  const x = (comp.x / PIXELS_PER_METER) - roofW / 2 + w / 2;
  const z = (comp.y / PIXELS_PER_METER) - roofH / 2 + h / 2;
  const color = TYPE_COLORS[comp.type] || "#555";

  return (
    <group position={[x, boxH / 2 + 0.02, z]} rotation={[0, (comp.rotation * Math.PI) / 180, 0]}>
      <mesh castShadow>
        <boxGeometry args={[w, boxH, h]} />
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.6} />
      </mesh>
      {/* Top face accent */}
      <mesh position={[0, boxH / 2 + 0.001, 0]}>
        <boxGeometry args={[w - 0.01, 0.002, h - 0.01]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} emissive={color} emissiveIntensity={0.1} />
      </mesh>
    </group>
  );
};

// Roof surface
const RoofSurface = ({ widthM, heightM, type, pitchDeg }: { widthM: number; heightM: number; type: string; pitchDeg: number }) => {
  const roofColors: Record<string, string> = {
    tile: "#8B4513",
    metal: "#708090",
    flat: "#696969",
    ground: "#3a5a2a",
  };
  const color = roofColors[type] || "#708090";

  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[widthM, heightM]} />
        <meshStandardMaterial color={color} metalness={type === "metal" ? 0.7 : 0.1} roughness={type === "metal" ? 0.3 : 0.8} />
      </mesh>
      {/* Edge border */}
      {[[-widthM / 2, 0, 0], [widthM / 2, 0, 0]].map(([x, y, z], i) => (
        <mesh key={`edge-v-${i}`} position={[x!, 0.01, 0]}>
          <boxGeometry args={[0.03, 0.03, heightM]} />
          <meshStandardMaterial color="#888" metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
      {[[0, 0, -heightM / 2], [0, 0, heightM / 2]].map(([x, y, z], i) => (
        <mesh key={`edge-h-${i}`} position={[0, 0.01, z!]}>
          <boxGeometry args={[widthM, 0.03, 0.03]} />
          <meshStandardMaterial color="#888" metalness={0.5} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

// Sun indicator
const SunIndicator = () => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.y = 5 + Math.sin(clock.getElapsedTime() * 0.5) * 0.3;
    }
  });
  return (
    <mesh ref={ref} position={[4, 5, -3]}>
      <sphereGeometry args={[0.3, 16, 16]} />
      <meshStandardMaterial color="#FFD700" emissive="#FFD700" emissiveIntensity={2} />
    </mesh>
  );
};

interface Props {
  components: PlacedComponent[];
  roofWidthM: number;
  roofHeightM: number;
  roofType: string;
  roofPitchDeg: number;
}

const ThreeDView = ({ components, roofWidthM, roofHeightM, roofType, roofPitchDeg }: Props) => {
  return (
    <div className="space-y-3">
      <h3 className="font-display text-lg font-bold text-foreground">🏠 3D Installation Preview</h3>
      <div className="bg-secondary/20 border border-border rounded-xl overflow-hidden" style={{ height: "520px" }}>
        <Canvas
          shadows
          camera={{ position: [roofWidthM * 0.8, roofWidthM * 0.6, roofWidthM * 0.8], fov: 45 }}
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl }) => { gl.setClearColor("#0a0f0a"); }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.4} />
            <directionalLight position={[5, 8, -3]} intensity={1.2} castShadow shadow-mapSize={[2048, 2048]} />
            <directionalLight position={[-3, 5, 5]} intensity={0.4} />
            <pointLight position={[0, 3, 0]} intensity={0.3} color="#33ff66" />

            <RoofSurface widthM={roofWidthM} heightM={roofHeightM} type={roofType} pitchDeg={roofPitchDeg} />

            {components.filter(c => c.visible).map(comp =>
              comp.type === "panel" ? (
                <SolarPanelMesh key={comp.id} comp={comp} roofW={roofWidthM} roofH={roofHeightM} />
              ) : (
                <ComponentBox key={comp.id} comp={comp} roofW={roofWidthM} roofH={roofHeightM} />
              )
            )}

            <SunIndicator />

            {/* Ground plane */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
              <planeGeometry args={[50, 50]} />
              <meshStandardMaterial color="#1a2a1a" />
            </mesh>

            <ContactShadows position={[0, -0.49, 0]} opacity={0.4} scale={30} blur={2} />

            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              minDistance={2}
              maxDistance={roofWidthM * 3}
              maxPolarAngle={Math.PI / 2.1}
            />

            <fog attach="fog" args={["#0a0f0a", roofWidthM * 2, roofWidthM * 5]} />
          </Suspense>
        </Canvas>
      </div>
      <div className="flex flex-wrap gap-3 text-[10px] text-muted-foreground">
        <span>🖱️ Left drag — Orbit</span>
        <span>🖱️ Right drag — Pan</span>
        <span>🖱️ Scroll — Zoom</span>
        <span>📱 Touch — Orbit & Pinch zoom</span>
      </div>
    </div>
  );
};

export default ThreeDView;
