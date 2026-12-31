/** Solar equipment product catalog for the Nigerian market
 *  Prices in Nigerian Naira (₦) — updated March 2026 based on market research
 */

// ─── Solar Panels ───────────────────────────────────────────────
export interface SolarPanel {
  id: string;
  brand: string;
  model: string;
  watts: number;
  voltage: number; // Vmp
  current: number; // Imp
  voc: number;     // open circuit voltage
  isc: number;     // short circuit current
  efficiency: number; // percentage
  type: "Mono" | "Poly" | "HJT" | "TOPCon";
  dimensions: string; // L×W×H mm
  weight: number; // kg
  warranty: number; // years
  tier: "Budget" | "Mid-Range" | "Premium";
  priceNaira: number; // unit price in ₦
}

export const SOLAR_PANELS: SolarPanel[] = [
  // Budget
  { id: "p-feli-330", brand: "Felicity", model: "FL-M330", watts: 330, voltage: 33.5, current: 9.85, voc: 40.8, isc: 10.42, efficiency: 17.0, type: "Poly", dimensions: "1956×992×40", weight: 22, warranty: 10, tier: "Budget", priceNaira: 65_000 },
  { id: "p-must-450", brand: "Must Solar", model: "MS-450M", watts: 450, voltage: 41.2, current: 10.92, voc: 49.6, isc: 11.5, efficiency: 20.1, type: "Mono", dimensions: "2094×1038×35", weight: 23.5, warranty: 12, tier: "Budget", priceNaira: 95_000 },

  // Mid-Range
  { id: "p-ja-550", brand: "JA Solar", model: "JAM72S30-550/MR", watts: 550, voltage: 41.82, current: 13.15, voc: 49.62, isc: 13.92, efficiency: 21.3, type: "Mono", dimensions: "2278×1134×35", weight: 28.6, warranty: 25, tier: "Mid-Range", priceNaira: 139_000 },
  { id: "p-ja-585", brand: "JA Solar", model: "JAM72D40-585/LB", watts: 585, voltage: 43.44, current: 13.47, voc: 51.84, isc: 14.21, efficiency: 22.4, type: "Mono", dimensions: "2278×1134×35", weight: 29, warranty: 25, tier: "Mid-Range", priceNaira: 155_000 },
  { id: "p-cs-545", brand: "Canadian Solar", model: "CS7L-545MS", watts: 545, voltage: 41.7, current: 13.07, voc: 49.9, isc: 13.82, efficiency: 21.1, type: "Mono", dimensions: "2256×1133×35", weight: 28.2, warranty: 25, tier: "Mid-Range", priceNaira: 135_000 },
  { id: "p-cs-600", brand: "Canadian Solar", model: "CS7N-600TB-AG", watts: 600, voltage: 43.6, current: 13.76, voc: 52.2, isc: 14.55, efficiency: 22.5, type: "TOPCon", dimensions: "2384×1134×30", weight: 29.8, warranty: 25, tier: "Mid-Range", priceNaira: 175_000 },
  { id: "p-risen-550", brand: "Risen Energy", model: "RSM110-8-550M", watts: 550, voltage: 41.65, current: 13.21, voc: 49.7, isc: 13.96, efficiency: 21.2, type: "Mono", dimensions: "2278×1134×35", weight: 28.4, warranty: 25, tier: "Mid-Range", priceNaira: 130_000 },
  { id: "p-trina-550", brand: "Trina Solar", model: "TSM-550DE19", watts: 550, voltage: 41.8, current: 13.16, voc: 49.9, isc: 13.88, efficiency: 21.3, type: "Mono", dimensions: "2278×1134×35", weight: 28.5, warranty: 25, tier: "Mid-Range", priceNaira: 140_000 },
  { id: "p-longi-545", brand: "LONGi", model: "LR5-72HBD-545M", watts: 545, voltage: 41.7, current: 13.07, voc: 49.65, isc: 13.82, efficiency: 21.1, type: "Mono", dimensions: "2256×1133×35", weight: 27.8, warranty: 25, tier: "Mid-Range", priceNaira: 138_000 },
  { id: "p-jinko-550", brand: "Jinko Solar", model: "JKM550M-72HL4-V", watts: 550, voltage: 41.82, current: 13.15, voc: 49.62, isc: 13.92, efficiency: 21.3, type: "Mono", dimensions: "2278×1134×35", weight: 28.5, warranty: 25, tier: "Mid-Range", priceNaira: 148_000 },

  // Premium
  { id: "p-lg-400", brand: "LG", model: "LG400N2W-V5", watts: 400, voltage: 41.0, current: 9.76, voc: 49.3, isc: 10.47, efficiency: 22.1, type: "HJT", dimensions: "1740×1042×40", weight: 21.7, warranty: 25, tier: "Premium", priceNaira: 220_000 },
  { id: "p-sun-425", brand: "SunPower", model: "SPR-MAX5-425", watts: 425, voltage: 39.3, current: 10.81, voc: 47.1, isc: 11.45, efficiency: 22.8, type: "HJT", dimensions: "1812×1046×40", weight: 21, warranty: 25, tier: "Premium", priceNaira: 280_000 },
];

// ─── Inverters ──────────────────────────────────────────────────
export interface Inverter {
  id: string;
  brand: string;
  model: string;
  ratedPowerW: number;
  ratedKva: number;
  type: "Hybrid" | "Off-Grid" | "On-Grid" | "MPPT";
  inputVoltage: number[]; // supported battery voltages
  maxPvInputW: number;
  mpptChannels: number;
  maxPvVoltage: number;
  outputVoltage: string;
  efficiency: number;
  warranty: number;
  tier: "Budget" | "Mid-Range" | "Premium";
  priceNaira: number;
}

export const INVERTERS: Inverter[] = [
  // Budget
  { id: "i-must-3k", brand: "Must Solar", model: "PV18-3024 VPM", ratedPowerW: 3000, ratedKva: 3.0, type: "Hybrid", inputVoltage: [24], maxPvInputW: 4000, mpptChannels: 1, maxPvVoltage: 145, outputVoltage: "230V", efficiency: 93, warranty: 1, tier: "Budget", priceNaira: 250_000 },
  { id: "i-must-5k", brand: "Must Solar", model: "PV18-5048 VPM", ratedPowerW: 5000, ratedKva: 5.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 6000, mpptChannels: 1, maxPvVoltage: 450, outputVoltage: "230V", efficiency: 93, warranty: 1, tier: "Budget", priceNaira: 380_000 },
  { id: "i-feli-3k", brand: "Felicity", model: "FL-IV3024", ratedPowerW: 3000, ratedKva: 3.6, type: "Off-Grid", inputVoltage: [24], maxPvInputW: 3000, mpptChannels: 1, maxPvVoltage: 100, outputVoltage: "230V", efficiency: 92, warranty: 1, tier: "Budget", priceNaira: 220_000 },
  { id: "i-feli-5k", brand: "Felicity", model: "FL-IV5048", ratedPowerW: 5000, ratedKva: 5.0, type: "Off-Grid", inputVoltage: [48], maxPvInputW: 5000, mpptChannels: 1, maxPvVoltage: 145, outputVoltage: "230V", efficiency: 93, warranty: 1, tier: "Budget", priceNaira: 350_000 },

  // Mid-Range
  { id: "i-grow-3k", brand: "Growatt", model: "SPF 3000TL LVM", ratedPowerW: 3000, ratedKva: 3.0, type: "Hybrid", inputVoltage: [24], maxPvInputW: 4000, mpptChannels: 1, maxPvVoltage: 450, outputVoltage: "230V", efficiency: 95, warranty: 5, tier: "Mid-Range", priceNaira: 420_000 },
  { id: "i-grow-5k", brand: "Growatt", model: "SPF 5000ES", ratedPowerW: 5000, ratedKva: 5.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 6000, mpptChannels: 2, maxPvVoltage: 500, outputVoltage: "230V", efficiency: 95.5, warranty: 5, tier: "Mid-Range", priceNaira: 530_000 },
  { id: "i-grow-8k", brand: "Growatt", model: "SPH 8000TL3-BH", ratedPowerW: 8000, ratedKva: 8.8, type: "Hybrid", inputVoltage: [48], maxPvInputW: 12000, mpptChannels: 2, maxPvVoltage: 550, outputVoltage: "230V", efficiency: 97, warranty: 5, tier: "Mid-Range", priceNaira: 950_000 },
  { id: "i-deye-5k", brand: "Deye", model: "SUN-5K-SG03LP1", ratedPowerW: 5000, ratedKva: 5.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 6500, mpptChannels: 2, maxPvVoltage: 500, outputVoltage: "230V", efficiency: 96, warranty: 5, tier: "Mid-Range", priceNaira: 1_700_000 },
  { id: "i-deye-6k", brand: "Deye", model: "SUN-6K-SG03LP1-EU", ratedPowerW: 6000, ratedKva: 6.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 7800, mpptChannels: 2, maxPvVoltage: 500, outputVoltage: "230V", efficiency: 96, warranty: 5, tier: "Mid-Range", priceNaira: 850_000 },
  { id: "i-deye-8k", brand: "Deye", model: "SUN-8K-SG01LP1", ratedPowerW: 8000, ratedKva: 8.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 10400, mpptChannels: 2, maxPvVoltage: 500, outputVoltage: "230V", efficiency: 96.5, warranty: 5, tier: "Mid-Range", priceNaira: 1_200_000 },
  { id: "i-deye-12k", brand: "Deye", model: "SUN-12K-SG04LP3", ratedPowerW: 12000, ratedKva: 12.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 16000, mpptChannels: 2, maxPvVoltage: 550, outputVoltage: "380V", efficiency: 97, warranty: 5, tier: "Mid-Range", priceNaira: 1_800_000 },

  // Premium
  { id: "i-vict-3k", brand: "Victron", model: "MultiPlus-II 48/3000", ratedPowerW: 3000, ratedKva: 3.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 4500, mpptChannels: 1, maxPvVoltage: 250, outputVoltage: "230V", efficiency: 96, warranty: 5, tier: "Premium", priceNaira: 1_200_000 },
  { id: "i-vict-5k", brand: "Victron", model: "MultiPlus-II 48/5000", ratedPowerW: 5000, ratedKva: 5.0, type: "Hybrid", inputVoltage: [48], maxPvInputW: 7000, mpptChannels: 2, maxPvVoltage: 450, outputVoltage: "230V", efficiency: 96.5, warranty: 5, tier: "Premium", priceNaira: 1_980_000 },
  { id: "i-sma-5k", brand: "SMA", model: "Sunny Boy 5.0", ratedPowerW: 5000, ratedKva: 5.0, type: "On-Grid", inputVoltage: [48], maxPvInputW: 7500, mpptChannels: 2, maxPvVoltage: 600, outputVoltage: "230V", efficiency: 97.2, warranty: 5, tier: "Premium", priceNaira: 2_200_000 },
];

// ─── Batteries ──────────────────────────────────────────────────
export interface BatteryProduct {
  id: string;
  brand: string;
  model: string;
  capacityAh: number;
  voltage: number;
  energyKwh: number;
  type: "Lithium (LiFePO4)" | "Gel" | "AGM" | "Tubular" | "Lithium (NMC)";
  dod: number; // depth of discharge percentage
  cycles: number; // rated cycle life
  warranty: number;
  tier: "Budget" | "Mid-Range" | "Premium";
  priceNaira: number;
}

export const BATTERIES: BatteryProduct[] = [
  // Budget — Gel / Tubular
  { id: "b-ritar-200g", brand: "Ritar", model: "RA12-200D", capacityAh: 200, voltage: 12, energyKwh: 2.4, type: "Gel", dod: 50, cycles: 1200, warranty: 1, tier: "Budget", priceNaira: 135_000 },
  { id: "b-feli-200g", brand: "Felicity", model: "FL-G200AH", capacityAh: 200, voltage: 12, energyKwh: 2.4, type: "Gel", dod: 50, cycles: 1500, warranty: 2, tier: "Budget", priceNaira: 145_000 },
  { id: "b-must-200g", brand: "Must Solar", model: "FC12-200", capacityAh: 200, voltage: 12, energyKwh: 2.4, type: "Gel", dod: 50, cycles: 1200, warranty: 1, tier: "Budget", priceNaira: 120_000 },
  { id: "b-gac-200t", brand: "Gaston", model: "GT12-200", capacityAh: 200, voltage: 12, energyKwh: 2.4, type: "Tubular", dod: 50, cycles: 1500, warranty: 2, tier: "Budget", priceNaira: 110_000 },

  // Mid-Range — Lithium LiFePO4
  { id: "b-feli-100l", brand: "Felicity", model: "FL-LFP-51.2V100AH", capacityAh: 100, voltage: 51.2, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 90, cycles: 6000, warranty: 5, tier: "Mid-Range", priceNaira: 1_250_000 },
  { id: "b-feli-200l", brand: "Felicity", model: "FL-LFP-51.2V200AH", capacityAh: 200, voltage: 51.2, energyKwh: 10.24, type: "Lithium (LiFePO4)", dod: 90, cycles: 6000, warranty: 5, tier: "Mid-Range", priceNaira: 2_235_000 },
  { id: "b-grow-5k", brand: "Growatt", model: "ARK 5.12", capacityAh: 100, voltage: 51.2, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 90, cycles: 6000, warranty: 10, tier: "Mid-Range", priceNaira: 1_500_000 },
  { id: "b-deye-5k", brand: "Deye", model: "SE-G5.1 Pro", capacityAh: 100, voltage: 51.2, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 90, cycles: 6000, warranty: 10, tier: "Mid-Range", priceNaira: 1_400_000 },
  { id: "b-deye-8k", brand: "Deye", model: "RW-M6.1", capacityAh: 120, voltage: 51.2, energyKwh: 6.14, type: "Lithium (LiFePO4)", dod: 90, cycles: 6000, warranty: 10, tier: "Mid-Range", priceNaira: 1_650_000 },

  // Premium
  { id: "b-vict-200l", brand: "Victron", model: "Smart Lithium 25.6/200", capacityAh: 200, voltage: 25.6, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 95, cycles: 5000, warranty: 5, tier: "Premium", priceNaira: 2_500_000 },
  { id: "b-pylontech", brand: "Pylontech", model: "UF5000", capacityAh: 100, voltage: 51.2, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 95, cycles: 6000, warranty: 10, tier: "Premium", priceNaira: 1_800_000 },
  { id: "b-byd-hvs", brand: "BYD", model: "HVS 5.1", capacityAh: 64, voltage: 204.8, energyKwh: 5.12, type: "Lithium (LiFePO4)", dod: 96, cycles: 8000, warranty: 10, tier: "Premium", priceNaira: 2_800_000 },
];

// ─── Price Formatting ───────────────────────────────────────────
export function formatNaira(amount: number): string {
  return "₦" + amount.toLocaleString("en-NG");
}

// ─── Voltage Matching ───────────────────────────────────────────

/** 12.8V, 25.6V and 51.2V lithium packs belong to 12V, 24V and 48V systems. */
function nominalVoltage(v: number): number | null {
  return [12, 24, 48].find((n) => v >= n && v <= n * 1.1) ?? null;
}

/** Batteries needed in series for a system voltage, or null when the battery cannot be used on it.
 *  Lead-acid is joined in series; lithium packs must already match the system. */
export function batteriesInSeries(battery: BatteryProduct, systemVoltage: number): number | null {
  const nominal = nominalVoltage(battery.voltage);
  if (!nominal) return null;
  if (nominal === systemVoltage) return 1;
  if (battery.type.includes("Lithium") || systemVoltage % nominal !== 0) return null;
  return systemVoltage / nominal;
}

/** Whole strings only: a 24V bank of 12V batteries grows two at a time. */
function bankSize(battery: BatteryProduct, series: number, requiredWh: number): number {
  const usable = battery.energyKwh * 1000 * (battery.dod / 100);
  return Math.max(1, Math.ceil(requiredWh / (usable * series))) * series;
}

/** Smallest inverter that carries the load and runs on the system voltage. */
export function matchInverter(requiredW: number, systemVoltage: number): Inverter | null {
  return INVERTERS
    .filter((inv) => inv.ratedPowerW >= requiredW && inv.inputVoltage.includes(systemVoltage))
    .sort((a, b) => a.ratedPowerW - b.ratedPowerW)[0] ?? null;
}

/** Largest battery of the chosen type that suits the system voltage. */
export function matchBattery(
  requiredWh: number,
  systemVoltage: number,
  batteryType: "lithium" | "lead-acid"
): { battery: BatteryProduct; count: number } | null {
  const battery = BATTERIES
    .filter((b) => b.type.includes("Lithium") === (batteryType === "lithium") && batteriesInSeries(b, systemVoltage))
    .sort((a, b) => b.capacityAh - a.capacityAh)[0];
  if (!battery) return null;
  return { battery, count: bankSize(battery, batteriesInSeries(battery, systemVoltage)!, requiredWh) };
}

// ─── Auto-Match Engine ──────────────────────────────────────────

export interface SystemRecommendation {
  panel: SolarPanel;
  panelCount: number;
  inverter: Inverter;
  battery: BatteryProduct;
  batteryCount: number;
  totalSolarW: number;
  totalStorageKwh: number;
  tier: "Budget" | "Mid-Range" | "Premium";
  totalCostNaira: number;
}

export function autoMatchSystem(
  loadW: number,
  dailyEnergyWh: number,
  backupHours: number,
  peakSunHours: number,
  preferredTier?: "Budget" | "Mid-Range" | "Premium"
): SystemRecommendation[] {
  const results: SystemRecommendation[] = [];
  const tiers: ("Budget" | "Mid-Range" | "Premium")[] = preferredTier
    ? [preferredTier]
    : ["Budget", "Mid-Range", "Premium"];

  for (const tier of tiers) {
    // 1. Select battery options and an inverter — must handle load with 20% buffer,
    //    and the two must share a voltage
    const validBatteries = BATTERIES
      .filter((b) => b.tier === tier || (tier === "Budget" && b.tier === "Mid-Range"))
      .sort((a, b) => b.energyKwh - a.energyKwh);
    const batteryFor = (inv: Inverter) => {
      for (const battery of validBatteries) {
        for (const v of inv.inputVoltage) {
          const series = batteriesInSeries(battery, v);
          if (series) return { battery, series };
        }
      }
      return null;
    };
    const requiredInverterW = Math.ceil(loadW * 1.2 / 100) * 100;
    const validInverters = INVERTERS
      .filter((inv) => inv.tier === tier && inv.ratedPowerW >= requiredInverterW && batteryFor(inv))
      .sort((a, b) => a.ratedPowerW - b.ratedPowerW);
    
    const inverter = validInverters[0];
    if (!inverter) continue;

    // 2. Select panel — must fit within inverter PV input
    const requiredSolarW = Math.ceil((dailyEnergyWh / peakSunHours) * 1.2);
    const validPanels = SOLAR_PANELS
      .filter((p) => p.tier === tier || (tier === "Budget" && p.tier === "Mid-Range"))
      .sort((a, b) => b.watts - a.watts);
    
    const panel = validPanels[0];
    if (!panel) continue;

    const panelCount = Math.max(1, Math.ceil(requiredSolarW / panel.watts));
    const totalSolarW = panelCount * panel.watts;

    // Ensure solar doesn't exceed inverter PV input
    const adjustedPanelCount = Math.min(
      panelCount,
      Math.floor(inverter.maxPvInputW / panel.watts)
    );
    const adjustedSolarW = adjustedPanelCount * panel.watts;

    // 3. Select battery — must cover backup hours with 20% buffer
    const requiredEnergyWh = loadW * backupHours * 1.2;
    const { battery, series } = batteryFor(inverter)!;
    const batteryCount = bankSize(battery, series, requiredEnergyWh);

    const finalPanelCount = adjustedPanelCount || panelCount;
    const totalCostNaira =
      (finalPanelCount * panel.priceNaira) +
      inverter.priceNaira +
      (batteryCount * battery.priceNaira);

    results.push({
      panel,
      panelCount: finalPanelCount,
      inverter,
      battery,
      batteryCount,
      totalSolarW: adjustedSolarW || totalSolarW,
      totalStorageKwh: Math.round(batteryCount * battery.energyKwh),
      tier,
      totalCostNaira,
    });
  }

  return results;
}
