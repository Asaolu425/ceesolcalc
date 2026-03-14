import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Zap, BookOpen } from "lucide-react";
import {
  Appliance,
  APPLIANCE_PRESETS,
  applianceEnergy,
  totalDailyEnergy,
  totalRunningLoad,
  generateId,
} from "@/lib/solar-calculations";

interface Props {
  appliances: Appliance[];
  setAppliances: (a: Appliance[]) => void;
}

const LoadSizing = ({ appliances, setAppliances }: Props) => {
  const [showPresets, setShowPresets] = useState(false);

  const addAppliance = () => {
    setAppliances([
      ...appliances,
      { id: generateId(), name: "", quantity: 1, watts: 0, hoursPerDay: 1 },
    ]);
  };

  const addPreset = (preset: Omit<Appliance, "id">) => {
    setAppliances([...appliances, { ...preset, id: generateId() }]);
    setShowPresets(false);
  };

  const remove = (id: string) => {
    setAppliances(appliances.filter((a) => a.id !== id));
  };

  const update = (id: string, field: keyof Appliance, value: string | number) => {
    setAppliances(
      appliances.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  const dailyWh = totalDailyEnergy(appliances);
  const loadW = totalRunningLoad(appliances);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-semibold text-foreground flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" /> Appliance Load Sizing
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => setShowPresets(!showPresets)}
            className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors px-3 py-1.5 border border-primary/20 rounded-lg"
          >
            <BookOpen className="w-4 h-4" /> Presets
          </button>
          <button
            onClick={addAppliance}
            className="flex items-center gap-1.5 bg-gradient-solar text-primary-foreground text-sm font-medium px-3 py-1.5 rounded-lg hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </div>

      {/* Presets panel */}
      {showPresets && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-muted/50 border border-border rounded-xl p-4"
        >
          <p className="text-sm font-medium text-foreground mb-3">Quick Add Appliances</p>
          <div className="flex flex-wrap gap-2">
            {APPLIANCE_PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => addPreset(p)}
                className="text-xs bg-card border border-border rounded-lg px-3 py-1.5 text-foreground hover:border-primary/40 transition-colors"
              >
                {p.name} ({p.watts}W)
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Appliance list */}
      {appliances.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>No appliances added yet.</p>
          <p className="text-sm">Use presets or add manually to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Header row (desktop) */}
          <div className="hidden md:grid grid-cols-[1fr_80px_100px_100px_100px_40px] gap-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
            <span>Appliance</span>
            <span>Qty</span>
            <span>Watts</span>
            <span>Hrs/Day</span>
            <span>Wh/Day</span>
            <span></span>
          </div>

          {appliances.map((a) => (
            <div
              key={a.id}
              className="bg-card border border-border rounded-xl p-4 md:p-3"
            >
              {/* Mobile layout */}
              <div className="md:hidden space-y-3">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={a.name}
                    onChange={(e) => update(a.id, "name", e.target.value)}
                    placeholder="Appliance name"
                    maxLength={50}
                    className="font-medium text-foreground bg-transparent border-b border-border focus:border-primary outline-none w-full mr-2 pb-1"
                  />
                  <button onClick={() => remove(a.id)} className="text-destructive hover:text-destructive/80 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground">Qty</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={a.quantity}
                      onChange={(e) => update(a.id, "quantity", Math.max(1, Math.min(100, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Watts</label>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={a.watts}
                      onChange={(e) => update(a.id, "watts", Math.max(0, Math.min(50000, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Hrs/Day</label>
                    <input
                      type="number"
                      min={0}
                      max={24}
                      step={0.5}
                      value={a.hoursPerDay}
                      onChange={(e) => update(a.id, "hoursPerDay", Math.max(0, Math.min(24, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5"
                    />
                  </div>
                </div>
                <div className="text-right text-sm font-semibold text-primary">
                  {applianceEnergy(a).toLocaleString()} Wh/day
                </div>
              </div>

              {/* Desktop layout */}
              <div className="hidden md:grid grid-cols-[1fr_80px_100px_100px_100px_40px] gap-3 items-center">
                <input
                  type="text"
                  value={a.name}
                  onChange={(e) => update(a.id, "name", e.target.value)}
                  placeholder="Appliance name"
                  maxLength={50}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={a.quantity}
                  onChange={(e) => update(a.id, "quantity", Math.max(1, Math.min(100, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={50000}
                  value={a.watts}
                  onChange={(e) => update(a.id, "watts", Math.max(0, Math.min(50000, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={24}
                  step={0.5}
                  value={a.hoursPerDay}
                  onChange={(e) => update(a.id, "hoursPerDay", Math.max(0, Math.min(24, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm"
                />
                <span className="text-sm font-semibold text-primary text-center">
                  {applianceEnergy(a).toLocaleString()}
                </span>
                <button onClick={() => remove(a.id)} className="text-destructive hover:text-destructive/80">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {appliances.length > 0 && (
        <div className="bg-muted/50 border border-border rounded-xl p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Running Load</p>
              <p className="font-display text-2xl font-bold text-foreground">{loadW.toLocaleString()} W</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Daily Energy</p>
              <p className="font-display text-2xl font-bold text-foreground">{dailyWh.toLocaleString()} Wh</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Daily (kWh)</p>
              <p className="font-display text-2xl font-bold text-primary">{(dailyWh / 1000).toFixed(1)} kWh</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoadSizing;
