import { useState } from "react";
import { Appliance, SystemConfig, totalRunningLoad, totalSurgeLoad, hasMotorLoads, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, batteryStorageKwh, backupTime, solarSizeRequired, panelsRequired, solarDailyProduction, solarRechargeTime, getSystemWarnings, generateHourlyConsumption, generateMonthlyConsumption } from "@/lib/solar-calculations";
import { SOLAR_PANELS, INVERTERS, BATTERIES, autoMatchSystem } from "@/lib/solar-equipment";
import { AlertTriangle, AlertCircle, CheckCircle2, Cpu, Battery, Sun, Zap, Download, FileText, Fuel, TrendingUp, Clock, FileDown } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, AreaChart, Area, CartesianGrid } from "recharts";
import html2canvas from "html2canvas";
import { useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import QuoteForm from "./QuoteForm";
import { exportFullPDF, capture3DCanvas } from "@/lib/pdf-export";

interface Props {
  appliances: Appliance[];
  config: SystemConfig;
  threeDImageDataUrl?: string | null;
}

const CHART_COLORS = [
  "hsl(142, 72%, 50%)", "hsl(172, 66%, 50%)", "hsl(200, 70%, 50%)",
  "hsl(80, 60%, 45%)", "hsl(260, 50%, 55%)", "hsl(30, 70%, 50%)",
  "hsl(330, 55%, 50%)", "hsl(50, 80%, 50%)",
];

const chartTooltipStyle = {
  borderRadius: 8, fontSize: 12,
  background: "hsl(160 8% 10%)", border: "1px solid hsl(160 6% 18%)", color: "hsl(0 0% 90%)",
};
const axisTick = { fontSize: 11, fill: "hsl(160 5% 50%)" };

// Use real prices from equipment catalog
function estimatePanelPrice(watts: number, tier: string): number {
  const match = SOLAR_PANELS.find(p => p.tier === tier && p.watts === watts);
  if (match) return match.priceNaira;
  // Fallback to closest tier match
  const tierPanels = SOLAR_PANELS.filter(p => p.tier === tier);
  if (tierPanels.length) return tierPanels[0].priceNaira;
  return 140_000;
}

function estimateInverterPrice(kva: number, tier: string): number {
  const match = INVERTERS.find(i => i.tier === tier && i.ratedKva >= kva);
  if (match) return match.priceNaira;
  const tierInvs = INVERTERS.filter(i => i.tier === tier).sort((a, b) => b.ratedKva - a.ratedKva);
  if (tierInvs.length) return tierInvs[0].priceNaira;
  return 530_000;
}

function estimateBatteryPrice(bat: typeof BATTERIES[0]): number {
  return bat.priceNaira;
}

// Format Naira
const naira = (n: number) => `₦${n.toLocaleString()}`;

const Dashboard = ({ appliances, config, threeDImageDataUrl }: Props) => {
  const dashRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [showQuote, setShowQuote] = useState(false);

  const load = totalRunningLoad(appliances);
  const daily = totalDailyEnergy(appliances);
  const dailyKwh = daily / 1000;
  const invW = recommendedInverterW(appliances);
  const invKva = inverterKva(invW);
  const batWh = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
  const batKwh = batteryStorageKwh(batAh, config.voltage);
  const solarW = solarSizeRequired(daily, config.peakSunHours, batWh);
  const numPanels = panelsRequired(solarW, config.panelWattage);
  const actualSolarW = numPanels * config.panelWattage;
  const solarProd = solarDailyProduction(actualSolarW, config.peakSunHours);
  const rechargeH = solarRechargeTime(batWh, actualSolarW);
  const backupH = backupTime(batAh, config.voltage, config.batteryType, load);
  const warnings = getSystemWarnings(appliances, config);

  // Backup time formatted
  const backupHours = Math.floor(backupH);
  const backupMinutes = Math.round((backupH % 1) * 60);

  // ─── Cost Estimator (uses same autoMatchSystem as Equipment tab) ───
  const recommendations = autoMatchSystem(load, daily, config.backupHours, config.peakSunHours);
  // Pick the mid-range recommendation, fallback to first available
  const bestRec = recommendations.find(r => r.tier === "Mid-Range") || recommendations[0];

  const matchedPanel = bestRec?.panel || SOLAR_PANELS.find(p => p.watts === config.panelWattage) || SOLAR_PANELS[4];
  const matchedInverter = bestRec?.inverter || INVERTERS[5];
  const matchedBattery = bestRec?.battery || BATTERIES[5];

  const panelUnitPrice = matchedPanel.priceNaira;
  const panelsCost = panelUnitPrice * numPanels;
  const inverterCost = matchedInverter.priceNaira;
  const batteryUnits = bestRec?.batteryCount || Math.max(1, Math.ceil(batAh / (matchedBattery.capacityAh || 200)));
  const batteryUnitPrice = matchedBattery.priceNaira;
  const batteryCost = batteryUnitPrice * batteryUnits;
  const accessoriesCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.08);
  const installationCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.12);
  const totalCost = panelsCost + inverterCost + batteryCost + accessoriesCost + installationCost;

  // ─── Savings Calculator ────────────────────────────────────
  const dieselLitersPerKwh = 0.4;
  const dieselPricePerLiter = 1200;
  const monthlyKwh = dailyKwh * 30;
  const monthlyFuelCost = monthlyKwh * dieselLitersPerKwh * dieselPricePerLiter;
  const monthlySolarCost = 0;
  const monthlySavings = monthlyFuelCost - monthlySolarCost;
  const roiMonths = monthlySavings > 0 ? Math.ceil(totalCost / monthlySavings) : 0;
  const roiYears = (roiMonths / 12).toFixed(1);

  // Chart data
  const energyBreakdown = appliances
    .filter(a => a.watts > 0 && a.hoursPerDay > 0)
    .map(a => ({ name: a.name || "Unnamed", value: a.quantity * a.watts * a.hoursPerDay }))
    .sort((a, b) => b.value - a.value).slice(0, 8);

  const hourlyData = generateHourlyConsumption(appliances);
  const monthlyData = generateMonthlyConsumption(dailyKwh);

  const hourlyWithSolar = hourlyData.map((h, i) => {
    let solarFactor = 0;
    if (i >= 6 && i <= 18) solarFactor = Math.sin(((i - 6) / 12) * Math.PI);
    return { ...h, solar: Math.round((actualSolarW * solarFactor * config.peakSunHours) / 12) };
  });

  const handleExport = async () => {
    if (!dashRef.current) return;
    try {
      const canvas = await html2canvas(dashRef.current, { backgroundColor: "#0a1210", scale: 2 });
      const link = document.createElement("a");
      link.download = "ceesol-solar-design.png";
      link.href = canvas.toDataURL();
      link.click();
      toast({ title: "Exported!", description: "System design saved as image." });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  const handlePDFExport = async () => {
    try {
      toast({ title: "Generating PDF...", description: "Please wait." });
      // Try live capture first, fall back to stored snapshot
      const liveCapture = capture3DCanvas();
      await exportFullPDF({ appliances, config, threeDImageDataUrl: liveCapture || threeDImageDataUrl });
      toast({ title: "PDF Downloaded!", description: "Your solar report has been saved." });
    } catch {
      toast({ title: "PDF export failed", variant: "destructive" });
    }
  };

  if (appliances.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <Zap className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">Add appliances first</p>
        <p className="text-sm">Go to the Load Sizing tab to add your appliances.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h3 className="font-display text-lg sm:text-xl font-semibold text-foreground">CeeSol System Dashboard</h3>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button onClick={handlePDFExport}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-accent hover:text-accent/80 px-2.5 sm:px-3 py-1.5 border border-accent/20 rounded-lg">
            <FileDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> <span className="hidden xs:inline">PDF</span> Report
          </button>
          <button onClick={handleExport}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-primary hover:text-primary/80 px-2.5 sm:px-3 py-1.5 border border-primary/20 rounded-lg">
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Export
          </button>
          <button onClick={() => setShowQuote(true)}
            className="flex items-center gap-1.5 bg-gradient-solar text-primary-foreground text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-lg hover:opacity-90 glow-green-sm flex-1 sm:flex-none justify-center">
            <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Get Quote
          </button>
        </div>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((w, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${
              w.type === "error" ? "bg-destructive/10 border-destructive/20 text-destructive" : "bg-primary/5 border-primary/20 text-primary"
            }`}>
              {w.type === "error" ? <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" /> : <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />}
              <p className="text-sm font-medium">{w.message}</p>
            </div>
          ))}
        </div>
      )}
      {warnings.length === 0 && (
        <div className="flex items-center gap-3 p-3 rounded-lg bg-primary/10 border border-primary/20 text-primary">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">System design looks good — no warnings detected.</p>
        </div>
      )}

      {/* Exportable section */}
      <div ref={dashRef} className="space-y-6 bg-card rounded-xl border border-border p-3 sm:p-6">
        <h4 className="font-display text-lg font-bold text-foreground text-center">
          ⚡ CeeSol — Recommended Solar System Design
        </h4>

        {/* Key metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          {[
            { icon: Zap, label: "Total Load", value: `${load.toLocaleString()} W` },
            { icon: Zap, label: "Daily Energy", value: `${Math.round(dailyKwh)} kWh` },
            { icon: Cpu, label: "Inverter", value: `${(invW / 1000).toFixed(1)} kW`, sub: `${invKva} kVA` },
            { icon: Battery, label: "Battery", value: `${batAh} Ah`, sub: `${config.voltage}V ${config.batteryType}` },
            { icon: Sun, label: "Solar Array", value: `${actualSolarW.toLocaleString()} W`, sub: `${numPanels} × ${config.panelWattage}W` },
            { icon: Clock, label: "Backup Time", value: `${backupHours}h ${backupMinutes}m` },
            { icon: Sun, label: "Charge Time", value: `${rechargeH} hrs`, sub: "Solar → Battery" },
          ].map(m => (
            <div key={m.label} className="bg-secondary/50 border border-border rounded-lg p-3 text-center">
              <m.icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{m.label}</p>
              <p className="font-display text-lg font-bold text-foreground">{m.value}</p>
              {m.sub && <p className="text-[10px] text-muted-foreground">{m.sub}</p>}
            </div>
          ))}
        </div>

        {/* Battery Charge Time Highlight */}
        <div className="bg-gradient-solar rounded-xl p-[1px]">
          <div className="bg-card rounded-[11px] p-5 grid sm:grid-cols-2 gap-4 text-center">
            <div>
              <Clock className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Estimated Backup Time</p>
              <p className="font-display text-xl sm:text-3xl font-bold text-foreground mt-1">
                {backupHours} hours {backupMinutes} minutes
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {batAh}Ah ({config.voltage}V {config.batteryType}) at {load}W load
              </p>
            </div>
            <div>
              <Sun className="w-8 h-8 text-accent mx-auto mb-2" />
              <p className="text-xs text-muted-foreground uppercase tracking-wider">Solar Recharge Time</p>
              <p className="font-display text-xl sm:text-3xl font-bold text-accent mt-1">
                {rechargeH} hours
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {actualSolarW.toLocaleString()}W array charging {batAh}Ah battery
              </p>
            </div>
          </div>
        </div>

        {/* ─── Solar Charging Timeline ──────────────────────── */}
        <div>
          <h5 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
            🔋 Battery Charging Timeline
          </h5>
          <p className="text-xs text-muted-foreground mb-4">
            Shows how solar panels charge your battery throughout the day while powering your load
          </p>
          <div className="bg-secondary/20 border border-border rounded-xl p-3 sm:p-5">
            {/* Timeline visualization */}
            {(() => {
              // Simulate battery SOC throughout the day
              const hours = Array.from({ length: 24 }, (_, i) => i);
              const chargePowerW = actualSolarW;
              const loadW = load;
              const totalBatWh = batAh * config.voltage * (config.batteryType === "lithium" ? 0.9 : 0.5);
              
              // Start at 30% SOC at midnight
              let soc = 30;
              const socData = hours.map(h => {
                let solarFactor = 0;
                if (h >= 6 && h <= 18) solarFactor = Math.sin(((h - 6) / 12) * Math.PI);
                const solarW = chargePowerW * solarFactor;
                const netW = solarW - loadW;
                const deltaWh = netW; // per hour
                const deltaSoc = (deltaWh / totalBatWh) * 100;
                soc = Math.max(0, Math.min(100, soc + deltaSoc));
                const isCharging = netW > 0;
                const isSolarActive = solarFactor > 0;
                return { hour: h, soc: Math.round(soc), isCharging, isSolarActive, solarW: Math.round(solarW), netW: Math.round(netW) };
              });

              const chargeStartHour = socData.find(d => d.isCharging)?.hour ?? 0;
              const chargeEndHour = [...socData].reverse().find(d => d.isCharging)?.hour ?? 0;
              const peakSoc = Math.max(...socData.map(d => d.soc));
              const minSoc = Math.min(...socData.map(d => d.soc));

              return (
                <div className="space-y-4">
                  {/* SOC bar chart */}
                  <div className="flex items-end gap-[2px] sm:gap-1 h-32 sm:h-40">
                    {socData.map((d) => (
                      <div key={d.hour} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <span className="text-[7px] sm:text-[9px] text-muted-foreground font-medium hidden sm:block">
                          {d.soc}%
                        </span>
                        <div
                          className="w-full rounded-t-sm transition-all relative group"
                          style={{
                            height: `${d.soc}%`,
                            background: d.isCharging
                              ? `linear-gradient(180deg, hsl(142, 72%, 50%), hsl(142, 72%, 30%))`
                              : d.isSolarActive
                              ? `linear-gradient(180deg, hsl(45, 90%, 50%), hsl(45, 70%, 35%))`
                              : `linear-gradient(180deg, hsl(200, 50%, 40%), hsl(200, 50%, 25%))`,
                          }}
                        >
                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 bg-card border border-border rounded-lg px-2 py-1 text-[9px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 shadow-lg">
                            <p className="font-semibold text-foreground">{d.hour}:00</p>
                            <p className="text-muted-foreground">SOC: {d.soc}%</p>
                            <p className="text-muted-foreground">Solar: {d.solarW}W</p>
                            <p className={d.netW >= 0 ? "text-primary" : "text-destructive"}>
                              Net: {d.netW >= 0 ? "+" : ""}{d.netW}W
                            </p>
                          </div>
                        </div>
                        <span className="text-[7px] sm:text-[9px] text-muted-foreground">
                          {d.hour % 3 === 0 ? `${d.hour}h` : ""}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Legend and stats */}
                  <div className="flex flex-wrap gap-3 sm:gap-4 text-[10px] sm:text-xs justify-center">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-sm inline-block" style={{ background: "hsl(142, 72%, 40%)" }} />
                      Charging (surplus)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-sm inline-block" style={{ background: "hsl(45, 80%, 43%)" }} />
                      Solar active (deficit)
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-2 rounded-sm inline-block" style={{ background: "hsl(200, 50%, 33%)" }} />
                      Battery only (night)
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
                    <div className="bg-card border border-border rounded-lg p-2.5 text-center">
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Charging Window</p>
                      <p className="font-display text-sm font-bold text-primary">{chargeStartHour}:00 – {chargeEndHour}:00</p>
                    </div>
                    <div className="bg-card border border-border rounded-lg p-2.5 text-center">
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Peak SOC</p>
                      <p className="font-display text-sm font-bold text-accent">{peakSoc}%</p>
                    </div>
                    <div className="bg-card border border-border rounded-lg p-2.5 text-center">
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Min SOC</p>
                      <p className="font-display text-sm font-bold text-foreground">{minSoc}%</p>
                    </div>
                    <div className="bg-card border border-border rounded-lg p-2.5 text-center">
                      <p className="text-[9px] text-muted-foreground uppercase tracking-wider">Full Recharge</p>
                      <p className="font-display text-sm font-bold text-primary">{rechargeH} hrs</p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        <div className="bg-secondary/30 border border-border rounded-xl p-5">
          <h5 className="font-display font-semibold text-foreground mb-3">Recommended System</h5>
          <div className="grid sm:grid-cols-2 gap-2 text-sm">
            <p className="text-foreground"><span className="text-muted-foreground">Inverter:</span> <span className="font-medium">{(invW / 1000).toFixed(1)}kW Hybrid ({invKva} kVA)</span></p>
            <p className="text-foreground"><span className="text-muted-foreground">Battery:</span> <span className="font-medium">{config.voltage}V {batAh}Ah {config.batteryType === "lithium" ? "Lithium" : "Lead-Acid"}</span></p>
            <p className="text-foreground"><span className="text-muted-foreground">Solar Panels:</span> <span className="font-medium">{numPanels} × {config.panelWattage}W ({actualSolarW.toLocaleString()}W)</span></p>
            <p className="text-foreground"><span className="text-muted-foreground">Daily Output:</span> <span className="font-medium">{Math.round(solarProd / 1000)} kWh</span></p>
          </div>
        </div>

        {/* ─── Cost Estimator ────────────────────────────────── */}
        <div>
          <h5 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
            💰 Solar System Cost Estimator
          </h5>
          <div className="space-y-2">
            {[
              { label: `Solar Panels (${numPanels} × ${config.panelWattage}W)`, cost: panelsCost },
              { label: `Inverter (${(invW / 1000).toFixed(1)}kW)`, cost: inverterCost },
              { label: `Battery (${batteryUnits} × ${matchedBattery?.capacityAh || 200}Ah)`, cost: batteryCost },
              { label: "Accessories & Wiring", cost: accessoriesCost },
              { label: "Installation Cost", cost: installationCost },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between py-2 px-3 bg-secondary/20 rounded-lg text-sm">
                <span className="text-muted-foreground">{item.label}</span>
                <span className="font-medium text-foreground">{naira(item.cost)}</span>
              </div>
            ))}
            <div className="flex items-center justify-between py-3 px-4 bg-primary/10 border border-primary/20 rounded-xl text-sm">
              <span className="font-bold text-foreground">Total Estimated Cost</span>
              <span className="font-display text-xl font-bold text-primary">{naira(totalCost)}</span>
            </div>
          </div>
        </div>

        {/* ─── Solar Savings Calculator ─────────────────────── */}
        <div>
          <h5 className="font-display font-semibold text-foreground mb-3 flex items-center gap-2">
            📊 Solar Savings Calculator
          </h5>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 text-center">
              <Fuel className="w-5 h-5 text-destructive mx-auto mb-1" />
              <p className="text-[10px] text-destructive/70 uppercase tracking-wider">Monthly Generator Cost</p>
              <p className="font-display text-xl font-bold text-destructive">{naira(Math.round(monthlyFuelCost))}</p>
              <p className="text-[10px] text-muted-foreground">{(monthlyKwh * dieselLitersPerKwh).toFixed(0)}L diesel/month</p>
            </div>
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 text-center">
              <TrendingUp className="w-5 h-5 text-primary mx-auto mb-1" />
              <p className="text-[10px] text-primary/70 uppercase tracking-wider">Monthly Solar Savings</p>
              <p className="font-display text-xl font-bold text-primary">{naira(Math.round(monthlySavings))}</p>
              <p className="text-[10px] text-muted-foreground">{naira(Math.round(monthlySavings * 12))}/year</p>
            </div>
            <div className="bg-accent/10 border border-accent/20 rounded-xl p-4 text-center">
              <Clock className="w-5 h-5 text-accent mx-auto mb-1" />
              <p className="text-[10px] text-accent/70 uppercase tracking-wider">Return on Investment</p>
              <p className="font-display text-xl font-bold text-accent">{roiYears} years</p>
              <p className="text-[10px] text-muted-foreground">{roiMonths} months payback</p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div>
          <p className="text-sm font-semibold text-foreground mb-3 text-center">Hourly Consumption vs Solar Generation</p>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={hourlyWithSolar}>
              <defs>
                <linearGradient id="consumptionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(200, 70%, 50%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(200, 70%, 50%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="solarGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(142, 72%, 50%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(142, 72%, 50%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(160 6% 14%)" />
              <XAxis dataKey="hour" tick={axisTick} interval={2} />
              <YAxis tick={axisTick} unit=" W" />
              <Tooltip contentStyle={chartTooltipStyle} formatter={(value: number, name: string) => [`${value} W`, name === "watts" ? "Consumption" : "Solar"]} />
              <Area type="monotone" dataKey="watts" name="Consumption" stroke="hsl(200, 70%, 50%)" fill="url(#consumptionGradient)" strokeWidth={2} />
              <Area type="monotone" dataKey="solar" name="Solar Output" stroke="hsl(142, 72%, 50%)" fill="url(#solarGradient)" strokeWidth={2} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm font-semibold text-foreground mb-3 text-center">Energy Usage Breakdown</p>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={energyBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={45} strokeWidth={2} stroke="hsl(160 8% 7%)">
                  {energyBreakdown.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value: number) => [`${Math.round(value / 1000)} kWh`, "Energy"]} contentStyle={chartTooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground mb-3 text-center">Monthly Consumption</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyData} barCategoryGap="20%">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(160 6% 14%)" />
                <XAxis dataKey="month" tick={axisTick} />
                <YAxis tick={axisTick} unit=" kWh" />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(value: number) => [`${value} kWh`, "Consumption"]} />
                <Bar dataKey="kwh" name="Monthly kWh" radius={[4, 4, 0, 0]}>
                  {monthlyData.map((_, i) => <Cell key={i} fill={`hsl(142, 72%, ${40 + (i % 3) * 8}%)`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CeeSol branding footer */}
        <div className="text-center pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground">Generated by <span className="text-primary font-semibold">CeeSol Solar Calculator</span></p>
          <p className="text-[10px] text-muted-foreground">Engineer: Engr Asaolu Emmanuel | Ceejay Solar</p>
        </div>
      </div>

      {/* Get Solar Quote button at bottom */}
      <div className="text-center">
        <button onClick={() => setShowQuote(true)}
          className="bg-gradient-solar text-primary-foreground px-8 py-4 rounded-xl font-semibold text-lg hover:opacity-90 glow-green inline-flex items-center gap-2">
          <FileText className="w-5 h-5" /> Get Your Solar Quote
        </button>
        <p className="text-xs text-muted-foreground mt-2">Receive a professional solar system report via email</p>
      </div>

      <QuoteForm isOpen={showQuote} onClose={() => setShowQuote(false)} appliances={appliances} config={config} threeDImageDataUrl={threeDImageDataUrl} />
    </div>
  );
};

export default Dashboard;
