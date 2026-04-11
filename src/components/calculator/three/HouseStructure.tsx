import * as THREE from "three";

interface Props {
  widthM: number;
  depthM: number;
  wallHeight: number;
  roofPitch: number;
  mountType: "gable" | "flat" | "ground";
}

const HouseStructure = ({ widthM, depthM, wallHeight, roofPitch, mountType }: Props) => {
  if (mountType === "ground") {
    // Ground mount — panels area + small equipment house beside it
    const houseW = 3;
    const houseD = 2.5;
    const houseH = 2.4;
    const houseX = widthM / 2 + houseW / 2 + 1.5; // offset to the right of panel area
    const roofPeakY = houseH + (houseW / 2) * Math.tan((20 * Math.PI) / 180);
    const roofHalfW = houseW / 2;
    const roofSlantLength = roofHalfW / Math.cos((20 * Math.PI) / 180);
    const roofAngle = (20 * Math.PI) / 180;

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-houseW / 2, houseH);
    gableShape.lineTo(0, roofPeakY);
    gableShape.lineTo(houseW / 2, houseH);
    gableShape.lineTo(-houseW / 2, houseH);

    return (
      <group>
        {/* Ground pad / concrete slab for panels */}
        <mesh receiveShadow position={[0, 0.02, 0]}>
          <boxGeometry args={[widthM + 2, 0.04, depthM + 2]} />
          <meshStandardMaterial color="#8a8a7a" roughness={0.95} />
        </mesh>
        {/* Corner posts for panel area */}
        {[
          [-widthM / 2 - 0.8, 0, -depthM / 2 - 0.8],
          [widthM / 2 + 0.8, 0, -depthM / 2 - 0.8],
          [-widthM / 2 - 0.8, 0, depthM / 2 + 0.8],
          [widthM / 2 + 0.8, 0, depthM / 2 + 0.8],
        ].map(([x, , z], i) => (
          <mesh key={`post-${i}`} position={[x, 0.5, z]} castShadow>
            <boxGeometry args={[0.06, 1, 0.06]} />
            <meshStandardMaterial color="#666" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}

        {/* Equipment House - positioned to the right */}
        <group position={[houseX, 0, 0]}>
          {/* Foundation */}
          <mesh receiveShadow position={[0, 0.025, 0]}>
            <boxGeometry args={[houseW + 0.3, 0.05, houseD + 0.3]} />
            <meshStandardMaterial color="#6b6b6b" roughness={0.9} />
          </mesh>
          {/* Floor */}
          <mesh receiveShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[houseW - 0.1, 0.02, houseD - 0.1]} />
            <meshStandardMaterial color="#c4a882" roughness={0.8} metalness={0.05} />
          </mesh>
          {/* Back wall */}
          <mesh castShadow receiveShadow position={[0, houseH / 2 + 0.05, -houseD / 2]}>
            <boxGeometry args={[houseW, houseH, 0.08]} />
            <meshStandardMaterial color="#f5f0e8" roughness={0.85} />
          </mesh>
          {/* Left wall */}
          <mesh castShadow position={[-houseW / 2, houseH / 2 + 0.05, 0]}>
            <boxGeometry args={[0.08, houseH, houseD]} />
            <meshStandardMaterial color="#f0ebe3" transparent opacity={0.35} roughness={0.85} />
          </mesh>
          {/* Right wall */}
          <mesh castShadow position={[houseW / 2, houseH / 2 + 0.05, 0]}>
            <boxGeometry args={[0.08, houseH, houseD]} />
            <meshStandardMaterial color="#f0ebe3" transparent opacity={0.35} roughness={0.85} />
          </mesh>
          {/* Front wall - partial (with opening) */}
          <mesh castShadow position={[-houseW / 2 + 0.4, houseH / 2 + 0.05, houseD / 2]}>
            <boxGeometry args={[0.8, houseH, 0.08]} />
            <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[houseW / 2 - 0.4, houseH / 2 + 0.05, houseD / 2]}>
            <boxGeometry args={[0.8, houseH, 0.08]} />
            <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
          </mesh>

          {/* Gable end */}
          <mesh position={[0, 0, -houseD / 2 + 0.001]}>
            <shapeGeometry args={[gableShape]} />
            <meshStandardMaterial color="#f5f0e8" roughness={0.85} side={THREE.DoubleSide} />
          </mesh>

          {/* Roof slopes */}
          <group position={[0, houseH, 0]}>
            <mesh castShadow receiveShadow
              position={[-roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
              rotation={[0, 0, roofAngle]}
            >
              <boxGeometry args={[roofSlantLength + 0.15, 0.04, houseD + 0.4]} />
              <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
            </mesh>
            <mesh castShadow receiveShadow
              position={[roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
              rotation={[0, 0, -roofAngle]}
            >
              <boxGeometry args={[roofSlantLength + 0.15, 0.04, houseD + 0.4]} />
              <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
            </mesh>
          </group>
          {/* Ridge cap */}
          <mesh position={[0, roofPeakY + 0.02, 0]}>
            <boxGeometry args={[0.08, 0.04, houseD + 0.5]} />
            <meshStandardMaterial color="#6b3410" roughness={0.6} metalness={0.15} />
          </mesh>

          {/* Door frame */}
          <mesh castShadow position={[0, houseH * 0.4, houseD / 2 + 0.01]}>
            <boxGeometry args={[0.9, houseH * 0.8, 0.02]} />
            <meshStandardMaterial color="#5c3a1e" roughness={0.7} />
          </mesh>

          {/* Conduit from panel area to house */}
          <mesh position={[-houseW / 2 - 0.75, 0.3, 0]} rotation={[0, 0, 0]}>
            <boxGeometry args={[1.5, 0.04, 0.04]} />
            <meshStandardMaterial color="#888" metalness={0.7} roughness={0.3} />
          </mesh>
        </group>

        {/* Path between panels and house */}
        <mesh receiveShadow position={[widthM / 2 + 0.75, 0.015, 0]}>
          <boxGeometry args={[1.5, 0.01, 1.2]} />
          <meshStandardMaterial color="#999" roughness={0.95} />
        </mesh>
      </group>
    );
  }

  if (mountType === "flat") {
    // Flat roof — box building with flat top
    return (
      <group>
        {/* Foundation */}
        <mesh receiveShadow position={[0, 0.025, 0]}>
          <boxGeometry args={[widthM + 0.3, 0.05, depthM + 0.3]} />
          <meshStandardMaterial color="#6b6b6b" roughness={0.9} />
        </mesh>
        {/* Floor */}
        <mesh receiveShadow position={[0, 0.06, 0]}>
          <boxGeometry args={[widthM - 0.1, 0.02, depthM - 0.1]} />
          <meshStandardMaterial color="#c4a882" roughness={0.8} metalness={0.05} />
        </mesh>

        {/* Walls */}
        <mesh castShadow receiveShadow position={[0, wallHeight / 2 + 0.05, -depthM / 2]}>
          <boxGeometry args={[widthM, wallHeight, 0.08]} />
          <meshStandardMaterial color="#f5f0e8" roughness={0.85} />
        </mesh>
        <mesh castShadow position={[-widthM / 2, wallHeight / 2 + 0.05, 0]}>
          <boxGeometry args={[0.08, wallHeight, depthM]} />
          <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[widthM / 2, wallHeight / 2 + 0.05, 0]}>
          <boxGeometry args={[0.08, wallHeight, depthM]} />
          <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
        </mesh>
        {/* Front wall portions */}
        <mesh castShadow position={[-widthM / 2 + 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
          <boxGeometry args={[1.0, wallHeight, 0.08]} />
          <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[widthM / 2 - 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
          <boxGeometry args={[1.0, wallHeight, 0.08]} />
          <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
        </mesh>

        {/* Flat roof slab */}
        <mesh castShadow receiveShadow position={[0, wallHeight + 0.05, 0]}>
          <boxGeometry args={[widthM + 0.2, 0.1, depthM + 0.2]} />
          <meshStandardMaterial color="#7a7a7a" roughness={0.8} metalness={0.1} />
        </mesh>
        {/* Parapet walls */}
        {[
          [0, wallHeight + 0.25, -depthM / 2 - 0.05, widthM + 0.3, 0.3, 0.06],
          [0, wallHeight + 0.25, depthM / 2 + 0.05, widthM + 0.3, 0.3, 0.06],
          [-widthM / 2 - 0.05, wallHeight + 0.25, 0, 0.06, 0.3, depthM + 0.2],
          [widthM / 2 + 0.05, wallHeight + 0.25, 0, 0.06, 0.3, depthM + 0.2],
        ].map(([x, y, z, w, h, d], i) => (
          <mesh key={`parapet-${i}`} position={[x, y, z]} castShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color="#9a9a9a" roughness={0.85} />
          </mesh>
        ))}
      </group>
    );
  }

  // Gable roof (default)
  const roofPeakY = wallHeight + (widthM / 2) * Math.tan((roofPitch * Math.PI) / 180);
  const roofHalfW = widthM / 2;
  const roofSlantLength = roofHalfW / Math.cos((roofPitch * Math.PI) / 180);
  const roofAngle = (roofPitch * Math.PI) / 180;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-widthM / 2, wallHeight);
  gableShape.lineTo(0, roofPeakY);
  gableShape.lineTo(widthM / 2, wallHeight);
  gableShape.lineTo(-widthM / 2, wallHeight);

  return (
    <group>
      {/* Foundation */}
      <mesh receiveShadow position={[0, 0.025, 0]}>
        <boxGeometry args={[widthM + 0.3, 0.05, depthM + 0.3]} />
        <meshStandardMaterial color="#6b6b6b" roughness={0.9} />
      </mesh>
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[widthM - 0.1, 0.02, depthM - 0.1]} />
        <meshStandardMaterial color="#c4a882" roughness={0.8} metalness={0.05} />
      </mesh>

      {/* Walls */}
      <mesh castShadow receiveShadow position={[0, wallHeight / 2 + 0.05, -depthM / 2]}>
        <boxGeometry args={[widthM, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[-widthM / 2, wallHeight / 2 + 0.05, 0]}>
        <boxGeometry args={[0.08, wallHeight, depthM]} />
        <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
      </mesh>
      <mesh castShadow position={[widthM / 2, wallHeight / 2 + 0.05, 0]}>
        <boxGeometry args={[0.08, wallHeight, depthM]} />
        <meshStandardMaterial color="#f0ebe3" transparent opacity={0.3} roughness={0.85} />
      </mesh>
      <mesh castShadow position={[-widthM / 2 + 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
        <boxGeometry args={[1.0, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
      </mesh>
      <mesh castShadow position={[widthM / 2 - 0.5, wallHeight / 2 + 0.05, depthM / 2]}>
        <boxGeometry args={[1.0, wallHeight, 0.08]} />
        <meshStandardMaterial color="#f5f0e8" transparent opacity={0.35} roughness={0.85} />
      </mesh>

      {/* Gable end */}
      <mesh position={[0, 0, -depthM / 2 + 0.001]}>
        <shapeGeometry args={[gableShape]} />
        <meshStandardMaterial color="#f5f0e8" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Roof slopes */}
      <group position={[0, wallHeight, 0]}>
        <mesh castShadow receiveShadow
          position={[-roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
          rotation={[0, 0, roofAngle]}
        >
          <boxGeometry args={[roofSlantLength + 0.15, 0.04, depthM + 0.4]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
        </mesh>
        <mesh castShadow receiveShadow
          position={[roofHalfW / 2 * Math.cos(roofAngle), (roofHalfW / 2) * Math.sin(roofAngle), 0]}
          rotation={[0, 0, -roofAngle]}
        >
          <boxGeometry args={[roofSlantLength + 0.15, 0.04, depthM + 0.4]} />
          <meshStandardMaterial color="#8b4513" roughness={0.7} metalness={0.1} />
        </mesh>
      </group>

      {/* Ridge cap */}
      <mesh position={[0, roofPeakY + 0.02, 0]}>
        <boxGeometry args={[0.08, 0.04, depthM + 0.5]} />
        <meshStandardMaterial color="#6b3410" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* Tile lines */}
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
