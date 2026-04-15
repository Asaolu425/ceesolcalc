import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Zap, BookOpen, ChevronDown, Camera, Search, Loader2, Globe, CheckCircle2 } from "lucide-react";
import AIApplianceScanner from "./AIApplianceScanner";
import {
  Appliance,
  APPLIANCE_PRESETS,
  applianceEnergy,
  totalDailyEnergy,
  totalRunningLoad,
  generateId,
} from "@/lib/solar-calculations";
import { useToast } from "@/hooks/use-toast";

interface WattageResult {
  name: string;
  brand: string;
  watts: number;
  confidence: "high" | "medium" | "low";
  hours_per_day: number;
  notes: string;
}

interface Props {
  appliances: Appliance[];
  setAppliances: (a: Appliance[]) => void;
}

// Extended appliance library with categories
const APPLIANCE_LIBRARY = [
  { category: "💡 Lighting", items: [
    { name: "LED Bulb (9W)", watts: 9, hoursPerDay: 6 },
    { name: "LED Bulb (15W)", watts: 15, hoursPerDay: 5 },
    { name: "Fluorescent Tube", watts: 36, hoursPerDay: 6 },
    { name: "Energy Saving Bulb", watts: 20, hoursPerDay: 6 },
    { name: "Outdoor Security Light", watts: 30, hoursPerDay: 10 },
  ]},
  { category: "❄️ Cooling", items: [
    { name: "Standing Fan", watts: 65, hoursPerDay: 8 },
    { name: "Ceiling Fan", watts: 75, hoursPerDay: 8 },
    { name: "Table Fan", watts: 45, hoursPerDay: 6 },
    { name: "Air Conditioner (1HP)", watts: 1000, hoursPerDay: 6 },
    { name: "Air Conditioner (1.5HP)", watts: 1200, hoursPerDay: 6 },
    { name: "Air Conditioner (2HP)", watts: 1800, hoursPerDay: 5 },
  ]},
  { category: "📺 Entertainment", items: [
    { name: "LED Television (32\")", watts: 60, hoursPerDay: 5 },
    { name: "LED Television (43\")", watts: 80, hoursPerDay: 5 },
    { name: "LED Television (55\")", watts: 120, hoursPerDay: 4 },
    { name: "DSTV Decoder", watts: 30, hoursPerDay: 5 },
    { name: "Sound System", watts: 100, hoursPerDay: 3 },
    { name: "Gaming Console", watts: 150, hoursPerDay: 3 },
  ]},
  { category: "🍳 Kitchen", items: [
    { name: "Refrigerator (Small)", watts: 100, hoursPerDay: 24 },
    { name: "Refrigerator (Double Door)", watts: 200, hoursPerDay: 24 },
    { name: "Deep Freezer", watts: 200, hoursPerDay: 24 },
    { name: "Microwave Oven", watts: 1000, hoursPerDay: 0.5 },
    { name: "Electric Kettle", watts: 1500, hoursPerDay: 0.3 },
    { name: "Blender", watts: 350, hoursPerDay: 0.2 },
    { name: "Toaster", watts: 800, hoursPerDay: 0.2 },
    { name: "Rice Cooker", watts: 500, hoursPerDay: 1 },
  ]},
  { category: "💻 Office", items: [
    { name: "Laptop", watts: 60, hoursPerDay: 6 },
    { name: "Desktop Computer", watts: 200, hoursPerDay: 8 },
    { name: "Printer", watts: 50, hoursPerDay: 1 },
    { name: "WiFi Router", watts: 10, hoursPerDay: 24 },
    { name: "Phone Charger", watts: 10, hoursPerDay: 3 },
  ]},
  { category: "🏠 Household", items: [
    { name: "Washing Machine", watts: 500, hoursPerDay: 1 },
    { name: "Electric Iron", watts: 1000, hoursPerDay: 0.5 },
    { name: "Water Pump (0.5HP)", watts: 370, hoursPerDay: 2 },
    { name: "Water Pump (1HP)", watts: 750, hoursPerDay: 2 },
    { name: "Water Heater", watts: 2000, hoursPerDay: 1 },
    { name: "Vacuum Cleaner", watts: 800, hoursPerDay: 0.5 },
    { name: "Security Camera", watts: 15, hoursPerDay: 24 },
    { name: "Gate Motor", watts: 200, hoursPerDay: 0.5 },
  ]},
];

const LoadSizing = ({ appliances, setAppliances }: Props) => {
  const [showPresets, setShowPresets] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<WattageResult[]>([]);
  const { toast } = useToast();

  const handleAISearch = useCallback(async () => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      const resp = await fetch(`${supabaseUrl}/functions/v1/search-appliance-wattage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${anonKey}`,
        },
        body: JSON.stringify({ query: searchQuery.trim() }),
      });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Search failed" }));
        throw new Error(err.error || `Error ${resp.status}`);
      }
      const data = await resp.json();
      setSearchResults(data.results || []);
      if (!data.results?.length) {
        toast({ title: "No results found", description: "Try a different search term.", variant: "destructive" });
      }
    } catch (err: any) {
      console.error("AI search error:", err);
      toast({ title: "Search failed", description: err.message, variant: "destructive" });
    } finally {
      setSearching(false);
    }
  }, [searchQuery, toast]);

  const handleScannerAdd = (newAppliances: Appliance[]) => {
    setAppliances([...appliances, ...newAppliances]);
  };

  const addAppliance = () => {
    setAppliances([
      ...appliances,
      { id: generateId(), name: "", quantity: 1, watts: 0, hoursPerDay: 1 },
    ]);
  };

  const addPreset = (preset: Omit<Appliance, "id">) => {
    setAppliances([...appliances, { ...preset, id: generateId() }]);
  };

  const addFromLibrary = (item: { name: string; watts: number; hoursPerDay: number }) => {
    setAppliances([...appliances, { id: generateId(), name: item.name, quantity: 1, watts: item.watts, hoursPerDay: item.hoursPerDay }]);
  };

  const remove = (id: string) => {
    setAppliances(appliances.filter((a) => a.id !== id));
  };

  const update = (id: string, field: keyof Appliance, value: string | number) => {
    setAppliances(
      appliances.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  const selectPresetForRow = (id: string, presetName: string) => {
    const all = APPLIANCE_LIBRARY.flatMap(c => c.items);
    const found = all.find(i => i.name === presetName);
    if (found) {
      setAppliances(appliances.map(a => a.id === id ? { ...a, name: found.name, watts: found.watts, hoursPerDay: found.hoursPerDay } : a));
    }
  };

  const dailyWh = totalDailyEnergy(appliances);
  const loadW = totalRunningLoad(appliances);

  const allLibraryItems = APPLIANCE_LIBRARY.flatMap(c => c.items);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h3 className="font-display text-lg sm:text-xl font-semibold text-foreground flex items-center gap-2">
          <Zap className="w-5 h-5 text-primary" /> Appliance Load Sizing
        </h3>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button
            onClick={() => { setShowScanner(true); setShowLibrary(false); setShowPresets(false); setShowSearch(false); }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-primary-foreground bg-gradient-solar hover:opacity-90 transition-opacity px-2.5 sm:px-3 py-1.5 rounded-lg"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> AI Scan
          </button>
          <button
            onClick={() => { setShowSearch(!showSearch); setShowLibrary(false); setShowPresets(false); setSearchResults([]); setSearchQuery(""); }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-primary-foreground bg-gradient-to-r from-blue-600 to-cyan-500 hover:opacity-90 transition-opacity px-2.5 sm:px-3 py-1.5 rounded-lg"
          >
            <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> AI Search
          </button>
          <button
            onClick={() => { setShowLibrary(!showLibrary); setShowPresets(false); setShowSearch(false); }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-accent hover:text-accent/80 transition-colors px-2.5 sm:px-3 py-1.5 border border-accent/20 rounded-lg"
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Library
          </button>
          <button
            onClick={() => { setShowPresets(!showPresets); setShowLibrary(false); setShowSearch(false); }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-primary hover:text-primary/80 transition-colors px-2.5 sm:px-3 py-1.5 border border-primary/20 rounded-lg"
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Quick Add
          </button>
          <button
            onClick={addAppliance}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2.5 sm:px-3 py-1.5 border border-border rounded-lg"
          >
            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Manual
          </button>
        </div>
      </div>

      {/* AI Wattage Search */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-gradient-to-br from-blue-500/5 to-cyan-500/5 border border-blue-500/20 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center gap-2 mb-1">
              <Globe className="w-4 h-4 text-blue-400" />
              <p className="text-sm font-medium text-foreground">AI Wattage Search</p>
              <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full px-2 py-0.5">AI-Powered</span>
            </div>
            <p className="text-xs text-muted-foreground">Type an appliance name, brand, or model to find its wattage (e.g. "LG 32 inch TV", "Samsung 1.5HP AC")</p>
            <form onSubmit={(e) => { e.preventDefault(); handleAISearch(); }} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. LG 32 inches TV watts"
                className="flex-1 px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
              <button
                type="submit"
                disabled={searching || searchQuery.trim().length < 2}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 text-white font-medium text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Search
              </button>
            </form>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-muted-foreground">Results — tap to add:</p>
                {searchResults.map((r, i) => {
                  const confColors = {
                    high: "border-green-500/30 bg-green-500/5",
                    medium: "border-yellow-500/30 bg-yellow-500/5",
                    low: "border-orange-500/30 bg-orange-500/5",
                  };
                  return (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => {
                        setAppliances([...appliances, {
                          id: generateId(),
                          name: r.name,
                          quantity: 1,
                          watts: r.watts,
                          hoursPerDay: r.hours_per_day,
                        }]);
                        toast({ title: `Added ${r.name}`, description: `${r.watts}W · ${r.hours_per_day} hrs/day` });
                      }}
                      className={`w-full text-left border rounded-lg p-3 hover:border-primary/50 transition-all ${confColors[r.confidence]}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-foreground">{r.name}</span>
                            <span className={`text-[10px] font-medium rounded-full px-2 py-0.5 ${
                              r.confidence === "high" ? "bg-green-500/10 text-green-500" :
                              r.confidence === "medium" ? "bg-yellow-500/10 text-yellow-500" :
                              "bg-orange-500/10 text-orange-500"
                            }`}>
                              {r.confidence === "high" ? "✓ High" : r.confidence === "medium" ? "~ Medium" : "? Low"} confidence
                            </span>
                          </div>
                          {r.notes && <p className="text-xs text-muted-foreground mt-1">{r.notes}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-primary text-lg">{r.watts}W</p>
                          <p className="text-[10px] text-muted-foreground">{r.hours_per_day} hrs/day</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 mt-1.5 text-[10px] text-primary">
                        <Plus className="w-3 h-3" /> Tap to add
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}

            {searching && (
              <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" /> Searching AI knowledge base...
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Appliance Library */}
      {showLibrary && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-muted/50 border border-border rounded-xl p-4 max-h-80 overflow-y-auto"
        >
          <p className="text-sm font-medium text-foreground mb-3">📚 Select Appliance from Library</p>
          <div className="space-y-2">
            {APPLIANCE_LIBRARY.map((cat) => (
              <div key={cat.category}>
                <button
                  onClick={() => setExpandedCategory(expandedCategory === cat.category ? null : cat.category)}
                  className="w-full flex items-center justify-between text-sm font-medium text-foreground py-2 px-3 rounded-lg hover:bg-secondary/50 transition-colors"
                >
                  <span>{cat.category}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedCategory === cat.category ? "rotate-180" : ""}`} />
                </button>
                {expandedCategory === cat.category && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-1.5 pl-3 pb-2">
                    {cat.items.map((item) => (
                      <button
                        key={item.name}
                        onClick={() => addFromLibrary(item)}
                        className="text-left text-xs bg-card border border-border rounded-lg px-3 py-2 text-foreground hover:border-primary/40 transition-colors"
                      >
                        <p className="font-medium truncate">{item.name}</p>
                        <p className="text-muted-foreground">{item.watts}W · {item.hoursPerDay}hrs</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Quick presets */}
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
          <p className="text-sm">Use the Appliance Library or add manually to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Header row (desktop) */}
          <div className="hidden md:grid grid-cols-[1fr_1fr_80px_100px_100px_100px_40px] gap-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
            <span>Appliance</span>
            <span>Or Select</span>
            <span>Qty</span>
            <span>Watts</span>
            <span>Hrs/Day</span>
            <span>Wh/Day</span>
            <span></span>
          </div>

          {appliances.map((a) => (
            <div key={a.id} className="bg-card border border-border rounded-xl p-4 md:p-3">
              {/* Mobile layout */}
              <div className="md:hidden space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={a.name}
                    onChange={(e) => update(a.id, "name", e.target.value)}
                    placeholder="Type or select below"
                    maxLength={50}
                    className="font-medium text-foreground bg-transparent border-b border-border focus:border-primary outline-none flex-1 pb-1"
                  />
                  <button onClick={() => remove(a.id)} className="text-destructive hover:text-destructive/80 shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <select
                  value=""
                  onChange={(e) => { if (e.target.value) selectPresetForRow(a.id, e.target.value); }}
                  className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-xs"
                >
                  <option value="">Select from library...</option>
                  {APPLIANCE_LIBRARY.map(cat => (
                    <optgroup key={cat.category} label={cat.category}>
                      {cat.items.map(item => (
                        <option key={item.name} value={item.name}>{item.name} ({item.watts}W)</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground">Qty</label>
                    <input type="number" min={1} max={100} value={a.quantity}
                      onChange={(e) => update(a.id, "quantity", Math.max(1, Math.min(100, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Watts</label>
                    <input type="number" min={0} max={50000} value={a.watts}
                      onChange={(e) => update(a.id, "watts", Math.max(0, Math.min(50000, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5" />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Hrs/Day</label>
                    <input type="number" min={0} max={24} step={0.5} value={a.hoursPerDay}
                      onChange={(e) => update(a.id, "hoursPerDay", Math.max(0, Math.min(24, Number(e.target.value))))}
                      className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm mt-0.5" />
                  </div>
                </div>
                <div className="text-right text-sm font-semibold text-primary">
                  {applianceEnergy(a).toLocaleString()} Wh/day
                </div>
              </div>

              {/* Desktop layout */}
              <div className="hidden md:grid grid-cols-[1fr_1fr_80px_100px_100px_100px_40px] gap-3 items-center">
                <input type="text" value={a.name}
                  onChange={(e) => update(a.id, "name", e.target.value)}
                  placeholder="Appliance name"
                  maxLength={50}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm" />
                <select value="" onChange={(e) => { if (e.target.value) selectPresetForRow(a.id, e.target.value); }}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-xs">
                  <option value="">Select...</option>
                  {allLibraryItems.map(item => (
                    <option key={item.name} value={item.name}>{item.name} ({item.watts}W)</option>
                  ))}
                </select>
                <input type="number" min={1} max={100} value={a.quantity}
                  onChange={(e) => update(a.id, "quantity", Math.max(1, Math.min(100, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm" />
                <input type="number" min={0} max={50000} value={a.watts}
                  onChange={(e) => update(a.id, "watts", Math.max(0, Math.min(50000, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm" />
                <input type="number" min={0} max={24} step={0.5} value={a.hoursPerDay}
                  onChange={(e) => update(a.id, "hoursPerDay", Math.max(0, Math.min(24, Number(e.target.value))))}
                  className="px-2 py-1.5 rounded-md border border-border bg-background text-foreground text-sm" />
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

      {/* AI Scanner Modal */}
      {showScanner && (
        <AIApplianceScanner
          onAddAppliances={handleScannerAdd}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};

export default LoadSizing;
