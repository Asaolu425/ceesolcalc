import { useState, useRef, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Move, ZoomIn, ZoomOut, RotateCcw, Trash2, Download, Grid3X3,
  Sun, Cpu, Battery, Cable, MousePointer2, Hand, Plus, Minus,
  Square, RectangleHorizontal, Triangle, Maximize2, Lock, Unlock,
  Eye, EyeOff, Layers, Copy, FlipHorizontal
} from "lucide-react";
import { SOLAR_PANELS, INVERTERS, BATTERIES, type SolarPanel, type Inverter } from "@/lib/solar-equipment";
import { Appliance, SystemConfig } from "@/lib/solar-calculations";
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

const INVERTER_BRAND_IMAGES: Record<string, string> = {
  "Growatt": inverterGrowattImg,
  "Deye": inverterDeyeImg,
  "Victron": inverterVictronImg,
  "SMA": inverterSmaImg,
  "Must Solar": inverterMustImg,
  "Felicity": inverterFelicityImg,
};

const COMPONENT_IMAGES: Record<string, string> = {
  panel: solarPanelImg,
  inverter: inverterImg,
  battery: batteryImg,
  "junction-box": junctionBoxImg,
};

// ─── Types ──────────────────────────────────────────────────────
interface Point { x: number; y: number }

interface PlacedComponent {
  id: string;
  type: "panel" | "inverter" | "battery" | "junction-box" | "conduit";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  label: string;
  specs?: string;
  locked: boolean;
  visible: boolean;
  panelId?: string;
  inverterId?: string;
  brandImg?: string;
}

type RoofType = "tile" | "metal" | "flat" | "ground";
type ToolMode = "select" | "pan" | "place";

interface RoofConfig {
  type: RoofType;
  widthM: number;
  heightM: number;
  pitchDeg: number;
}

// ─── Constants ──────────────────────────────────────────────────
const GRID_SIZE = 20; // px per grid cell
const PIXELS_PER_METER = 100; // 1m = 100px on canvas
const PANEL_GAP = 2; // px gap between panels
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 3;

const ROOF_PRESETS: Record<RoofType, { label: string; color: string; pattern: string }> = {
  tile: { label: "Tile Roof", color: "hsl(20 30% 35%)", pattern: "tile" },
  metal: { label: "Metal Roof", color: "hsl(210 10% 45%)", pattern: "metal" },
  flat: { label: "Flat Roof", color: "hsl(0 0% 55%)", pattern: "flat" },
  ground: { label: "Ground Mount", color: "hsl(120 20% 35%)", pattern: "ground" },
};

// ─── Component Palette Items ────────────────────────────────────
interface PaletteItem {
  type: PlacedComponent["type"];
  label: string;
  icon: typeof Sun;
  defaultWidth: number;
  defaultHeight: number;
  specs?: string;
  panelId?: string;
  inverterId?: string;
  brandImg?: string;
}

function getPaletteItems(): PaletteItem[] {
  const panels: PaletteItem[] = SOLAR_PANELS.slice(0, 6).map((p) => ({
    type: "panel" as const,
    label: `${p.brand} ${p.watts}W`,
    icon: Sun,
    defaultWidth: Math.round(parseInt(p.dimensions.split("×")[1]) / 10 * PIXELS_PER_METER / 100),
    defaultHeight: Math.round(parseInt(p.dimensions.split("×")[0]) / 10 * PIXELS_PER_METER / 100),
    specs: `${p.watts}W ${p.type} | ${p.efficiency}% eff`,
    panelId: p.id,
  }));

  const inverters: PaletteItem[] = INVERTERS.map((inv) => ({
    type: "inverter" as const,
    label: `${inv.brand} ${inv.ratedKva}kVA`,
    icon: Cpu,
    defaultWidth: 40,
    defaultHeight: 50,
    specs: `${inv.type} | ${inv.ratedPowerW}W | ${inv.mpptChannels} MPPT`,
    inverterId: inv.id,
    brandImg: INVERTER_BRAND_IMAGES[inv.brand] || inverterImg,
  }));

  return [
    ...panels,
    ...inverters,
    { type: "battery", label: "Battery Bank", icon: Battery, defaultWidth: 50, defaultHeight: 30, specs: "LiFePO4" },
    { type: "junction-box", label: "Junction Box", icon: Square, defaultWidth: 20, defaultHeight: 20 },
    { type: "conduit", label: "Conduit", icon: Cable, defaultWidth: 80, defaultHeight: 6 },
  ];
}

// ─── Snap to Grid ───────────────────────────────────────────────
function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize;
}

// ─── Generate unique id ─────────────────────────────────────────
let idCounter = 0;
function uid() { return `comp-${Date.now()}-${++idCounter}`; }

// ─── Roof Pattern SVG ───────────────────────────────────────────
const RoofPattern = ({ type }: { type: RoofType }) => {
  if (type === "tile") {
    return (
      <pattern id="roofPattern" x="0" y="0" width="40" height="20" patternUnits="userSpaceOnUse">
        <rect width="40" height="20" fill="hsl(20 30% 25%)" />
        <path d="M0 20 Q10 10 20 20 Q30 10 40 20" stroke="hsl(20 25% 30%)" fill="none" strokeWidth="1" opacity="0.5" />
        <path d="M-20 10 Q-10 0 0 10 Q10 0 20 10 Q30 0 40 10 Q50 0 60 10" stroke="hsl(20 25% 30%)" fill="none" strokeWidth="1" opacity="0.5" />
      </pattern>
    );
  }
  if (type === "metal") {
    return (
      <pattern id="roofPattern" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
        <rect width="30" height="30" fill="hsl(210 10% 35%)" />
        <line x1="15" y1="0" x2="15" y2="30" stroke="hsl(210 8% 40%)" strokeWidth="1" opacity="0.4" />
      </pattern>
    );
  }
  if (type === "ground") {
    return (
      <pattern id="roofPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="hsl(120 15% 28%)" />
        <circle cx="5" cy="5" r="1" fill="hsl(120 20% 35%)" opacity="0.3" />
        <circle cx="15" cy="15" r="1.5" fill="hsl(120 20% 35%)" opacity="0.2" />
      </pattern>
    );
  }
  // flat
  return (
    <pattern id="roofPattern" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill="hsl(0 0% 45%)" />
    </pattern>
  );
};

// ─── Component Render ───────────────────────────────────────────
const ComponentShape = ({
  comp,
  selected,
  onMouseDown,
  onDoubleClick,
}: {
  comp: PlacedComponent;
  selected: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}) => {
  if (!comp.visible) return null;

  const colors: Record<PlacedComponent["type"], { fill: string; stroke: string; text: string }> = {
    panel: { fill: "hsl(220 60% 25%)", stroke: "hsl(210 30% 45%)", text: "hsl(0 0% 90%)" },
    inverter: { fill: "hsl(30 50% 30%)", stroke: "hsl(30 40% 50%)", text: "hsl(0 0% 95%)" },
    battery: { fill: "hsl(142 40% 25%)", stroke: "hsl(142 50% 45%)", text: "hsl(0 0% 95%)" },
    "junction-box": { fill: "hsl(0 0% 35%)", stroke: "hsl(0 0% 55%)", text: "hsl(0 0% 90%)" },
    conduit: { fill: "hsl(0 0% 30%)", stroke: "hsl(0 0% 50%)", text: "hsl(0 0% 80%)" },
  };

  const c = colors[comp.type];

  const imgSrc = comp.brandImg || COMPONENT_IMAGES[comp.type];

  return (
    <g
      transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation}, ${comp.width / 2}, ${comp.height / 2})`}
      onMouseDown={onMouseDown}
      onDoubleClick={onDoubleClick}
      style={{ cursor: comp.locked ? "not-allowed" : "move" }}
    >
      {/* Shadow */}
      <rect
        x={2} y={2}
        width={comp.width} height={comp.height}
        rx={comp.type === "conduit" ? 3 : 4}
        fill="rgba(0,0,0,0.3)"
      />
      {/* Body with image */}
      <clipPath id={`clip-${comp.id}`}>
        <rect width={comp.width} height={comp.height} rx={comp.type === "conduit" ? 3 : 4} />
      </clipPath>
      {imgSrc ? (
        <image
          href={imgSrc}
          width={comp.width}
          height={comp.height}
          clipPath={`url(#clip-${comp.id})`}
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <rect
          width={comp.width} height={comp.height}
          rx={comp.type === "conduit" ? 3 : 4}
          fill={c.fill}
        />
      )}
      {/* Border */}
      <rect
        width={comp.width} height={comp.height}
        rx={comp.type === "conduit" ? 3 : 4}
        fill="none"
        stroke={selected ? "hsl(142 72% 50%)" : c.stroke}
        strokeWidth={selected ? 2.5 : 1}
        strokeDasharray={comp.locked ? "4 2" : "none"}
      />
      {/* Label below image */}
      <rect
        x={0} y={comp.height - 14}
        width={comp.width} height={14}
        rx={0}
        fill="rgba(0,0,0,0.6)"
        clipPath={`url(#clip-${comp.id})`}
      />
      <text
        x={comp.width / 2} y={comp.height - 4}
        textAnchor="middle"
        fill="hsl(0 0% 95%)"
        fontSize={Math.min(9, comp.width / 7)}
        fontFamily="Inter, sans-serif"
        fontWeight="600"
        pointerEvents="none"
      >
        {comp.label.length > 14 ? comp.label.slice(0, 14) + "…" : comp.label}
      </text>
      {/* Dimensions */}
      {selected && (
        <text
          x={comp.width / 2} y={comp.height + 12}
          textAnchor="middle"
          fill="hsl(142 72% 50%)"
          fontSize={8}
          fontFamily="Inter, sans-serif"
          pointerEvents="none"
        >
          {(comp.width / PIXELS_PER_METER * 100).toFixed(0)}×{(comp.height / PIXELS_PER_METER * 100).toFixed(0)} cm
        </text>
      )}
      {/* Selection handles */}
      {selected && !comp.locked && (
        <>
          {[[0, 0], [comp.width, 0], [0, comp.height], [comp.width, comp.height]].map(([hx, hy], i) => (
            <circle key={i} cx={hx} cy={hy} r={4} fill="hsl(142 72% 50%)" stroke="hsl(160 10% 4%)" strokeWidth={1.5} />
          ))}
        </>
      )}
    </g>
  );
};

// ─── Main Component ─────────────────────────────────────────────
interface Props {
  appliances: Appliance[];
  config: SystemConfig;
}

const VisualDesigner = ({ appliances, config }: Props) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // State
  const [components, setComponents] = useState<PlacedComponent[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<ToolMode>("select");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 });
  const [gridSnap, setGridSnap] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [roof, setRoof] = useState<RoofConfig>({ type: "metal", widthM: 10, heightM: 8, pitchDeg: 15 });
  const [dragging, setDragging] = useState<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Point>({ x: 0, y: 0 });
  const [showPalette, setShowPalette] = useState(true);

  const roofWidthPx = roof.widthM * PIXELS_PER_METER;
  const roofHeightPx = roof.heightM * PIXELS_PER_METER;
  const paletteItems = getPaletteItems();

  const selectedComp = components.find((c) => c.id === selectedId);
  const panelCount = components.filter((c) => c.type === "panel").length;
  const totalWatts = components
    .filter((c) => c.type === "panel" && c.panelId)
    .reduce((sum, c) => {
      const panel = SOLAR_PANELS.find((p) => p.id === c.panelId);
      return sum + (panel?.watts ?? 0);
    }, 0);

  // ─── SVG coordinate conversion ─────────────────────────────
  const screenToSvg = useCallback((clientX: number, clientY: number): Point => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }, [pan, zoom]);

  // ─── Component drag ─────────────────────────────────────────
  const handleComponentMouseDown = useCallback((e: React.MouseEvent, comp: PlacedComponent) => {
    if (tool !== "select" || comp.locked) return;
    e.stopPropagation();
    setSelectedId(comp.id);
    const pt = screenToSvg(e.clientX, e.clientY);
    setDragging({ id: comp.id, offsetX: pt.x - comp.x, offsetY: pt.y - comp.y });
  }, [tool, screenToSvg]);

  // ─── Canvas mouse handlers ─────────────────────────────────
  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (tool === "pan") {
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    } else if (tool === "select") {
      setSelectedId(null);
    }
  }, [tool, pan]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    if (dragging) {
      const pt = screenToSvg(e.clientX, e.clientY);
      let nx = pt.x - dragging.offsetX;
      let ny = pt.y - dragging.offsetY;
      if (gridSnap) {
        nx = snapToGrid(nx, GRID_SIZE);
        ny = snapToGrid(ny, GRID_SIZE);
      }
      setComponents((prev) =>
        prev.map((c) => (c.id === dragging.id ? { ...c, x: nx, y: ny } : c))
      );
    }
  }, [isPanning, panStart, dragging, screenToSvg, gridSnap]);

  const handleCanvasMouseUp = useCallback(() => {
    setDragging(null);
    setIsPanning(false);
  }, []);

  // ─── Zoom ──────────────────────────────────────────────────
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? 0.9 : 1.1; // multiplicative for smoother zoom
    setZoom((prevZoom) => {
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prevZoom * delta));
      const scale = newZoom / prevZoom;
      // Zoom toward mouse pointer
      setPan((prevPan) => ({
        x: mouseX - scale * (mouseX - prevPan.x),
        y: mouseY - scale * (mouseY - prevPan.y),
      }));
      return newZoom;
    });
  }, []);

  // ─── Add component from palette ────────────────────────────
  const addComponent = useCallback((item: PaletteItem) => {
    const newComp: PlacedComponent = {
      id: uid(),
      type: item.type,
      x: snapToGrid(roofWidthPx / 2 - item.defaultWidth / 2, GRID_SIZE),
      y: snapToGrid(roofHeightPx / 2 - item.defaultHeight / 2, GRID_SIZE),
      width: item.defaultWidth,
      height: item.defaultHeight,
      rotation: 0,
      label: item.label,
      specs: item.specs,
      locked: false,
      visible: true,
      panelId: item.panelId,
      inverterId: item.inverterId,
      brandImg: item.brandImg,
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedId(newComp.id);
    setTool("select");
  }, [roofWidthPx, roofHeightPx]);

  // ─── Actions ───────────────────────────────────────────────
  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    setComponents((prev) => prev.filter((c) => c.id !== selectedId));
    setSelectedId(null);
  }, [selectedId]);

  const rotateSelected = useCallback(() => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) =>
        c.id === selectedId ? { ...c, rotation: (c.rotation + 90) % 360 } : c
      )
    );
  }, [selectedId]);

  const duplicateSelected = useCallback(() => {
    if (!selectedComp) return;
    const dup: PlacedComponent = {
      ...selectedComp,
      id: uid(),
      x: selectedComp.x + 20,
      y: selectedComp.y + 20,
    };
    setComponents((prev) => [...prev, dup]);
    setSelectedId(dup.id);
  }, [selectedComp]);

  const toggleLockSelected = useCallback(() => {
    if (!selectedId) return;
    setComponents((prev) =>
      prev.map((c) => (c.id === selectedId ? { ...c, locked: !c.locked } : c))
    );
  }, [selectedId]);

  const clearAll = useCallback(() => {
    setComponents([]);
    setSelectedId(null);
  }, []);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // ─── Auto-fill panels ─────────────────────────────────────
  const autoFillPanels = useCallback(() => {
    const defaultPanel = paletteItems.find((p) => p.type === "panel");
    if (!defaultPanel) return;

    const margin = 30; // px margin from roof edge
    const gap = PANEL_GAP + (gridSnap ? GRID_SIZE : 4);
    const startX = margin;
    const startY = margin;
    const newComps: PlacedComponent[] = [];

    let y = startY;
    while (y + defaultPanel.defaultHeight < roofHeightPx - margin) {
      let x = startX;
      while (x + defaultPanel.defaultWidth < roofWidthPx - margin) {
        newComps.push({
          id: uid(),
          type: "panel",
          x: snapToGrid(x, gridSnap ? GRID_SIZE : 1),
          y: snapToGrid(y, gridSnap ? GRID_SIZE : 1),
          width: defaultPanel.defaultWidth,
          height: defaultPanel.defaultHeight,
          rotation: 0,
          label: defaultPanel.label,
          specs: defaultPanel.specs,
          locked: false,
          visible: true,
          panelId: defaultPanel.panelId,
        });
        x += defaultPanel.defaultWidth + gap;
      }
      y += defaultPanel.defaultHeight + gap;
    }

    setComponents((prev) => [...prev.filter((c) => c.type !== "panel"), ...newComps]);
  }, [paletteItems, roofWidthPx, roofHeightPx, gridSnap]);

  // ─── Keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Delete" || e.key === "Backspace") deleteSelected();
      if (e.key === "r") rotateSelected();
      if (e.key === "d" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); duplicateSelected(); }
      if (e.key === "g") setGridSnap((g) => !g);
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [deleteSelected, rotateSelected, duplicateSelected]);

  // ─── Export as PNG ─────────────────────────────────────────
  const exportPNG = useCallback(async () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const canvas = document.createElement("canvas");
    canvas.width = roofWidthPx * 2;
    canvas.height = roofHeightPx * 2;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = "#0a0f0a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const link = document.createElement("a");
      link.download = "solar-layout.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)));
  }, [roofWidthPx, roofHeightPx]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">Visual Roof Designer</h2>
          <p className="text-sm text-muted-foreground">Drag and drop solar components onto your roof layout</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="bg-secondary/50 border border-border rounded-lg px-3 py-1.5">
            <span className="text-muted-foreground">Panels:</span>{" "}
            <span className="font-semibold text-foreground">{panelCount}</span>
          </span>
          <span className="bg-primary/10 border border-primary/20 rounded-lg px-3 py-1.5">
            <span className="text-muted-foreground">Total:</span>{" "}
            <span className="font-semibold text-primary">{(totalWatts / 1000).toFixed(1)} kWp</span>
          </span>
        </div>
      </div>

      {/* Roof Config */}
      <div className="flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Roof Type</label>
          <select
            value={roof.type}
            onChange={(e) => setRoof({ ...roof, type: e.target.value as RoofType })}
            className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm text-foreground"
          >
            {Object.entries(ROOF_PRESETS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Width (m)</label>
          <input
            type="number" min={3} max={30} step={0.5}
            value={roof.widthM}
            onChange={(e) => setRoof({ ...roof, widthM: +e.target.value })}
            className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm text-foreground w-20"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Height (m)</label>
          <input
            type="number" min={2} max={20} step={0.5}
            value={roof.heightM}
            onChange={(e) => setRoof({ ...roof, heightM: +e.target.value })}
            className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm text-foreground w-20"
          />
        </div>
        <button
          onClick={autoFillPanels}
          className="flex items-center gap-1.5 bg-primary/10 border border-primary/20 text-primary rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-primary/20 transition-colors"
        >
          <Grid3X3 className="w-3.5 h-3.5" /> Auto-Fill Panels
        </button>
        <button
          onClick={clearAll}
          className="flex items-center gap-1.5 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-destructive/20 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 bg-secondary/30 border border-border rounded-xl p-1.5">
        {/* Tool modes */}
        <ToolButton icon={MousePointer2} label="Select" active={tool === "select"} onClick={() => setTool("select")} />
        <ToolButton icon={Hand} label="Pan" active={tool === "pan"} onClick={() => setTool("pan")} />
        <div className="w-px h-6 bg-border mx-1" />

        {/* Zoom */}
        <ToolButton icon={ZoomOut} label="Zoom Out" onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - 0.1))} />
        <span className="text-xs text-muted-foreground font-mono w-12 text-center">{(zoom * 100).toFixed(0)}%</span>
        <ToolButton icon={ZoomIn} label="Zoom In" onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + 0.1))} />
        <ToolButton icon={Maximize2} label="Reset" onClick={resetView} />
        <div className="w-px h-6 bg-border mx-1" />

        {/* Grid */}
        <ToolButton icon={Grid3X3} label="Grid" active={showGrid} onClick={() => setShowGrid((g) => !g)} />
        <ToolButton icon={showGrid ? Eye : EyeOff} label="Snap" active={gridSnap} onClick={() => setGridSnap((g) => !g)} />
        <div className="w-px h-6 bg-border mx-1" />

        {/* Selection actions */}
        <ToolButton icon={RotateCcw} label="Rotate" onClick={rotateSelected} disabled={!selectedId} />
        <ToolButton icon={Copy} label="Duplicate" onClick={duplicateSelected} disabled={!selectedId} />
        <ToolButton icon={selectedComp?.locked ? Unlock : Lock} label="Lock" onClick={toggleLockSelected} disabled={!selectedId} />
        <ToolButton icon={Trash2} label="Delete" onClick={deleteSelected} disabled={!selectedId} />
        <div className="w-px h-6 bg-border mx-1" />

        <ToolButton icon={Download} label="Export PNG" onClick={exportPNG} />

        <div className="ml-auto flex items-center gap-1.5">
          <ToolButton icon={Layers} label="Palette" active={showPalette} onClick={() => setShowPalette((p) => !p)} />
        </div>
      </div>

      {/* Canvas + Palette */}
      <div className="flex gap-4">
        {/* Palette */}
        {showPalette && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="w-56 shrink-0 max-h-[500px] overflow-y-auto pr-1"
          >
            {/* Group by type */}
            {(["panel", "inverter", "battery", "junction-box", "conduit"] as const).map((type) => {
              const items = paletteItems.filter((p) => p.type === type);
              if (items.length === 0) return null;
              const sectionLabels: Record<string, string> = {
                panel: "☀️ Solar Panels",
                inverter: "⚡ Inverters",
                battery: "🔋 Batteries",
                "junction-box": "📦 Junction Boxes",
                conduit: "🔌 Conduits",
              };
              return (
                <div key={type} className="mb-3">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 sticky top-0 bg-card/90 backdrop-blur-sm py-1 z-10">
                    {sectionLabels[type]}
                  </p>
                  <div className="space-y-1">
                    {items.map((item, i) => (
                      <button
                        key={i}
                        onClick={() => addComponent(item)}
                        className="w-full text-left flex items-center gap-2 p-2 rounded-lg border border-border bg-card hover:border-primary/30 hover:bg-primary/5 transition-all group"
                      >
                        <div className="w-9 h-9 rounded-md bg-secondary overflow-hidden flex items-center justify-center group-hover:ring-1 group-hover:ring-primary/30 transition-all shrink-0">
                          {item.brandImg || COMPONENT_IMAGES[item.type] ? (
                            <img
                              src={item.brandImg || COMPONENT_IMAGES[item.type]}
                              alt={item.label}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <item.icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-foreground truncate">{item.label}</p>
                          {item.specs && <p className="text-[9px] text-muted-foreground truncate">{item.specs}</p>}
                        </div>
                        <Plus className="w-3 h-3 text-muted-foreground ml-auto opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}

        {/* Canvas */}
        <div
          ref={containerRef}
          className="flex-1 bg-secondary/20 border border-border rounded-xl overflow-hidden relative"
          style={{ height: "500px", cursor: tool === "pan" ? (isPanning ? "grabbing" : "grab") : "default" }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={handleCanvasMouseUp}
          onWheel={handleWheel}
        >
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            viewBox={`0 0 ${roofWidthPx + 60} ${roofHeightPx + 60}`}
            style={{
              transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
              transformOrigin: "0 0",
            }}
          >
            <defs>
              <RoofPattern type={roof.type} />
              {/* Grid pattern */}
              <pattern id="gridPattern" x="0" y="0" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
                <path d={`M ${GRID_SIZE} 0 L 0 0 0 ${GRID_SIZE}`} fill="none" stroke="hsl(160 6% 20%)" strokeWidth="0.5" opacity="0.4" />
              </pattern>
            </defs>

            {/* Background */}
            <rect width={roofWidthPx + 60} height={roofHeightPx + 60} fill="hsl(160 10% 5%)" />

            {/* Roof area */}
            <g transform="translate(30, 30)">
              {/* Roof body */}
              <rect width={roofWidthPx} height={roofHeightPx} fill="url(#roofPattern)" rx={4} />
              <rect width={roofWidthPx} height={roofHeightPx} fill="none" stroke="hsl(160 6% 25%)" strokeWidth={2} rx={4} />

              {/* Grid overlay */}
              {showGrid && (
                <rect width={roofWidthPx} height={roofHeightPx} fill="url(#gridPattern)" rx={4} opacity={0.6} />
              )}

              {/* Dimension labels */}
              <text x={roofWidthPx / 2} y={-10} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={11} fontFamily="Inter, sans-serif">
                {roof.widthM}m
              </text>
              <text x={-10} y={roofHeightPx / 2} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={11} fontFamily="Inter, sans-serif" transform={`rotate(-90, -10, ${roofHeightPx / 2})`}>
                {roof.heightM}m
              </text>

              {/* Scale bar */}
              <g transform={`translate(${roofWidthPx - 110}, ${roofHeightPx + 15})`}>
                <line x1={0} y1={0} x2={PIXELS_PER_METER} y2={0} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                <line x1={0} y1={-3} x2={0} y2={3} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                <line x1={PIXELS_PER_METER} y1={-3} x2={PIXELS_PER_METER} y2={3} stroke="hsl(160 5% 50%)" strokeWidth={1.5} />
                <text x={PIXELS_PER_METER / 2} y={12} textAnchor="middle" fill="hsl(160 5% 50%)" fontSize={9} fontFamily="Inter, sans-serif">1 meter</text>
              </g>

              {/* Components */}
              {components.map((comp) => (
                <ComponentShape
                  key={comp.id}
                  comp={comp}
                  selected={comp.id === selectedId}
                  onMouseDown={(e) => handleComponentMouseDown(e, comp)}
                  onDoubleClick={() => toggleLockSelected()}
                />
              ))}
            </g>

            {/* Compass */}
            <g transform={`translate(${roofWidthPx + 30}, 50)`}>
              <circle r={15} fill="none" stroke="hsl(160 6% 25%)" strokeWidth={1} />
              <text x={0} y={-5} textAnchor="middle" fill="hsl(142 72% 50%)" fontSize={10} fontWeight="bold" fontFamily="Inter, sans-serif">N</text>
              <polygon points="0,-12 -3,-5 3,-5" fill="hsl(142 72% 50%)" opacity={0.7} />
            </g>
          </svg>

          {/* Selection info overlay */}
          {selectedComp && (
            <div className="absolute bottom-3 left-3 bg-card/90 backdrop-blur-sm border border-border rounded-lg p-2.5 text-xs space-y-0.5">
              <p className="font-semibold text-foreground">{selectedComp.label}</p>
              {selectedComp.specs && <p className="text-muted-foreground">{selectedComp.specs}</p>}
              <p className="text-muted-foreground">
                Position: ({(selectedComp.x / PIXELS_PER_METER).toFixed(1)}m, {(selectedComp.y / PIXELS_PER_METER).toFixed(1)}m) | Rotation: {selectedComp.rotation}°
              </p>
            </div>
          )}

          {/* Keyboard shortcuts hint */}
          <div className="absolute top-3 right-3 text-[10px] text-muted-foreground/50 space-y-0.5 select-none">
            <p>Del — Delete | R — Rotate</p>
            <p>Ctrl+D — Duplicate | G — Toggle Grid</p>
            <p>Scroll — Zoom | Esc — Deselect</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Toolbar Button ─────────────────────────────────────────────
const ToolButton = ({
  icon: Icon, label, active, disabled, onClick,
}: {
  icon: typeof Sun; label: string; active?: boolean; disabled?: boolean; onClick?: () => void;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={label}
    className={`p-1.5 rounded-lg transition-all ${
      active ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
    } ${disabled ? "opacity-30 cursor-not-allowed" : ""}`}
  >
    <Icon className="w-4 h-4" />
  </button>
);

export default VisualDesigner;
