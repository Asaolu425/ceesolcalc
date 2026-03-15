import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment } from "@react-three/drei";
import type { PlacedComponent } from "./VisualDesigner";
import SolarPanelMesh from "./three/SolarPanelMesh";
import ComponentBox from "./three/ComponentBox";
import RoofSurface from "./three/RoofSurface";
import SunIndicator from "./three/SunIndicator";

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
      <div className="bg-secondary/20 border border-border rounded-xl overflow-hidden" style={{ height: "560px" }}>
        <Canvas
          shadows
          camera={{ position: [roofWidthM * 0.9, roofWidthM * 0.7, roofWidthM * 0.9], fov: 40 }}
          gl={{ antialias: true, alpha: false, toneMapping: 3 }}
          onCreated={({ gl }) => {
            gl.setClearColor("#0c1220");
            gl.toneMappingExposure = 1.2;
          }}
        >
          <Suspense fallback={null}>
            {/* HDR environment for realistic reflections */}
            <Environment preset="sunset" environmentIntensity={0.6} />

            {/* Key light (sun) */}
            <directionalLight
              position={[6, 10, -4]}
              intensity={2}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-10}
              shadow-camera-right={10}
              shadow-camera-top={10}
              shadow-camera-bottom={-10}
              shadow-bias={-0.0001}
              color="#fff5e0"
            />
            {/* Fill light */}
            <directionalLight position={[-4, 6, 6]} intensity={0.5} color="#b0c4de" />
            {/* Ambient */}
            <ambientLight intensity={0.25} color="#e8f0ff" />
            {/* Rim light */}
            <pointLight position={[-5, 3, -5]} intensity={0.4} color="#4488ff" />

            <RoofSurface widthM={roofWidthM} heightM={roofHeightM} type={roofType} pitchDeg={roofPitchDeg} />

            {components.filter(c => c.visible).map(comp =>
              comp.type === "panel" ? (
                <SolarPanelMesh key={comp.id} comp={comp} roofW={roofWidthM} roofH={roofHeightM} />
              ) : (
                <ComponentBox key={comp.id} comp={comp} roofW={roofWidthM} roofH={roofHeightM} />
              )
            )}

            <SunIndicator />

            {/* Ground plane with gradient feel */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
              <planeGeometry args={[60, 60]} />
              <meshStandardMaterial color="#0f1a0f" roughness={1} />
            </mesh>

            <ContactShadows
              position={[0, -0.48, 0]}
              opacity={0.6}
              scale={40}
              blur={2.5}
              far={10}
              color="#000000"
            />

            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              minDistance={1.5}
              maxDistance={roofWidthM * 4}
              maxPolarAngle={Math.PI / 2.05}
              autoRotate
              autoRotateSpeed={0.3}
            />

            <fog attach="fog" args={["#0c1220", roofWidthM * 2.5, roofWidthM * 6]} />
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
