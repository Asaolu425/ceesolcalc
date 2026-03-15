import type { PlacedComponent } from "../VisualDesigner";

const PIXELS_PER_METER = 100;

interface Props {
  comp: PlacedComponent;
  roofW: number;
  roofH: number;
}

const SolarPanelMesh = ({ comp, roofW, roofH }: Props) => {
  const w = comp.width / PIXELS_PER_METER;
  const h = comp.height / PIXELS_PER_METER;
  const x = (comp.x / PIXELS_PER_METER) - roofW / 2 + w / 2;
  const z = (comp.y / PIXELS_PER_METER) - roofH / 2 + h / 2;
  const cellsX = Math.max(4, Math.round(w / 0.08));
  const cellsZ = Math.max(6, Math.round(h / 0.08));

  return (
    <group position={[x, 0.08, z]} rotation={[0, (comp.rotation * Math.PI) / 180, 0]}>
      {/* Aluminum frame - bottom */}
      <mesh castShadow>
        <boxGeometry args={[w, 0.035, h]} />
        <meshStandardMaterial color="#bcc3cc" metalness={0.9} roughness={0.15} />
      </mesh>

      {/* Inner frame bevel */}
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[w - 0.005, 0.005, h - 0.005]} />
        <meshStandardMaterial color="#a0a8b0" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Dark backing layer */}
      <mesh position={[0, 0.021, 0]}>
        <boxGeometry args={[w - 0.025, 0.002, h - 0.025]} />
        <meshStandardMaterial color="#0a0e14" roughness={0.95} />
      </mesh>

      {/* Glass surface with realistic solar cell appearance */}
      <mesh position={[0, 0.024, 0]}>
        <boxGeometry args={[w - 0.03, 0.004, h - 0.03]} />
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

      {/* Vertical cell gridlines (silver busbars) */}
      {Array.from({ length: cellsX + 1 }).map((_, i) => (
        <mesh key={`v-${i}`} position={[-w / 2 + 0.015 + (i * (w - 0.03)) / cellsX, 0.027, 0]}>
          <boxGeometry args={[0.001, 0.001, h - 0.04]} />
          <meshStandardMaterial color="#8899aa" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}

      {/* Horizontal cell gridlines (thinner fingers) */}
      {Array.from({ length: cellsZ + 1 }).map((_, i) => (
        <mesh key={`h-${i}`} position={[0, 0.027, -h / 2 + 0.015 + (i * (h - 0.03)) / cellsZ]}>
          <boxGeometry args={[w - 0.04, 0.001, 0.0005]} />
          <meshStandardMaterial color="#667788" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {/* Junction box on back */}
      <mesh position={[0, -0.025, h / 2 - 0.06]} castShadow>
        <boxGeometry args={[0.08, 0.03, 0.05]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
      </mesh>

      {/* Mounting clamps (4 corners) */}
      {[
        [-w / 2 + 0.04, 0, -h / 2 + 0.04],
        [w / 2 - 0.04, 0, -h / 2 + 0.04],
        [-w / 2 + 0.04, 0, h / 2 - 0.04],
        [w / 2 - 0.04, 0, h / 2 - 0.04],
      ].map(([cx, cy, cz], i) => (
        <mesh key={`clamp-${i}`} position={[cx!, cy!, cz!]} castShadow>
          <boxGeometry args={[0.03, 0.06, 0.03]} />
          <meshStandardMaterial color="#999" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
};

export default SolarPanelMesh;
