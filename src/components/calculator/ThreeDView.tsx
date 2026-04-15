import { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Environment } from "@react-three/drei";
import type { PlacedComponent } from "./VisualDesigner";
import HouseStructure from "./three/HouseStructure";
import InteriorComponents from "./three/InteriorComponents";
import WiringSystem from "./three/WiringSystem";
import RoofSolarPanels from "./three/RoofSolarPanels";
import SunIndicator from "./three/SunIndicator";
import ApplianceModels from "./three/ApplianceModels";
import {
  Appliance,
  SystemConfig,
  totalDailyEnergy,
  totalRunningLoad,
  solarSizeRequired,
  panelsRequired,
  batteryEnergyWh,
  batteryCapacityAh,
  recommendedInverterW,
} from "@/lib/solar-calculations";

interface Props {
  components: PlacedComponent[];
  roofWidthM: number;
  roofHeightM: number;
  roofType: string;
  roofPitchDeg: number;
  appliances: Appliance[];
  config: SystemConfig;
}

type MountType = "gable" | "flat" | "ground";

const MOUNT_OPTIONS: { id: MountType; label: string; icon: string }[] = [
  { id: "gable", label: "Gable Roof", icon: "🏠" },
  { id: "flat", label: "Flat Roof", icon: "🏢" },
  { id: "ground", label: "Ground Mount", icon: "⛺" },
];

const HOUSE_WIDTH = 6;
const HOUSE_DEPTH = 5;
const WALL_HEIGHT = 2.8;
const ROOF_PITCH = 25;
// Equipment house dimensions for ground mount
const EQUIP_HOUSE_W = 3;
const EQUIP_HOUSE_D = 2.5;
const EQUIP_HOUSE_H = 2.4;

const ThreeDView = ({ components, roofWidthM, roofHeightM, roofType, roofPitchDeg, appliances, config }: Props) => {
  // Map incoming roofType to mountType
  const initialMount: MountType = roofType === "ground" ? "ground" : roofType === "flat" ? "flat" : "gable";
  const [mountType, setMountType] = useState<MountType>(initialMount);

  const dailyWh = totalDailyEnergy(appliances);
  const loadW = totalRunningLoad(appliances);
  const batEnergyWh = batteryEnergyWh(loadW, config.backupHours);
  const solarW = solarSizeRequired(dailyWh, config.peakSunHours, batEnergyWh);
  const calcPanelCount = panelsRequired(solarW, config.panelWattage);
  const inverterW = recommendedInverterW(appliances);
  const batAh = batteryCapacityAh(batEnergyWh, config.voltage, config.batteryType);

  const batteryUnitAh = config.manualBatteryAh || 200;
  const batteryCount = Math.max(1, Math.ceil(batAh / batteryUnitAh));

  const finalPanelCount = appliances.length > 0 ? calcPanelCount : components.filter(c => c.type === "panel" && c.visible).length || 4;
  const finalBatteryCount = appliances.length > 0 ? Math.min(batteryCount, 6) : 1;
  const inverterLabel = appliances.length > 0 ? `${(inverterW / 1000).toFixed(1)}kW` : "";
  const batteryLabel = appliances.length > 0 ? `${batAh}Ah ${config.voltage}V` : "";
  const panelLabel = appliances.length > 0 ? `${finalPanelCount}× ${config.panelWattage}W` : "";

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-foreground">
            {mountType === "ground" ? "⛺" : mountType === "flat" ? "🏢" : "🏠"} 3D Installation View
          </h3>
          <p className="text-xs text-muted-foreground">
            {appliances.length > 0
              ? `${finalPanelCount} panels (${(solarW / 1000).toFixed(1)}kW) · ${finalBatteryCount} batteries (${batAh}Ah) · ${(inverterW / 1000).toFixed(1)}kW inverter`
              : "Add appliances in Load Sizing to see calculated system"}
          </p>
        </div>

        {/* Mount type selector */}
        <div className="flex gap-1.5">
          {MOUNT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setMountType(opt.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                mountType === opt.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-secondary border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              <span>{opt.icon}</span>
              <span className="hidden sm:inline">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-secondary/20 border border-border rounded-xl overflow-hidden h-[350px] sm:h-[450px] md:h-[600px]">
        <Canvas
          shadows
          camera={{ position: mountType === "ground" ? [12, 7, 12] : [8, 5, 8], fov: 38 }}
          gl={{ antialias: true, alpha: false, toneMapping: 3, preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            gl.setClearColor("#0c1a2e");
            gl.toneMappingExposure = 1.3;
          }}
        >
          <Suspense fallback={null}>
            <Environment preset="sunset" environmentIntensity={0.7} />

            <directionalLight
              position={[8, 12, -5]}
              intensity={2.2}
              castShadow
              shadow-mapSize-width={2048}
              shadow-mapSize-height={2048}
              shadow-camera-far={50}
              shadow-camera-left={-12}
              shadow-camera-right={12}
              shadow-camera-top={12}
              shadow-camera-bottom={-12}
              shadow-bias={-0.0001}
              color="#fff5e0"
            />
            <directionalLight position={[-5, 7, 7]} intensity={0.5} color="#b0c4de" />
            <ambientLight intensity={0.3} color="#e8f0ff" />
            {mountType !== "ground" && (
              <pointLight position={[0, WALL_HEIGHT * 0.8, 0]} intensity={0.6} color="#fff8e0" distance={6} />
            )}
            {mountType === "ground" && (
              <pointLight position={[HOUSE_WIDTH / 2 + 1.5 + EQUIP_HOUSE_W / 2, EQUIP_HOUSE_H * 0.8, 0]} intensity={0.6} color="#fff8e0" distance={6} />
            )}

            <HouseStructure
              widthM={HOUSE_WIDTH}
              depthM={HOUSE_DEPTH}
              wallHeight={WALL_HEIGHT}
              roofPitch={ROOF_PITCH}
              mountType={mountType}
            />

            <RoofSolarPanels
              widthM={HOUSE_WIDTH}
              depthM={HOUSE_DEPTH}
              wallHeight={WALL_HEIGHT}
              roofPitch={ROOF_PITCH}
              panelCount={finalPanelCount}
              panelLabel={panelLabel}
              mountType={mountType}
            />

            {/* Interior components - for roof mounts inside house, for ground mount inside equipment house */}
            {mountType !== "ground" ? (
              <>
                <InteriorComponents
                  widthM={HOUSE_WIDTH}
                  depthM={HOUSE_DEPTH}
                  wallHeight={WALL_HEIGHT}
                  panelCount={finalPanelCount}
                  batteryCount={finalBatteryCount}
                  inverterLabel={inverterLabel}
                  batteryLabel={batteryLabel}
                />
                <WiringSystem
                  widthM={HOUSE_WIDTH}
                  depthM={HOUSE_DEPTH}
                  wallHeight={WALL_HEIGHT}
                />
                <ApplianceModels
                  appliances={appliances}
                  widthM={HOUSE_WIDTH}
                  depthM={HOUSE_DEPTH}
                  wallHeight={WALL_HEIGHT}
                />
              </>
            ) : (
              <group position={[HOUSE_WIDTH / 2 + 1.5 + EQUIP_HOUSE_W / 2, 0, 0]}>
                <InteriorComponents
                  widthM={EQUIP_HOUSE_W}
                  depthM={EQUIP_HOUSE_D}
                  wallHeight={EQUIP_HOUSE_H}
                  panelCount={finalPanelCount}
                  batteryCount={finalBatteryCount}
                  inverterLabel={inverterLabel}
                  batteryLabel={batteryLabel}
                />
                <WiringSystem
                  widthM={EQUIP_HOUSE_W}
                  depthM={EQUIP_HOUSE_D}
                  wallHeight={EQUIP_HOUSE_H}
                />
              </group>
            )}

            <SunIndicator />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
              <planeGeometry args={[60, 60]} />
              <meshStandardMaterial color="#1a2810" roughness={1} />
            </mesh>

            <ContactShadows
              position={[0, 0.01, 0]}
              opacity={0.5}
              scale={40}
              blur={2.5}
              far={10}
              color="#000000"
            />

            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              minDistance={3}
              maxDistance={25}
              maxPolarAngle={Math.PI / 2.05}
              autoRotate
              autoRotateSpeed={0.4}
              target={mountType === "ground" ? [3, 1, 0] : [0, WALL_HEIGHT / 2, 0]}
            />

            <fog attach="fog" args={["#0c1a2e", 15, 40]} />
          </Suspense>
        </Canvas>
      </div>
      <div className="flex flex-wrap gap-2 sm:gap-3 text-[9px] sm:text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 sm:w-3 sm:h-1 rounded bg-red-500 inline-block" /> DC (Solar→Inverter)</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 sm:w-3 sm:h-1 rounded bg-orange-500 inline-block" /> DC (Inv→Battery)</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 sm:w-3 sm:h-1 rounded bg-blue-500 inline-block" /> AC (Inv→DB)</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 sm:w-3 sm:h-1 rounded bg-green-500 inline-block" /> Earth</span>
        <span className="flex items-center gap-1"><span className="w-2.5 h-0.5 sm:w-3 sm:h-1 rounded bg-cyan-400 inline-block" /> Loads</span>
        <span className="hidden sm:inline ml-auto">🖱️ Drag: Orbit · Scroll: Zoom · Right-drag: Pan</span>
      </div>
    </div>
  );
};

export default ThreeDView;
