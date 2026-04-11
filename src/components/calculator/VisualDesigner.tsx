import { useState, useRef, useCallback, useEffect, Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ZoomIn, ZoomOut, RotateCcw, Trash2, Download, Grid3X3,
  Sun, Cpu, Battery, Cable, MousePointer2, Hand, Plus,
  Square, Maximize2, Lock, Unlock, Eye, EyeOff, Layers, Copy,
  Save, FolderOpen, Share2, FileText, Presentation, List,
  CircuitBoard, Gauge, Shield, Ruler, Move, Box, RefreshCw
} from "lucide-react";
import { lazy } from "react";
const ThreeDView = lazy(() => import("./ThreeDView"));
import { SOLAR_PANELS, INVERTERS, BATTERIES, type SolarPanel, type Inverter } from "@/lib/solar-equipment";
import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, solarSizeRequired, panelsRequired, batteryEnergyWh, batteryCapacityAh, recommendedInverterW } from "@/lib/solar-calculations";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

// ─── Image imports ──────────────────────────────────────────────
import solarPanelImg from "@/assets/designer/solar-panel.png";
import inverterImg from "@/assets/designer/inverter.png";
import inverterGrowattImg from "@/assets/designer/inverter-growatt.png";
import inverterDeyeImg from "@/assets/designer/inverter-deye.png";
import inverterVictronImg from "@/assets/designer/inverter-victron.png";
import inverterSmaImg from "@/assets/designer/inverter-sma.png";
import inverterMustImg from "@/assets/designer/inverter-must.png";
import inverterFelicityImg from "@/assets/designer/inverter-felicity.png";
import batteryImg from "@/assets/designer/battery.png";
import junctionBoxImg from "@/assets/designer/junction-box.png";
import circuitBreakerImg from "@/assets/designer/circuit-breaker.png";
import distributionBoardImg from "@/assets/designer/distribution-board.png";
import mountingRailImg from "@/assets/designer/mounting-rail.png";
import surgeProtectorImg from "@/assets/designer/surge-protector.png";
import energyMeterImg from "@/assets/designer/energy-meter.png";

const INVERTER_BRAND_IMAGES: Record<string, string> = {
  "Growatt": inverterGrowattImg, "Deye": inverterDeyeImg,
  "Victron": inverterVictronImg, "SMA": inverterSmaImg,
  "Must Solar": inverterMustImg, "Felicity": inverterFelicityImg,
};

const COMPONENT_IMAGES: Record<string, string> = {
  panel: solarPanelImg, inverter: inverterImg, battery: batteryImg,
  "junction-box": junctionBoxImg, "circuit-breaker": circuitBreakerImg,
  "distribution-board": distributionBoardImg, "mounting-rail": mountingRailImg,
  "surge-protector": surgeProtectorImg, "energy-meter": energyMeterImg,
  conduit: "",
};

// ─── Types ──────────────────────────────────────────────────────
interface Point { x: number; y: number }

export interface PlacedComponent {
  id: string;
  type: string;
  x: number; y: number;
  width: number; height: number;
  rotation: number;
  label: string;
  specs?: string;
  locked: boolean;
  visible: boolean;
  panelId?: string;
  inverterId?: string;
  batteryId?: string;
  brandImg?: string;
  unitPrice?: number;
}

type RoofType = "tile" | "metal" | "flat" | "ground";
type ToolMode = "select" | "pan" | "resize";
type DesignerView = "canvas" | "bom" | "schematic" | "presentation" | "3d";

interface RoofConfig {
  type: RoofType;
  widthM: number;
  heightM: number;
  pitchDeg: number;
}

interface ProjectMeta {
  id?: string;
  name: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  location: string;
  notes: string;
  shareToken?: string;
}

// ─── Constants ──────────────────────────────────────────────────
const GRID_SIZE = 20;
const PIXELS_PER_METER = 100;
const PANEL_GAP = 2;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;

const ROOF_PRESETS: Record<RoofType, { label: string }> = {
  tile: { label: "Tile Roof" }, metal: { label: "Metal Roof" },
  flat: { label: "Flat Roof" }, ground: { label: "Ground Mount" },
};

// ─── Palette Items ──────────────────────────────────────────────
interface PaletteItem {
  type: string; label: string; icon: typeof Sun;
  defaultWidth: number; defaultHeight: number;
  specs?: string; panelId?: string; inverterId?: string;
  batteryId?: string; brandImg?: string; unitPrice?: number;
}

function getPaletteItems(): PaletteItem[] {
  const panels: PaletteItem[] = SOLAR_PANELS.map((p) => ({
    type: "panel", label: `${p.brand} ${p.watts}W`, icon: Sun,
    defaultWidth: Math.round(parseInt(p.dimensions.split("×")[1]) / 10 * PIXELS_PER_METER / 100),
    defaultHeight: Math.round(parseInt(p.dimensions.split("×")[0]) / 10 * PIXELS_PER_METER / 100),
    specs: `${p.watts}W ${p.type} | ${p.efficiency}%`, panelId: p.id,
  }));

  const inverters: PaletteItem[] = INVERTERS.map((inv) => ({
    type: "inverter", label: `${inv.brand} ${inv.ratedKva}kVA`, icon: Cpu,
    defaultWidth: 70, defaultHeight: 80,
    specs: `${inv.type} | ${inv.ratedPowerW}W`, inverterId: inv.id,
    brandImg: INVERTER_BRAND_IMAGES[inv.brand] || inverterImg,
  }));

  const batteries: PaletteItem[] = BATTERIES.map((b) => ({
    type: "battery", label: `${b.brand} ${b.capacityAh}Ah`, icon: Battery,
    defaultWidth: 70, defaultHeight: 55,
    specs: `${b.type} | ${b.energyKwh}kWh`, batteryId: b.id,
  }));

  const electrical: PaletteItem[] = [
    { type: "circuit-breaker", label: "DC Breaker", icon: Shield, defaultWidth: 30, defaultHeight: 40, specs: "DC Circuit Breaker" },
    { type: "circuit-breaker", label: "AC Breaker", icon: Shield, defaultWidth: 30, defaultHeight: 40, specs: "AC Circuit Breaker" },
    { type: "distribution-board", label: "Distribution Board", icon: CircuitBoard, defaultWidth: 80, defaultHeight: 60, specs: "DB Board" },
    { type: "surge-protector", label: "DC SPD", icon: Shield, defaultWidth: 30, defaultHeight: 35, specs: "DC Surge Protector" },
    { type: "surge-protector", label: "AC SPD", icon: Shield, defaultWidth: 30, defaultHeight: 35, specs: "AC Surge Protector" },
    { type: "energy-meter", label: "Energy Meter", icon: Gauge, defaultWidth: 40, defaultHeight: 40, specs: "kWh Meter" },
    { type: "junction-box", label: "Junction Box", icon: Square, defaultWidth: 35, defaultHeight: 35, specs: "PV Combiner" },
    { type: "mounting-rail", label: "Mounting Rail", icon: Ruler, defaultWidth: 120, defaultHeight: 12, specs: "Aluminum Rail" },
    { type: "conduit", label: "Conduit", icon: Cable, defaultWidth: 100, defaultHeight: 8, specs: "Cable Conduit" },
  ];

  return [...panels, ...inverters, ...batteries, ...electrical];
}

// ─── Helpers ────────────────────────────────────────────────────
function snapToGrid(v: number, g: number) { return Math.round(v / g) * g; }
let idC = 0;
function uid() { return `c-${Date.now()}-${++idC}`; }

// ─── Roof Pattern ───────────────────────────────────────────────
const RoofPattern = ({ type }: { type: RoofType }) => {
  const patterns: Record<RoofType, JSX.Element> = {
    tile: <pattern id="roofPattern" width="40" height="20" patternUnits="userSpaceOnUse">
      <rect width="40" height="20" fill="hsl(20 30% 25%)" />
      <path d="M0 20Q10 10 20 20Q30 10 40 20" stroke="hsl(20 25% 30%)" fill="none" strokeWidth="1" opacity=".5" />
    </pattern>,
    metal: <pattern id="roofPattern" width="30" height="30" patternUnits="userSpaceOnUse">
      <rect width="30" height="30" fill="hsl(210 10% 35%)" />
      <line x1="15" y1="0" x2="15" y2="30" stroke="hsl(210 8% 40%)" strokeWidth="1" opacity=".4" />
    </pattern>,
    ground: <pattern id="roofPattern" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="hsl(120 15% 28%)" />
      <circle cx="5" cy="5" r="1" fill="hsl(120 20% 35%)" opacity=".3" />
    </pattern>,
    flat: <pattern id="roofPattern" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="hsl(0 0% 45%)" />
    </pattern>,
  };
  return patterns[type];
};

// ─── Component Render ───────────────────────────────────────────
const ComponentShape = ({ comp, selected, onMouseDown, onTouchStart, onResizeStart }: {
  comp: PlacedComponent; selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onTouchStart: (e: React.TouchEvent) => void;
  onResizeStart: (corner: string, e: React.MouseEvent) => void;
}) => {
  if (!comp.visible) return null;
  const imgSrc = comp.brandImg || COMPONENT_IMAGES[comp.type] || "";
  const strokeColor = selected ? "hsl(142 72% 50%)" : "hsl(210 10% 40%)";
  const corners = [
    { key: "tl", cx: 0, cy: 0, cursor: "nwse-resize" },
    { key: "tr", cx: comp.width, cy: 0, cursor: "nesw-resize" },
    { key: "bl", cx: 0, cy: comp.height, cursor: "nesw-resize" },
    { key: "br", cx: comp.width, cy: comp.height, cursor: "nwse-resize" },
  ];

  return (
    <g
      transform={`translate(${comp.x},${comp.y}) rotate(${comp.rotation},${comp.width / 2},${comp.height / 2})`}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      style={{ cursor: comp.locked ? "not-allowed" : "move", touchAction: "none" }}
    >
      <rect x={2} y={2} width={comp.width} height={comp.height} rx={3} fill="rgba(0,0,0,.3)" />
      <defs><clipPath id={`clip-${comp.id}`}><rect width={comp.width} height={comp.height} rx={3} /></clipPath></defs>
      {imgSrc ? (
        <image href={imgSrc} width={comp.width} height={comp.height} clipPath={`url(#clip-${comp.id})`} preserveAspectRatio="xMidYMid slice" />
      ) : (
        <rect width={comp.width} height={comp.height} rx={3} fill="hsl(0 0% 30%)" />
      )}
      <rect width={comp.width} height={comp.height} rx={3} fill="none" stroke={strokeColor} strokeWidth={selected ? 2.5 : 1} strokeDasharray={comp.locked ? "4 2" : "none"} />
      {comp.height > 16 && (
        <>
          <rect x={0} y={comp.height - 18} width={comp.width} height={18} fill="rgba(0,0,0,.7)" clipPath={`url(#clip-${comp.id})`} />
          <text x={comp.width / 2} y={comp.height - 5} textAnchor="middle" fill="#eee" fontSize={Math.min(10, comp.width / 6)} fontFamily="Inter" fontWeight="600" pointerEvents="none">
            {comp.label.length > 20 ? comp.label.slice(0, 20) + "…" : comp.label}
          </text>
        </>
      )}
      {/* Size label */}
      {selected && (
        <text x={comp.width / 2} y={-5} textAnchor="middle" fill="hsl(142 72% 50%)" fontSize={7} fontFamily="Inter" pointerEvents="none">
          {(comp.width / PIXELS_PER_METER * 100).toFixed(0)}×{(comp.height / PIXELS_PER_METER * 100).toFixed(0)} cm
        </text>
      )}
      {/* Resize handles */}
      {selected && !comp.locked && corners.map(c => (
        <rect
          key={c.key}
          x={c.cx - 5} y={c.cy - 5}
          width={10} height={10}
          fill="hsl(142 72% 50%)" stroke="hsl(160 10% 4%)" strokeWidth={1.5}
          rx={2}
          style={{ cursor: c.cursor }}
          onMouseDown={e => { e.stopPropagation(); onResizeStart(c.key, e); }}
        />
      ))}
    </g>
  );
};

// ─── BOM View ───────────────────────────────────────────────────
const BOMView = ({ components }: { components: PlacedComponent[] }) => {
  const grouped = components.reduce<Record<string, { count: number; comp: PlacedComponent }>>((acc, c) => {
    const key = c.label;
    if (!acc[key]) acc[key] = { count: 0, comp: c };
    acc[key].count++;
    return acc;
  }, {});

  const items = Object.values(grouped).sort((a, b) => a.comp.type.localeCompare(b.comp.type));
  const panelW = items.filter(i => i.comp.type === "panel").reduce((s, i) => {
    const p = SOLAR_PANELS.find(p => p.id === i.comp.panelId);
    return s + (p?.watts ?? 0) * i.count;
  }, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-lg font-bold text-foreground">📋 Bill of Materials</h3>
        <span className="text-sm text-primary font-semibold">{components.length} components | {(panelW / 1000).toFixed(1)} kWp</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="text-left py-2 px-3">#</th>
              <th className="text-left py-2 px-3">Component</th>
              <th className="text-left py-2 px-3">Type</th>
              <th className="text-left py-2 px-3">Specs</th>
              <th className="text-right py-2 px-3">Qty</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i} className="border-b border-border/50 hover:bg-secondary/30">
                <td className="py-2 px-3 text-muted-foreground">{i + 1}</td>
                <td className="py-2 px-3 font-medium text-foreground">{item.comp.label}</td>
                <td className="py-2 px-3 capitalize text-muted-foreground">{item.comp.type.replace("-", " ")}</td>
                <td className="py-2 px-3 text-muted-foreground text-xs">{item.comp.specs || "—"}</td>
                <td className="py-2 px-3 text-right font-semibold text-foreground">{item.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {items.length === 0 && <p className="text-center text-muted-foreground py-8">No components placed yet. Add components on the canvas first.</p>}
    </div>
  );
};

// ─── Schematic View ─────────────────────────────────────────────
const SchematicView = ({ components }: { components: PlacedComponent[] }) => {
  const panels = components.filter(c => c.type === "panel");
  const inverters = components.filter(c => c.type === "inverter");
  const batteries = components.filter(c => c.type === "battery");
  const breakers = components.filter(c => c.type === "circuit-breaker");
  const dbs = components.filter(c => c.type === "distribution-board");

  const panelW = panels.reduce((s, c) => {
    const p = SOLAR_PANELS.find(p => p.id === c.panelId);
    return s + (p?.watts ?? 0);
  }, 0);

  return (
    <div className="space-y-4">
      <h3 className="font-display text-lg font-bold text-foreground">⚡ Single-Line Diagram</h3>
      <div className="bg-secondary/20 border border-border rounded-xl p-6 overflow-x-auto">
        <svg width="800" height="350" viewBox="0 0 800 350">
          {/* PV Array */}
          <g transform="translate(40, 50)">
            <rect width="120" height="60" rx={6} fill="hsl(220 60% 25%)" stroke="hsl(210 30% 50%)" strokeWidth={1.5} />
            <text x="60" y="25" textAnchor="middle" fill="#ddd" fontSize="11" fontWeight="bold">PV Array</text>
            <text x="60" y="42" textAnchor="middle" fill="#aaa" fontSize="9">{panels.length} panels | {(panelW / 1000).toFixed(1)} kWp</text>
          </g>
          {/* DC line */}
          <line x1="160" y1="80" x2="230" y2="80" stroke="hsl(0 70% 50%)" strokeWidth={2} />
          <text x="195" y="72" textAnchor="middle" fill="hsl(0 70% 60%)" fontSize="8">DC+</text>
          <line x1="160" y1="90" x2="230" y2="90" stroke="hsl(210 70% 50%)" strokeWidth={2} />
          <text x="195" y="104" textAnchor="middle" fill="hsl(210 70% 60%)" fontSize="8">DC-</text>

          {/* DC Breaker */}
          <g transform="translate(230, 60)">
            <rect width="50" height="40" rx={4} fill="hsl(40 30% 30%)" stroke="hsl(40 40% 50%)" strokeWidth={1} />
            <text x="25" y="18" textAnchor="middle" fill="#ddd" fontSize="8" fontWeight="bold">DC MCB</text>
            <text x="25" y="30" textAnchor="middle" fill="#aaa" fontSize="7">{breakers.length > 0 ? `${breakers.length}x` : "—"}</text>
          </g>
          <line x1="280" y1="80" x2="340" y2="80" stroke="hsl(0 70% 50%)" strokeWidth={2} />

          {/* SPD */}
          <g transform="translate(230, 120)">
            <rect width="50" height="30" rx={4} fill="hsl(120 30% 25%)" stroke="hsl(120 40% 45%)" strokeWidth={1} />
            <text x="25" y="12" textAnchor="middle" fill="#ddd" fontSize="8" fontWeight="bold">DC SPD</text>
            <text x="25" y="24" textAnchor="middle" fill="#aaa" fontSize="7">Surge</text>
          </g>
          <line x1="255" y1="100" x2="255" y2="120" stroke="hsl(160 30% 50%)" strokeWidth={1} strokeDasharray="3 2" />

          {/* Inverter */}
          <g transform="translate(340, 45)">
            <rect width="100" height="70" rx={6} fill="hsl(30 40% 28%)" stroke="hsl(30 50% 50%)" strokeWidth={1.5} />
            <text x="50" y="25" textAnchor="middle" fill="#ddd" fontSize="11" fontWeight="bold">Inverter</text>
            <text x="50" y="40" textAnchor="middle" fill="#aaa" fontSize="9">
              {inverters.length > 0 ? `${inverters.length}x ${inverters[0]?.label.slice(0, 15)}` : "Not placed"}
            </text>
            <text x="50" y="55" textAnchor="middle" fill="#aaa" fontSize="8">DC → AC</text>
          </g>

          {/* Battery line */}
          <line x1="390" y1="115" x2="390" y2="180" stroke="hsl(142 50% 50%)" strokeWidth={2} />
          <text x="400" y="150" fill="hsl(142 50% 60%)" fontSize="8">Battery</text>

          {/* Battery */}
          <g transform="translate(340, 180)">
            <rect width="100" height="50" rx={6} fill="hsl(142 40% 22%)" stroke="hsl(142 50% 45%)" strokeWidth={1.5} />
            <text x="50" y="20" textAnchor="middle" fill="#ddd" fontSize="11" fontWeight="bold">Battery Bank</text>
            <text x="50" y="38" textAnchor="middle" fill="#aaa" fontSize="9">
              {batteries.length > 0 ? `${batteries.length}x ${batteries[0]?.label.slice(0, 15)}` : "Not placed"}
            </text>
          </g>

          {/* AC line to breaker */}
          <line x1="440" y1="80" x2="510" y2="80" stroke="hsl(30 70% 50%)" strokeWidth={2} />
          <text x="475" y="72" textAnchor="middle" fill="hsl(30 70% 60%)" fontSize="8">AC</text>

          {/* AC Breaker */}
          <g transform="translate(510, 60)">
            <rect width="50" height="40" rx={4} fill="hsl(40 30% 30%)" stroke="hsl(40 40% 50%)" strokeWidth={1} />
            <text x="25" y="18" textAnchor="middle" fill="#ddd" fontSize="8" fontWeight="bold">AC MCB</text>
            <text x="25" y="30" textAnchor="middle" fill="#aaa" fontSize="7">Main</text>
          </g>
          <line x1="560" y1="80" x2="620" y2="80" stroke="hsl(30 70% 50%)" strokeWidth={2} />

          {/* Distribution Board */}
          <g transform="translate(620, 40)">
            <rect width="120" height="80" rx={6} fill="hsl(0 0% 28%)" stroke="hsl(0 0% 50%)" strokeWidth={1.5} />
            <text x="60" y="22" textAnchor="middle" fill="#ddd" fontSize="11" fontWeight="bold">DB Board</text>
            <text x="60" y="38" textAnchor="middle" fill="#aaa" fontSize="9">{dbs.length > 0 ? `${dbs.length}x` : "—"}</text>
            {/* Load branches */}
            {["Lights", "Sockets", "AC Unit"].map((l, i) => (
              <g key={l}>
                <line x1="90" y1={48 + i * 10} x2="115" y2={48 + i * 10} stroke="hsl(0 0% 50%)" strokeWidth={1} />
                <text x="88" y={51 + i * 10} textAnchor="end" fill="#888" fontSize="7">{l}</text>
              </g>
            ))}
          </g>

          {/* Energy Meter */}
          <g transform="translate(680, 150)">
            <rect width="60" height="40" rx={4} fill="hsl(200 30% 30%)" stroke="hsl(200 40% 50%)" strokeWidth={1} />
            <text x="30" y="18" textAnchor="middle" fill="#ddd" fontSize="8" fontWeight="bold">Meter</text>
            <text x="30" y="30" textAnchor="middle" fill="#aaa" fontSize="7">kWh</text>
          </g>
          <line x1="680" y1="120" x2="710" y2="150" stroke="hsl(200 30% 50%)" strokeWidth={1} strokeDasharray="3 2" />

          {/* Ground symbol */}
          <g transform="translate(380, 250)">
            <line x1="10" y1="0" x2="10" y2="15" stroke="hsl(142 40% 50%)" strokeWidth={1.5} />
            <line x1="0" y1="15" x2="20" y2="15" stroke="hsl(142 40% 50%)" strokeWidth={1.5} />
            <line x1="3" y1="20" x2="17" y2="20" stroke="hsl(142 40% 50%)" strokeWidth={1} />
            <line x1="6" y1="25" x2="14" y2="25" stroke="hsl(142 40% 50%)" strokeWidth={0.5} />
            <text x="10" y="38" textAnchor="middle" fill="#888" fontSize="7">Earth</text>
          </g>
          <line x1="390" y1="230" x2="390" y2="250" stroke="hsl(142 40% 50%)" strokeWidth={1} strokeDasharray="3 2" />
        </svg>
      </div>
      <p className="text-xs text-muted-foreground">Auto-generated single-line diagram based on placed components. For detailed engineering drawings, consult a licensed electrician.</p>
    </div>
  );
};

// ─── Presentation View ──────────────────────────────────────────
const PresentationView = ({ components, roof, appliances, config, meta }: {
  components: PlacedComponent[]; roof: RoofConfig;
  appliances: Appliance[]; config: SystemConfig; meta: ProjectMeta;
}) => {
  const panelW = components.filter(c => c.type === "panel").reduce((s, c) => {
    const p = SOLAR_PANELS.find(p => p.id === c.panelId);
    return s + (p?.watts ?? 0);
  }, 0);
  const dailyKwh = totalDailyEnergy(appliances) / 1000;
  const annualKwh = dailyKwh * 365;
  const loadW = totalRunningLoad(appliances);

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h2 className="font-display text-2xl font-bold text-foreground">Solar Installation Proposal</h2>
        {meta.clientName && <p className="text-lg text-muted-foreground">Prepared for: <span className="text-foreground font-semibold">{meta.clientName}</span></p>}
        {meta.location && <p className="text-sm text-muted-foreground">📍 {meta.location}</p>}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "System Size", value: `${(panelW / 1000).toFixed(1)} kWp`, icon: "☀️" },
          { label: "Daily Usage", value: `${dailyKwh.toFixed(1)} kWh`, icon: "⚡" },
          { label: "Annual Production", value: `${annualKwh.toFixed(0)} kWh`, icon: "📊" },
          { label: "Peak Load", value: `${loadW.toLocaleString()} W`, icon: "🔌" },
        ].map((stat, i) => (
          <div key={i} className="bg-secondary/30 border border-border rounded-xl p-4 text-center">
            <span className="text-2xl">{stat.icon}</span>
            <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            <p className="text-lg font-bold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-secondary/20 border border-border rounded-xl p-4">
          <h4 className="font-semibold text-foreground mb-3">System Components</h4>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">🔆 Panels: <span className="text-foreground">{components.filter(c => c.type === "panel").length}x ({(panelW / 1000).toFixed(1)} kWp)</span></p>
            <p className="text-muted-foreground">⚙️ Inverters: <span className="text-foreground">{components.filter(c => c.type === "inverter").length}x</span></p>
            <p className="text-muted-foreground">🔋 Batteries: <span className="text-foreground">{components.filter(c => c.type === "battery").length}x</span></p>
            <p className="text-muted-foreground">🏠 Roof: <span className="text-foreground">{roof.widthM}m × {roof.heightM}m {ROOF_PRESETS[roof.type].label}</span></p>
          </div>
        </div>
        <div className="bg-secondary/20 border border-border rounded-xl p-4">
          <h4 className="font-semibold text-foreground mb-3">Energy Profile</h4>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">Peak Load: <span className="text-foreground">{loadW}W</span></p>
            <p className="text-muted-foreground">Backup: <span className="text-foreground">{config.backupHours} hours</span></p>
            <p className="text-muted-foreground">Peak Sun: <span className="text-foreground">{config.peakSunHours} hrs/day</span></p>
            <p className="text-muted-foreground">Appliances: <span className="text-foreground">{appliances.length}</span></p>
          </div>
        </div>
      </div>

      {meta.notes && (
        <div className="bg-secondary/20 border border-border rounded-xl p-4">
          <h4 className="font-semibold text-foreground mb-2">Notes</h4>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{meta.notes}</p>
        </div>
      )}
    </div>
  );
};
// ─── Auto-Wiring Renderer ───────────────────────────────────────
const WIRE_COLORS: Record<string, string> = {
  dc: "hsl(45 90% 55%)",   // yellow for DC
  ac: "hsl(200 80% 55%)",  // blue for AC
  battery: "hsl(142 72% 50%)", // green for battery
};

function getComponentCenter(c: PlacedComponent): Point {
  return { x: c.x + c.width / 2, y: c.y + c.height / 2 };
}

/** Generate wiring paths between component groups following the electrical flow */
function generateWiringPaths(components: PlacedComponent[]): { from: Point; to: Point; color: string; label: string; dashed?: boolean }[] {
  const wires: { from: Point; to: Point; color: string; label: string; dashed?: boolean }[] = [];
  
  const panels = components.filter(c => c.type === "panel" && c.visible);
  const junctionBoxes = components.filter(c => c.type === "junction-box" && c.visible);
  const surgeProtectors = components.filter(c => c.type === "surge-protector" && c.visible);
  const circuitBreakers = components.filter(c => c.type === "circuit-breaker" && c.visible);
  const inverters = components.filter(c => c.type === "inverter" && c.visible);
  const batteries = components.filter(c => c.type === "battery" && c.visible);
  const energyMeters = components.filter(c => c.type === "energy-meter" && c.visible);
  const distBoards = components.filter(c => c.type === "distribution-board" && c.visible);

  // Flow: Panels → Junction Box → DC SPD/Breaker → Inverter → Batteries
  //                                                 Inverter → AC Breaker → Meter → DB

  const jb = junctionBoxes[0];
  const inv = inverters[0];

  // Panels → Junction Box (or first inverter if no JB)
  const panelTarget = jb || inv;
  if (panelTarget) {
    const targetCenter = getComponentCenter(panelTarget);
    panels.forEach(p => {
      const pc = getComponentCenter(p);
      wires.push({ from: { x: pc.x, y: pc.y + p.height / 2 }, to: { x: targetCenter.x, y: targetCenter.y - panelTarget.height / 2 }, color: WIRE_COLORS.dc, label: "DC" });
    });
  }

  // Junction Box → DC components (SPD, breakers)
  if (jb) {
    const jbCenter = getComponentCenter(jb);
    const dcTargets = [...surgeProtectors, ...circuitBreakers.filter(cb => cb.label.includes("DC"))];
    dcTargets.forEach(t => {
      const tc = getComponentCenter(t);
      wires.push({ from: { x: jbCenter.x, y: jbCenter.y + jb.height / 2 }, to: { x: tc.x, y: tc.y - t.height / 2 }, color: WIRE_COLORS.dc, label: "" });
    });

    // If no DC components, JB → Inverter
    if (dcTargets.length === 0 && inv) {
      const ic = getComponentCenter(inv);
      wires.push({ from: { x: jbCenter.x, y: jbCenter.y + jb.height / 2 }, to: { x: ic.x, y: ic.y - inv.height / 2 }, color: WIRE_COLORS.dc, label: "DC" });
    }
  }

  // DC SPD/Breakers → Inverter
  if (inv) {
    const invCenter = getComponentCenter(inv);
    const dcComps = [...surgeProtectors, ...circuitBreakers.filter(cb => cb.label.includes("DC"))];
    dcComps.forEach(dc => {
      const dcc = getComponentCenter(dc);
      wires.push({ from: { x: dcc.x, y: dcc.y + dc.height / 2 }, to: { x: invCenter.x, y: invCenter.y - inv.height / 2 }, color: WIRE_COLORS.dc, label: "" });
    });

    // Inverter → Batteries
    batteries.forEach(b => {
      const bc = getComponentCenter(b);
      wires.push({ from: { x: invCenter.x, y: invCenter.y + inv.height / 2 }, to: { x: bc.x, y: bc.y - b.height / 2 }, color: WIRE_COLORS.battery, label: "BAT" });
    });

    // Inverter → AC Breaker (or DB/Meter)
    const acBreakers = circuitBreakers.filter(cb => cb.label.includes("AC"));
    const acTargets = acBreakers.length > 0 ? acBreakers : [...energyMeters, ...distBoards];
    acTargets.forEach(t => {
      const tc = getComponentCenter(t);
      wires.push({ from: { x: invCenter.x, y: invCenter.y + inv.height / 2 }, to: { x: tc.x, y: tc.y - t.height / 2 }, color: WIRE_COLORS.ac, label: "AC" });
    });

    // AC Breaker → Energy Meter / DB
    if (acBreakers.length > 0) {
      const acb = acBreakers[0];
      const acbCenter = getComponentCenter(acb);
      [...energyMeters, ...distBoards].forEach(t => {
        const tc = getComponentCenter(t);
        wires.push({ from: { x: acbCenter.x, y: acbCenter.y + acb.height / 2 }, to: { x: tc.x, y: tc.y - t.height / 2 }, color: WIRE_COLORS.ac, label: "" });
      });
    }

    // Energy Meter → Distribution Board
    if (energyMeters.length > 0 && distBoards.length > 0) {
      const mc = getComponentCenter(energyMeters[0]);
      const dc = getComponentCenter(distBoards[0]);
      wires.push({ from: { x: mc.x + energyMeters[0].width / 2, y: mc.y }, to: { x: dc.x - distBoards[0].width / 2, y: dc.y }, color: WIRE_COLORS.ac, label: "" });
    }
  }

  return wires;
}

const WiringLayer = ({ components }: { components: PlacedComponent[] }) => {
  const wires = generateWiringPaths(components);
  return (
    <g className="wiring-layer">
      {/* Arrow marker defs */}
      <defs>
        {Object.entries(WIRE_COLORS).map(([key, color]) => (
          <marker key={key} id={`arrow-${key}`} markerWidth="6" markerHeight="4" refX="5" refY="2" orient="auto">
            <polygon points="0 0, 6 2, 0 4" fill={color} opacity=".7" />
          </marker>
        ))}
      </defs>
      {wires.map((w, i) => {
        const colorKey = w.color === WIRE_COLORS.dc ? "dc" : w.color === WIRE_COLORS.battery ? "battery" : "ac";
        // Curved path using midpoint offset
        const midX = (w.from.x + w.to.x) / 2;
        const midY = (w.from.y + w.to.y) / 2;
        const dx = Math.abs(w.from.x - w.to.x);
        const curveOffset = dx > 20 ? 15 : 0;
        const path = `M${w.from.x},${w.from.y} Q${midX + curveOffset},${midY} ${w.to.x},${w.to.y}`;
        
        return (
          <g key={i}>
            {/* Glow effect */}
            <path d={path} fill="none" stroke={w.color} strokeWidth={4} opacity={0.1} />
            {/* Main wire */}
            <path d={path} fill="none" stroke={w.color} strokeWidth={1.5} opacity={0.6}
              strokeDasharray={w.dashed ? "4 3" : "none"}
              markerEnd={`url(#arrow-${colorKey})`} />
            {/* Label */}
            {w.label && (
              <text x={midX + curveOffset + 5} y={midY - 4} fill={w.color} fontSize={7} fontFamily="Inter" fontWeight="600" opacity={0.8}>
                {w.label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
};


interface Props {
  appliances: Appliance[];
  config: SystemConfig;
}

const VisualDesigner = ({ appliances, config }: Props) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  const [components, setComponents] = useState<PlacedComponent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolMode>("select");
  const [zoom, setZoom] = useState(0.8);
  const [pan, setPan] = useState<Point>({ x: 40, y: 20 });
  const [gridSnap, setGridSnap] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showWiring, setShowWiring] = useState(true);
  const [roof, setRoof] = useState<RoofConfig>({ type: "metal", widthM: 10, heightM: 8, pitchDeg: 15 });
  const [dragging, setDragging] = useState<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const [resizing, setResizing] = useState<{ id: string; corner: string; startX: number; startY: number; origW: number; origH: number; origX: number; origY: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });
  const [showPalette, setShowPalette] = useState(true);
  const [view, setView] = useState<DesignerView>("canvas");
  const [saving, setSaving] = useState(false);
  const [projectMeta, setProjectMeta] = useState<ProjectMeta>({
    name: "Untitled Project", clientName: "", clientPhone: "",
    clientEmail: "", location: "", notes: "",
  });
  const [showProjectPanel, setShowProjectPanel] = useState(false);
  const [savedProjects, setSavedProjects] = useState<any[]>([]);
  const [showLoadPanel, setShowLoadPanel] = useState(false);

  const roofWidthPx = roof.widthM * PIXELS_PER_METER;
  const roofHeightPx = roof.heightM * PIXELS_PER_METER;
  const paletteItems = getPaletteItems();
  const selectedComp = components.find(c => c.id === selectedId);
  const panelCount = components.filter(c => c.type === "panel").length;
  const totalWatts = components.filter(c => c.type === "panel" && c.panelId).reduce((s, c) => {
    const p = SOLAR_PANELS.find(p => p.id === c.panelId);
    return s + (p?.watts ?? 0);
  }, 0);

  // ─── Coordinate conversion ─────────────────────────────────
  const screenToSvg = useCallback((cx: number, cy: number): Point => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const r = containerRef.current.getBoundingClientRect();
    return { x: (cx - r.left - pan.x) / zoom, y: (cy - r.top - pan.y) / zoom };
  }, [pan, zoom]);

  // ─── Mouse/Touch handlers ──────────────────────────────────
  const startDrag = useCallback((compId: string, clientX: number, clientY: number) => {
    const comp = components.find(c => c.id === compId);
    if (!comp || comp.locked || (tool !== "select" && tool !== "resize")) return;
    setSelectedId(compId);
    const pt = screenToSvg(clientX, clientY);
    setDragging({ id: compId, offsetX: pt.x - comp.x, offsetY: pt.y - comp.y });
  }, [components, tool, screenToSvg]);

  const startResize = useCallback((compId: string, corner: string, clientX: number, clientY: number) => {
    const comp = components.find(c => c.id === compId);
    if (!comp || comp.locked) return;
    setSelectedId(compId);
    const pt = screenToSvg(clientX, clientY);
    setResizing({ id: compId, corner, startX: pt.x, startY: pt.y, origW: comp.width, origH: comp.height, origX: comp.x, origY: comp.y });
  }, [components, screenToSvg]);

  const handleComponentMouseDown = useCallback((e: React.MouseEvent, comp: PlacedComponent) => {
    e.stopPropagation();
    startDrag(comp.id, e.clientX, e.clientY);
  }, [startDrag]);

  const handleComponentTouchStart = useCallback((e: React.TouchEvent, comp: PlacedComponent) => {
    e.stopPropagation();
    const t = e.touches[0];
    startDrag(comp.id, t.clientX, t.clientY);
  }, [startDrag]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (tool === "pan") { setIsPanning(true); setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y }); }
    else setSelectedId(null);
  }, [tool, pan]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) { setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y }); return; }
    if (resizing) {
      const pt = screenToSvg(e.clientX, e.clientY);
      const dx = pt.x - resizing.startX;
      const dy = pt.y - resizing.startY;
      setComponents(prev => prev.map(c => {
        if (c.id !== resizing.id) return c;
        let { origW, origH, origX, origY } = resizing;
        let nw = origW, nh = origH, nx = origX, ny = origY;
        if (resizing.corner.includes("r")) nw = Math.max(10, origW + dx);
        if (resizing.corner.includes("l")) { nw = Math.max(10, origW - dx); nx = origX + dx; }
        if (resizing.corner.includes("b")) nh = Math.max(10, origH + dy);
        if (resizing.corner.includes("t")) { nh = Math.max(10, origH - dy); ny = origY + dy; }
        if (gridSnap) { nw = snapToGrid(nw, GRID_SIZE); nh = snapToGrid(nh, GRID_SIZE); nx = snapToGrid(nx, GRID_SIZE); ny = snapToGrid(ny, GRID_SIZE); }
        return { ...c, width: nw, height: nh, x: nx, y: ny };
      }));
      return;
    }
    if (dragging) {
      const pt = screenToSvg(e.clientX, e.clientY);
      let nx = pt.x - dragging.offsetX, ny = pt.y - dragging.offsetY;
      if (gridSnap) { nx = snapToGrid(nx, GRID_SIZE); ny = snapToGrid(ny, GRID_SIZE); }
      setComponents(prev => prev.map(c => c.id === dragging.id ? { ...c, x: nx, y: ny } : c));
    }
  }, [isPanning, panStart, dragging, resizing, screenToSvg, gridSnap]);

  const handleCanvasMouseUp = useCallback(() => { setDragging(null); setIsPanning(false); setResizing(null); }, []);

  // Touch handlers for canvas
  const handleCanvasTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      if (tool === "pan") { setIsPanning(true); setPanStart({ x: t.clientX - pan.x, y: t.clientY - pan.y }); }
      else setSelectedId(null);
    }
  }, [tool, pan]);

  const handleCanvasTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom placeholder - pan with two fingers
      return;
    }
    const t = e.touches[0];
    if (isPanning) { setPan({ x: t.clientX - panStart.x, y: t.clientY - panStart.y }); return; }
    if (dragging) {
      const pt = screenToSvg(t.clientX, t.clientY);
      let nx = pt.x - dragging.offsetX, ny = pt.y - dragging.offsetY;
      if (gridSnap) { nx = snapToGrid(nx, GRID_SIZE); ny = snapToGrid(ny, GRID_SIZE); }
      setComponents(prev => prev.map(c => c.id === dragging.id ? { ...c, x: nx, y: ny } : c));
    }
  }, [isPanning, panStart, dragging, screenToSvg, gridSnap]);

  // Zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => {
      const nz = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev * delta));
      const s = nz / prev;
      setPan(p => ({ x: mx - s * (mx - p.x), y: my - s * (my - p.y) }));
      return nz;
    });
  }, []);

  // ─── Component actions ─────────────────────────────────────
  const addComponent = useCallback((item: PaletteItem) => {
    const nc: PlacedComponent = {
      id: uid(), type: item.type,
      x: snapToGrid(roofWidthPx / 2 - item.defaultWidth / 2, GRID_SIZE),
      y: snapToGrid(roofHeightPx / 2 - item.defaultHeight / 2, GRID_SIZE),
      width: item.defaultWidth, height: item.defaultHeight, rotation: 0,
      label: item.label, specs: item.specs, locked: false, visible: true,
      panelId: item.panelId, inverterId: item.inverterId, batteryId: item.batteryId,
      brandImg: item.brandImg, unitPrice: item.unitPrice,
    };
    setComponents(prev => [...prev, nc]);
    setSelectedId(nc.id);
    setTool("select");
  }, [roofWidthPx, roofHeightPx]);

  const deleteSelected = useCallback(() => { if (selectedId) { setComponents(p => p.filter(c => c.id !== selectedId)); setSelectedId(null); } }, [selectedId]);
  const rotateSelected = useCallback(() => { if (selectedId) setComponents(p => p.map(c => c.id === selectedId ? { ...c, rotation: (c.rotation + 90) % 360 } : c)); }, [selectedId]);
  const duplicateSelected = useCallback(() => {
    if (!selectedComp) return;
    const dup = { ...selectedComp, id: uid(), x: selectedComp.x + 20, y: selectedComp.y + 20 };
    setComponents(p => [...p, dup]); setSelectedId(dup.id);
  }, [selectedComp]);
  const toggleLock = useCallback(() => { if (selectedId) setComponents(p => p.map(c => c.id === selectedId ? { ...c, locked: !c.locked } : c)); }, [selectedId]);
  const clearAll = useCallback(() => { setComponents([]); setSelectedId(null); }, []);
  const resetView = useCallback(() => { setZoom(0.8); setPan({ x: 40, y: 20 }); }, []);

  const autoFillPanels = useCallback(() => {
    const dp = paletteItems.find(p => p.type === "panel");
    if (!dp) return;
    const margin = 30, gap = PANEL_GAP + (gridSnap ? GRID_SIZE : 4);
    const newComps: PlacedComponent[] = [];
    let y = margin;
    while (y + dp.defaultHeight < roofHeightPx - margin) {
      let x = margin;
      while (x + dp.defaultWidth < roofWidthPx - margin) {
        newComps.push({
          id: uid(), type: "panel",
          x: snapToGrid(x, gridSnap ? GRID_SIZE : 1), y: snapToGrid(y, gridSnap ? GRID_SIZE : 1),
          width: dp.defaultWidth, height: dp.defaultHeight, rotation: 0,
          label: dp.label, specs: dp.specs, locked: false, visible: true, panelId: dp.panelId,
        });
        x += dp.defaultWidth + gap;
      }
      y += dp.defaultHeight + gap;
    }
    setComponents(prev => [...prev.filter(c => c.type !== "panel"), ...newComps]);
  }, [paletteItems, roofWidthPx, roofHeightPx, gridSnap]);

  // ─── Keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") deleteSelected();
      if (e.key === "r") rotateSelected();
      if (e.key === "d" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); duplicateSelected(); }
      if (e.key === "g") setGridSnap(g => !g);
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [deleteSelected, rotateSelected, duplicateSelected]);

  // ─── Auto-generate design from system calculations ──────
  const hasAutoGenerated = useRef(false);
  const lastConfigKey = useRef("");

  const generateDesign = useCallback(() => {
    const loadW = totalRunningLoad(appliances);
    const dailyWh = totalDailyEnergy(appliances);
    if (loadW === 0) return;

    // Use system sizing calculations directly
    const invW = recommendedInverterW(appliances);
    const batWh = batteryEnergyWh(loadW, config.backupHours);
    const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
    const solarW = solarSizeRequired(dailyWh, config.peakSunHours, batWh);
    const numPanels = panelsRequired(solarW, config.panelWattage);

    // Find best-fit equipment from catalog
    const panel = SOLAR_PANELS.find(p => p.watts === config.panelWattage)
      || SOLAR_PANELS.filter(p => p.watts >= config.panelWattage).sort((a, b) => a.watts - b.watts)[0]
      || SOLAR_PANELS.sort((a, b) => b.watts - a.watts)[0];
    const inverter = INVERTERS.filter(inv => inv.ratedPowerW >= invW).sort((a, b) => a.ratedPowerW - b.ratedPowerW)[0];
    
    const typeMatch = BATTERIES.filter(b => {
      if (config.batteryType === "lithium") return b.type.includes("Lithium");
      if (config.batteryType === "lead-acid") return b.type === "Gel" || b.type === "AGM" || b.type === "Tubular";
      return true;
    });
    const battery = (typeMatch.length > 0 ? typeMatch : BATTERIES).sort((a, b) => b.capacityAh - a.capacityAh)[0];
    const usablePerBat = battery ? battery.energyKwh * 1000 * (battery.dod / 100) : 1;
    const batteryCount = battery ? Math.max(1, Math.ceil((batAh * config.voltage) / usablePerBat)) : 1;

    if (!panel || !inverter || !battery) return;

    const newComps: PlacedComponent[] = [];
    const palette = getPaletteItems();

    // --- Place solar panels in grid on roof ---
    const panelPalette = palette.find(p => p.panelId === panel.id) || palette.find(p => p.type === "panel");
    if (panelPalette) {
      const margin = 30;
      const gap = PANEL_GAP + (gridSnap ? GRID_SIZE : 4);
      let placed = 0;
      let y = margin;
      while (placed < numPanels && y + panelPalette.defaultHeight < roofHeightPx - margin) {
        let x = margin;
        while (placed < numPanels && x + panelPalette.defaultWidth < roofWidthPx - margin) {
          newComps.push({
            id: uid(), type: "panel",
            x: snapToGrid(x, gridSnap ? GRID_SIZE : 1),
            y: snapToGrid(y, gridSnap ? GRID_SIZE : 1),
            width: panelPalette.defaultWidth, height: panelPalette.defaultHeight,
            rotation: 0, label: panelPalette.label, specs: panelPalette.specs,
            locked: false, visible: true, panelId: panelPalette.panelId,
          });
          placed++;
          x += panelPalette.defaultWidth + gap;
        }
        y += panelPalette.defaultHeight + gap;
      }
    }

    // --- Place junction box (combiner) ---
    const jbPalette = palette.find(p => p.type === "junction-box");
    if (jbPalette) {
      newComps.push({
        id: uid(), type: "junction-box",
        x: snapToGrid(roofWidthPx / 2 - jbPalette.defaultWidth / 2, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 30, GRID_SIZE),
        width: jbPalette.defaultWidth, height: jbPalette.defaultHeight,
        rotation: 0, label: "PV Combiner", specs: jbPalette.specs,
        locked: false, visible: true,
      });
    }

    // --- Place DC surge protector ---
    const dcSpd = palette.find(p => p.type === "surge-protector" && p.label.includes("DC"));
    if (dcSpd) {
      newComps.push({
        id: uid(), type: "surge-protector",
        x: snapToGrid(roofWidthPx / 2 - dcSpd.defaultWidth / 2 - 60, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 70, GRID_SIZE),
        width: dcSpd.defaultWidth, height: dcSpd.defaultHeight,
        rotation: 0, label: dcSpd.label, specs: dcSpd.specs,
        locked: false, visible: true,
      });
    }

    // --- Place DC breaker ---
    const dcBreaker = palette.find(p => p.type === "circuit-breaker" && p.label.includes("DC"));
    if (dcBreaker) {
      newComps.push({
        id: uid(), type: "circuit-breaker",
        x: snapToGrid(roofWidthPx / 2 - dcBreaker.defaultWidth / 2 + 60, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 70, GRID_SIZE),
        width: dcBreaker.defaultWidth, height: dcBreaker.defaultHeight,
        rotation: 0, label: dcBreaker.label, specs: dcBreaker.specs,
        locked: false, visible: true,
      });
    }

    // --- Place inverter ---
    const invPalette = palette.find(p => p.inverterId === inverter.id) || palette.find(p => p.type === "inverter");
    if (invPalette) {
      newComps.push({
        id: uid(), type: "inverter",
        x: snapToGrid(roofWidthPx / 2 - invPalette.defaultWidth / 2, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 120, GRID_SIZE),
        width: invPalette.defaultWidth, height: invPalette.defaultHeight,
        rotation: 0, label: invPalette.label, specs: invPalette.specs,
        locked: false, visible: true, inverterId: invPalette.inverterId,
        brandImg: invPalette.brandImg,
      });
    }

    // --- Place batteries ---
    const batPalette = palette.find(p => p.batteryId === battery.id) || palette.find(p => p.type === "battery");
    if (batPalette) {
      for (let i = 0; i < batteryCount; i++) {
        newComps.push({
          id: uid(), type: "battery",
          x: snapToGrid(roofWidthPx / 2 - ((batteryCount * (batPalette.defaultWidth + 10)) / 2) + i * (batPalette.defaultWidth + 10), GRID_SIZE),
          y: snapToGrid(roofHeightPx + 200, GRID_SIZE),
          width: batPalette.defaultWidth, height: batPalette.defaultHeight,
          rotation: 0, label: batPalette.label, specs: batPalette.specs,
          locked: false, visible: true, batteryId: batPalette.batteryId,
        });
      }
    }

    // --- Place AC breaker ---
    const acBreaker = palette.find(p => p.type === "circuit-breaker" && p.label.includes("AC"));
    if (acBreaker) {
      newComps.push({
        id: uid(), type: "circuit-breaker",
        x: snapToGrid(roofWidthPx / 2 - acBreaker.defaultWidth / 2, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 270, GRID_SIZE),
        width: acBreaker.defaultWidth, height: acBreaker.defaultHeight,
        rotation: 0, label: acBreaker.label, specs: acBreaker.specs,
        locked: false, visible: true,
      });
    }

    // --- Place energy meter ---
    const meter = palette.find(p => p.type === "energy-meter");
    if (meter) {
      newComps.push({
        id: uid(), type: "energy-meter",
        x: snapToGrid(roofWidthPx / 2 - meter.defaultWidth / 2 - 60, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 310, GRID_SIZE),
        width: meter.defaultWidth, height: meter.defaultHeight,
        rotation: 0, label: meter.label, specs: meter.specs,
        locked: false, visible: true,
      });
    }

    // --- Place distribution board ---
    const db = palette.find(p => p.type === "distribution-board");
    if (db) {
      newComps.push({
        id: uid(), type: "distribution-board",
        x: snapToGrid(roofWidthPx / 2 - db.defaultWidth / 2 + 60, GRID_SIZE),
        y: snapToGrid(roofHeightPx + 310, GRID_SIZE),
        width: db.defaultWidth, height: db.defaultHeight,
        rotation: 0, label: db.label, specs: db.specs,
        locked: false, visible: true,
      });
    }

    setComponents(newComps);
    toast.success(`Design synced: ${numPanels} panels, 1 inverter, ${batteryCount} batteries`);
  }, [appliances, config, gridSnap, roofWidthPx, roofHeightPx]);

  // Auto-generate on first load
  useEffect(() => {
    if (appliances.length === 0 || components.length > 0 || hasAutoGenerated.current) return;
    hasAutoGenerated.current = true;
    generateDesign();
  }, [appliances, config]);

  // Auto-regenerate when system sizing config changes
  useEffect(() => {
    if (appliances.length === 0) return;
    const configKey = `${config.voltage}-${config.backupHours}-${config.batteryType}-${config.peakSunHours}-${config.panelWattage}-${appliances.length}-${totalRunningLoad(appliances)}-${totalDailyEnergy(appliances)}`;
    if (lastConfigKey.current && lastConfigKey.current !== configKey) {
      generateDesign();
    }
    lastConfigKey.current = configKey;
  }, [config.voltage, config.backupHours, config.batteryType, config.peakSunHours, config.panelWattage, appliances, generateDesign]);


  const saveProject = useCallback(async () => {
    if (!user) { toast.error("Please sign in to save projects"); return; }
    setSaving(true);
    try {
      const data = {
        user_id: user.id, name: projectMeta.name,
        client_name: projectMeta.clientName, client_phone: projectMeta.clientPhone,
        client_email: projectMeta.clientEmail, location: projectMeta.location,
        roof_type: roof.type, roof_width_m: roof.widthM, roof_height_m: roof.heightM,
        components: components as any, appliances: appliances as any,
        config: config as any, notes: projectMeta.notes,
      };
      if (projectMeta.id) {
        await supabase.from("solar_projects").update(data).eq("id", projectMeta.id);
        toast.success("Project updated!");
      } else {
        const { data: inserted } = await supabase.from("solar_projects").insert(data).select().single();
        if (inserted) setProjectMeta(p => ({ ...p, id: inserted.id, shareToken: inserted.share_token }));
        toast.success("Project saved!");
      }
    } catch { toast.error("Failed to save"); }
    setSaving(false);
  }, [user, projectMeta, roof, components, appliances, config]);

  const loadProjects = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("solar_projects").select("*").eq("user_id", user.id).order("updated_at", { ascending: false });
    if (data) setSavedProjects(data);
    setShowLoadPanel(true);
  }, [user]);

  const loadProject = useCallback((proj: any) => {
    setProjectMeta({
      id: proj.id, name: proj.name, clientName: proj.client_name || "",
      clientPhone: proj.client_phone || "", clientEmail: proj.client_email || "",
      location: proj.location || "", notes: proj.notes || "", shareToken: proj.share_token,
    });
    setRoof({ type: proj.roof_type as RoofType, widthM: Number(proj.roof_width_m), heightM: Number(proj.roof_height_m), pitchDeg: 15 });
    setComponents(proj.components || []);
    setShowLoadPanel(false);
    toast.success(`Loaded: ${proj.name}`);
  }, []);

  const copyShareLink = useCallback(() => {
    if (projectMeta.shareToken) {
      navigator.clipboard.writeText(`${window.location.origin}/calculator?share=${projectMeta.shareToken}`);
      toast.success("Share link copied!");
    } else toast.info("Save the project first");
  }, [projectMeta]);

  // ─── Export PNG ────────────────────────────────────────────
  const exportPNG = useCallback(async () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement("canvas");
    canvas.width = roofWidthPx * 2; canvas.height = roofHeightPx * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#0a0f0a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const link = document.createElement("a");
      link.download = `${projectMeta.name || "solar-layout"}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  }, [roofWidthPx, roofHeightPx, projectMeta.name]);

  // ─── Categorize palette ────────────────────────────────────
  const paletteCategories = [
    { key: "panel", label: "☀️ Solar Panels", items: paletteItems.filter(p => p.type === "panel") },
    { key: "inverter", label: "⚡ Inverters", items: paletteItems.filter(p => p.type === "inverter") },
    { key: "battery", label: "🔋 Batteries", items: paletteItems.filter(p => p.type === "battery") },
    { key: "electrical", label: "🔧 Electrical", items: paletteItems.filter(p => ["circuit-breaker", "distribution-board", "surge-protector", "energy-meter", "junction-box"].includes(p.type)) },
    { key: "mounting", label: "🏗️ Mounting", items: paletteItems.filter(p => ["mounting-rail", "conduit"].includes(p.type)) },
  ];

  return (
    <div className="space-y-3 overflow-x-hidden">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            value={projectMeta.name}
            onChange={e => setProjectMeta(p => ({ ...p, name: e.target.value }))}
            className="bg-transparent border-b border-border text-foreground font-display text-base sm:text-lg font-bold focus:outline-none focus:border-primary min-w-0 flex-1 sm:flex-none sm:w-48"
          />
          <div className="flex items-center gap-1 shrink-0">
            <TBtn icon={Save} label="Save" onClick={saveProject} disabled={saving} />
            <TBtn icon={FolderOpen} label="Load" onClick={loadProjects} />
            <TBtn icon={Share2} label="Share" onClick={copyShareLink} />
            <TBtn icon={FileText} label="Project Info" active={showProjectPanel} onClick={() => setShowProjectPanel(p => !p)} />
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <span className="bg-secondary/50 border border-border rounded-lg px-2 sm:px-3 py-1 sm:py-1.5">
            Panels: <span className="font-semibold text-foreground">{panelCount}</span>
          </span>
          <span className="bg-primary/10 border border-primary/20 rounded-lg px-2 sm:px-3 py-1 sm:py-1.5">
            Total: <span className="font-semibold text-primary">{(totalWatts / 1000).toFixed(1)} kWp</span>
          </span>
        </div>
      </div>

      {/* Project Info Panel */}
      <AnimatePresence>
        {showProjectPanel && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-secondary/20 border border-border rounded-xl">
              {[
                { l: "Client Name", k: "clientName" as const }, { l: "Phone", k: "clientPhone" as const },
                { l: "Email", k: "clientEmail" as const }, { l: "Location", k: "location" as const },
              ].map(f => (
                <div key={f.k}>
                  <label className="text-[10px] text-muted-foreground">{f.l}</label>
                  <input value={projectMeta[f.k]} onChange={e => setProjectMeta(p => ({ ...p, [f.k]: e.target.value }))}
                    className="w-full bg-card border border-border rounded px-2 py-1 text-xs text-foreground" />
                </div>
              ))}
              <div className="col-span-2 md:col-span-4">
                <label className="text-[10px] text-muted-foreground">Notes</label>
                <textarea value={projectMeta.notes} onChange={e => setProjectMeta(p => ({ ...p, notes: e.target.value }))}
                  className="w-full bg-card border border-border rounded px-2 py-1 text-xs text-foreground h-16 resize-none" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Load Panel */}
      <AnimatePresence>
        {showLoadPanel && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="bg-secondary/20 border border-border rounded-xl p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-foreground">Saved Projects</p>
                <button onClick={() => setShowLoadPanel(false)} className="text-xs text-muted-foreground hover:text-foreground">Close</button>
              </div>
              {savedProjects.length === 0 && <p className="text-xs text-muted-foreground py-2">No saved projects yet.</p>}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {savedProjects.map(p => (
                  <button key={p.id} onClick={() => loadProject(p)}
                    className="text-left p-2 rounded-lg border border-border bg-card hover:border-primary/30 transition-all">
                    <p className="text-xs font-medium text-foreground truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground">{p.client_name || "No client"} · {new Date(p.updated_at).toLocaleDateString()}</p>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* View tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
        {([
          { id: "canvas" as const, icon: Layers, label: "Canvas" },
          { id: "bom" as const, icon: List, label: "BOM" },
          { id: "schematic" as const, icon: CircuitBoard, label: "Schematic" },
          { id: "presentation" as const, icon: Presentation, label: "Client" },
          { id: "3d" as const, icon: Box, label: "3D" },
        ]).map(tab => (
          <button key={tab.id} onClick={() => setView(tab.id)}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
              view === tab.id ? "bg-primary/15 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground bg-secondary/30 border border-border"
            }`}>
            <tab.icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />{tab.label}
          </button>
        ))}
      </div>

      {/* Non-canvas views */}
      {view === "bom" && <BOMView components={components} />}
      {view === "schematic" && <SchematicView components={components} />}
      {view === "presentation" && <PresentationView components={components} roof={roof} appliances={appliances} config={config} meta={projectMeta} />}
      {view === "3d" && (
        <Suspense fallback={<div className="flex items-center justify-center h-[520px] text-muted-foreground">Loading 3D view...</div>}>
          <ThreeDView components={components} roofWidthM={roof.widthM} roofHeightM={roof.heightM} roofType={roof.type} roofPitchDeg={roof.pitchDeg} appliances={appliances} config={config} />
        </Suspense>
      )}

      {/* Canvas view */}
      {view === "canvas" && (
        <>
          {/* Roof config */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2 sm:gap-3 items-end">
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Roof Type</label>
              <select value={roof.type} onChange={e => setRoof({ ...roof, type: e.target.value as RoofType })}
                className="bg-secondary border border-border rounded-lg px-2 py-1 text-xs text-foreground w-full">
                {Object.entries(ROOF_PRESETS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Width</label>
              <input type="number" min={3} max={30} step={0.5} value={roof.widthM}
                onChange={e => setRoof({ ...roof, widthM: +e.target.value })}
                className="bg-secondary border border-border rounded-lg px-2 py-1 text-xs text-foreground w-full" />
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Height</label>
              <input type="number" min={2} max={20} step={0.5} value={roof.heightM}
                onChange={e => setRoof({ ...roof, heightM: +e.target.value })}
                className="bg-secondary border border-border rounded-lg px-2 py-1 text-xs text-foreground w-full" />
            </div>
            <button onClick={autoFillPanels} className="flex items-center justify-center gap-1 bg-primary/10 border border-primary/20 text-primary rounded-lg px-2 py-1 text-[10px] sm:text-xs font-medium hover:bg-primary/20">
              <Grid3X3 className="w-3 h-3" /> Auto-Fill
            </button>
            <button onClick={generateDesign} disabled={appliances.length === 0}
              className="flex items-center justify-center gap-1 bg-accent/10 border border-accent/20 text-accent-foreground rounded-lg px-2 py-1 text-[10px] sm:text-xs font-medium hover:bg-accent/20 disabled:opacity-40">
              <RefreshCw className="w-3 h-3" /> Regen
            </button>
            <button onClick={clearAll} className="flex items-center justify-center gap-1 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-2 py-1 text-[10px] sm:text-xs font-medium hover:bg-destructive/20">
              <Trash2 className="w-3 h-3" /> Clear
            </button>
          </div>

          {/* Toolbar */}
          <div className="flex items-center gap-1 bg-secondary/30 border border-border rounded-xl p-1 overflow-x-auto scrollbar-hide">
            <TBtn icon={MousePointer2} label="Select" active={tool === "select"} onClick={() => setTool("select")} />
            <TBtn icon={Hand} label="Pan" active={tool === "pan"} onClick={() => setTool("pan")} />
            <TBtn icon={Move} label="Resize" active={tool === "resize"} onClick={() => setTool("resize")} />
            <Sep />
            <TBtn icon={ZoomOut} label="Zoom Out" onClick={() => setZoom(z => Math.max(MIN_ZOOM, z * 0.9))} />
            <span className="text-[10px] text-muted-foreground font-mono w-8 text-center shrink-0">{(zoom * 100).toFixed(0)}%</span>
            <TBtn icon={ZoomIn} label="Zoom In" onClick={() => setZoom(z => Math.min(MAX_ZOOM, z * 1.1))} />
            <TBtn icon={Maximize2} label="Reset" onClick={resetView} />
            <Sep />
            <TBtn icon={Grid3X3} label="Grid" active={showGrid} onClick={() => setShowGrid(g => !g)} />
            <TBtn icon={Cable} label="Wiring" active={showWiring} onClick={() => setShowWiring(w => !w)} />
            <Sep />
            <TBtn icon={RotateCcw} label="Rotate" onClick={rotateSelected} disabled={!selectedId} />
            <TBtn icon={Copy} label="Dup" onClick={duplicateSelected} disabled={!selectedId} />
            <TBtn icon={Trash2} label="Del" onClick={deleteSelected} disabled={!selectedId} />
            <Sep />
            <TBtn icon={Download} label="PNG" onClick={exportPNG} />
            <TBtn icon={Layers} label="Palette" active={showPalette} onClick={() => setShowPalette(p => !p)} />
          </div>

          {/* Canvas + Palette */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3" style={{ height: "calc(100vh - 340px)", minHeight: "350px" }}>
            {/* Palette */}
            {showPalette && (
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                className="sm:w-56 shrink-0 overflow-x-auto sm:overflow-x-hidden overflow-y-auto sm:pr-1 h-auto max-h-32 sm:max-h-none sm:h-full">
                <div className="flex sm:flex-col gap-1 sm:space-y-1 min-w-max sm:min-w-0">
                  {paletteCategories.map(cat => (
                    <PaletteSection key={cat.key} label={cat.label} items={cat.items} onAdd={addComponent} />
                  ))}
                </div>
              </motion.div>
            )}

            {/* SVG Canvas */}
            <div ref={containerRef}
              className="flex-1 bg-secondary/20 border border-border rounded-xl overflow-hidden relative h-full"
              style={{ cursor: tool === "pan" ? (isPanning ? "grabbing" : "grab") : "default", touchAction: "none" }}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
              onTouchStart={handleCanvasTouchStart}
              onTouchMove={handleCanvasTouchMove}
              onTouchEnd={handleCanvasMouseUp}
              onWheel={handleWheel}
            >
              <svg ref={svgRef} width="100%" height="100%"
                viewBox={`0 0 ${roofWidthPx + 60} ${roofHeightPx + 420}`}
                style={{ transform: `scale(${zoom}) translate(${pan.x / zoom}px,${pan.y / zoom}px)`, transformOrigin: "0 0" }}>
                <defs>
                  <RoofPattern type={roof.type} />
                  <pattern id="gridPattern" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
                    <path d={`M${GRID_SIZE} 0L0 0 0 ${GRID_SIZE}`} fill="none" stroke="hsl(160 6% 20%)" strokeWidth=".5" opacity=".4" />
                  </pattern>
                </defs>
                <rect width={roofWidthPx + 60} height={roofHeightPx + 420} fill="hsl(160 10% 5%)" />
                <g transform="translate(30,30)">
                  <rect width={roofWidthPx} height={roofHeightPx} fill="url(#roofPattern)" rx={4} />
                  <rect width={roofWidthPx} height={roofHeightPx} fill="none" stroke="hsl(160 6% 25%)" strokeWidth={2} rx={4} />
                  {showGrid && <rect width={roofWidthPx} height={roofHeightPx} fill="url(#gridPattern)" rx={4} opacity={.6} />}
                  <text x={roofWidthPx / 2} y={-10} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={11} fontFamily="Inter">{roof.widthM}m</text>
                  <text x={-10} y={roofHeightPx / 2} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={11} fontFamily="Inter" transform={`rotate(-90,-10,${roofHeightPx / 2})`}>{roof.heightM}m</text>
                  {/* Scale bar */}
                  <g transform={`translate(${roofWidthPx - 110},${roofHeightPx + 15})`}>
                    <line x1={0} y1={0} x2={PIXELS_PER_METER} y2={0} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                    <line x1={0} y1={-3} x2={0} y2={3} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                    <line x1={PIXELS_PER_METER} y1={-3} x2={PIXELS_PER_METER} y2={3} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                    <text x={PIXELS_PER_METER / 2} y={12} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={9} fontFamily="Inter">1 meter</text>
                  </g>
                  {/* Wiring layer (behind components) */}
                  {showWiring && <WiringLayer components={components} />}
                  {/* Components */}
                  {components.map(comp => (
                    <ComponentShape key={comp.id} comp={comp} selected={comp.id === selectedId}
                      onMouseDown={e => handleComponentMouseDown(e, comp)}
                      onTouchStart={e => handleComponentTouchStart(e, comp)}
                      onResizeStart={(corner, e) => startResize(comp.id, corner, e.clientX, e.clientY)} />
                  ))}
                </g>
                {/* Compass */}
                <g transform={`translate(${roofWidthPx + 30},50)`}>
                  <circle r={15} fill="none" stroke="hsl(160 6% 25%)" strokeWidth={1} />
                  <text x={0} y={-5} textAnchor="middle" fill="hsl(142 72% 50%)" fontSize={10} fontWeight="bold" fontFamily="Inter">N</text>
                  <polygon points="0,-12 -3,-5 3,-5" fill="hsl(142 72% 50%)" opacity={.7} />
                </g>
                {/* Wiring Legend */}
                {showWiring && components.length > 1 && (
                  <g transform={`translate(${roofWidthPx - 80},${roofHeightPx + 380})`}>
                    <rect x={-10} y={-14} width={100} height={52} rx={4} fill="hsl(160 10% 8%)" stroke="hsl(160 6% 20%)" strokeWidth={0.5} />
                    <text x={0} y={-2} fill="hsl(160 5% 60%)" fontSize={7} fontFamily="Inter" fontWeight="600">WIRE LEGEND</text>
                    <line x1={0} y1={10} x2={20} y2={10} stroke={WIRE_COLORS.dc} strokeWidth={1.5} />
                    <text x={25} y={13} fill={WIRE_COLORS.dc} fontSize={7} fontFamily="Inter">DC Cable</text>
                    <line x1={0} y1={22} x2={20} y2={22} stroke={WIRE_COLORS.ac} strokeWidth={1.5} />
                    <text x={25} y={25} fill={WIRE_COLORS.ac} fontSize={7} fontFamily="Inter">AC Cable</text>
                    <line x1={0} y1={34} x2={20} y2={34} stroke={WIRE_COLORS.battery} strokeWidth={1.5} />
                    <text x={25} y={37} fill={WIRE_COLORS.battery} fontSize={7} fontFamily="Inter">Battery</text>
                  </g>
                )}
              </svg>

              {selectedComp && (
                <div className="absolute bottom-3 left-3 bg-card/90 backdrop-blur-sm border border-border rounded-lg p-2 text-[10px] space-y-0.5">
                  <p className="font-semibold text-foreground">{selectedComp.label}</p>
                  {selectedComp.specs && <p className="text-muted-foreground">{selectedComp.specs}</p>}
                  <p className="text-muted-foreground">({(selectedComp.x / PIXELS_PER_METER).toFixed(1)}m, {(selectedComp.y / PIXELS_PER_METER).toFixed(1)}m) | {selectedComp.rotation}°</p>
                </div>
              )}
              <div className="absolute top-2 right-2 text-[9px] text-muted-foreground/40 space-y-0.5 select-none hidden md:block">
                <p>Del — Delete | R — Rotate</p>
                <p>Ctrl+D — Dup | G — Grid | Scroll — Zoom</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ─── Sub-components ─────────────────────────────────────────────
const Sep = () => <div className="w-px h-5 bg-border mx-0.5" />;

const TBtn = ({ icon: Icon, label, active, disabled, onClick }: {
  icon: typeof Sun; label: string; active?: boolean; disabled?: boolean; onClick?: () => void;
}) => (
  <button onClick={onClick} disabled={disabled} title={label}
    className={`p-1.5 rounded-lg transition-all ${active ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"} ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}>
    <Icon className="w-3.5 h-3.5" />
  </button>
);

const PaletteSection = ({ label, items, onAdd }: { label: string; items: PaletteItem[]; onAdd: (i: PaletteItem) => void }) => {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className="mb-1">
      <button onClick={() => setCollapsed(c => !c)}
        className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 w-full text-left flex items-center justify-between hover:text-foreground">
        {label} <span className="text-[9px]">{collapsed ? "▸" : "▾"} ({items.length})</span>
      </button>
      {!collapsed && (
        <div className="space-y-0.5">
          {items.map((item, i) => (
            <button key={i} onClick={() => onAdd(item)}
              className="w-full text-left flex items-center gap-1.5 p-1.5 rounded-lg border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all group">
              <div className="w-7 h-7 rounded bg-secondary overflow-hidden flex items-center justify-center shrink-0">
                {(item.brandImg || COMPONENT_IMAGES[item.type]) ? (
                  <img src={item.brandImg || COMPONENT_IMAGES[item.type]} alt="" className="w-full h-full object-cover" />
                ) : (
                  <item.icon className="w-3 h-3 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-medium text-foreground truncate">{item.label}</p>
                {item.specs && <p className="text-[8px] text-muted-foreground truncate">{item.specs}</p>}
              </div>
              <Plus className="w-2.5 h-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default VisualDesigner;
