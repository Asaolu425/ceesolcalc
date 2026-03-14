import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, batteryStorageKwh, backupTime, solarSizeRequired, panelsRequired, solarDailyProduction, solarRechargeTime, getSystemWarnings } from "@/lib/solar-calculations";
import { AlertTriangle, AlertCircle, CheckCircle2, Cpu, Battery, Sun, Zap, Download } from "lucide-react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import html2canvas from "html2canvas";
import { useRef } from "react";
import { useToast } from "@/hooks/use-toast";

interface Props {
  appliances: Appliance[];
  config: SystemConfig;
}

const CHART_COLORS = [
  "hsl(142, 72%, 50%)",
  "hsl(172, 66%, 50%)",
  "hsl(200, 70%, 50%)",
  "hsl(80, 60%, 45%)",
  "hsl(260, 50%, 55%)",
  "hsl(30, 70%, 50%)",
  "hsl(330, 55%, 50%)",
  "hsl(50, 80%, 50%)",
];

const Dashboard = ({ appliances, config }: Props) => {
  const dashRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const load = totalRunningLoad(appliances);
  const daily = totalDailyEnergy(appliances);
  const dailyKwh = daily / 1000;
  const invW = recommendedInverterW(appliances);
  const invKva = inverterKva(invW);
  const batWh = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batWh, config.voltage, config.batteryType);
  const batKwh = batteryStorageKwh(batAh, config.voltage);
  const solarW = solarSizeRequired(daily, config.peakSunHours);
  const numPanels = panelsRequired(solarW, config.panelWattage);
  const actualSolarW = numPanels * config.panelWattage;
  const solarProd = solarDailyProduction(actualSolarW, config.peakSunHours);
  const rechargeH = solarRechargeTime(batWh, actualSolarW);
  const backupH = backupTime(batAh, config.voltage, config.batteryType, load);
  const warnings = getSystemWarnings(appliances, config);

  const energyBreakdown = appliances
    .filter((a) => a.watts > 0 && a.hoursPerDay > 0)
    .map((a) => ({
      name: a.name || "Unnamed",
      value: a.quantity * a.watts * a.hoursPerDay,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  const genVsConsumption = [
    { name: "Solar Production", value: Math.round(solarProd / 1000 * 10) / 10 },
    { name: "Daily Consumption", value: Math.round(dailyKwh * 10) / 10 },
  ];

  const handleExport = async () => {
    if (!dashRef.current) return;
    try {
      const canvas = await html2canvas(dashRef.current, { backgroundColor: "#0a1210", scale: 2 });
      const link = document.createElement("a");
      link.download = "solar-system-design.png";
      link.href = canvas.toDataURL();
      link.click();
      toast({ title: "Exported!", description: "System design saved as image." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate image.", variant: "destructive" });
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
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl font-semibold text-foreground">System Summary & Dashboard</h3>
        <button
          onClick={handleExport}
          className="flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors px-3 py-1.5 border border-primary/20 rounded-lg"
        >
          <Download className="w-4 h-4" /> Export
        </button>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="space-y-2">
          {warnings.map((w, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 p-3 rounded-lg border ${
                w.type === "error"
                  ? "bg-destructive/10 border-destructive/20 text-destructive"
                  : "bg-primary/5 border-primary/20 text-primary"
              }`}
            >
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
      <div ref={dashRef} className="space-y-6 bg-card rounded-xl border border-border p-6">
        <h4 className="font-display text-lg font-bold text-foreground text-center">
          ⚡ Recommended Solar System Design
        </h4>

        {/* Key metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { icon: Zap, label: "Total Load", value: `${load.toLocaleString()} W` },
            { icon: Zap, label: "Daily Energy", value: `${dailyKwh.toFixed(1)} kWh` },
            { icon: Cpu, label: "Inverter", value: `${(invW / 1000).toFixed(1)} kW`, sub: `${invKva} kVA` },
            { icon: Battery, label: "Battery", value: `${batAh} Ah`, sub: `${config.voltage}V ${config.batteryType}` },
            { icon: Sun, label: "Solar Array", value: `${actualSolarW.toLocaleString()} W`, sub: `${numPanels} × ${config.panelWattage}W` },
            { icon: Battery, label: "Backup", value: `${backupH} hrs`, sub: `Recharge: ${rechargeH}h` },
          ].map((m) => (
            <div key={m.label} className="bg-secondary/50 border border-border rounded-lg p-3 text-center">
              <m.icon className="w-4 h-4 text-primary mx-auto mb-1" />
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{m.label}</p>
              <p className="font-display text-lg font-bold text-foreground">{m.value}</p>
              {m.sub && <p className="text-[10px] text-muted-foreground">{m.sub}</p>}
            </div>
          ))}
        </div>

        {/* System recommendation box */}
        <div className="bg-gradient-solar rounded-xl p-[1px]">
          <div className="bg-card rounded-[11px] p-5">
            <h5 className="font-display font-semibold text-foreground mb-3">Recommended System</h5>
            <div className="grid sm:grid-cols-2 gap-2 text-sm">
              <p className="text-foreground">
                <span className="text-muted-foreground">Inverter:</span>{" "}
                <span className="font-medium">{(invW / 1000).toFixed(1)}kW Hybrid ({invKva} kVA)</span>
              </p>
              <p className="text-foreground">
                <span className="text-muted-foreground">Battery:</span>{" "}
                <span className="font-medium">{config.voltage}V {batAh}Ah {config.batteryType === "lithium" ? "Lithium" : "Lead-Acid"}</span>
              </p>
              <p className="text-foreground">
                <span className="text-muted-foreground">Solar Panels:</span>{" "}
                <span className="font-medium">{numPanels} × {config.panelWattage}W ({actualSolarW.toLocaleString()}W total)</span>
              </p>
              <p className="text-foreground">
                <span className="text-muted-foreground">Est. Backup:</span>{" "}
                <span className="font-medium">{backupH} hours</span>
              </p>
              <p className="text-foreground">
                <span className="text-muted-foreground">Daily Solar Output:</span>{" "}
                <span className="font-medium">{(solarProd / 1000).toFixed(1)} kWh</span>
              </p>
              <p className="text-foreground">
                <span className="text-muted-foreground">Battery Storage:</span>{" "}
                <span className="font-medium">{batKwh} kWh</span>
              </p>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm font-semibold text-foreground mb-3 text-center">Energy Usage Breakdown</p>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={energyBreakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  innerRadius={45}
                  strokeWidth={2}
                  stroke="hsl(160 8% 7%)"
                >
                  {energyBreakdown.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [`${(value / 1000).toFixed(2)} kWh`, "Energy"]}
                  contentStyle={{ borderRadius: 8, fontSize: 12, background: "hsl(160 8% 10%)", border: "1px solid hsl(160 6% 18%)", color: "hsl(0 0% 90%)" }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div>
            <p className="text-sm font-semibold text-foreground mb-3 text-center">Solar Generation vs Consumption</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={genVsConsumption} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "hsl(160 5% 50%)" }} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(160 5% 50%)" }} unit=" kWh" />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, background: "hsl(160 8% 10%)", border: "1px solid hsl(160 6% 18%)", color: "hsl(0 0% 90%)" }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  <Cell fill="hsl(142, 72%, 50%)" />
                  <Cell fill="hsl(172, 66%, 50%)" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
