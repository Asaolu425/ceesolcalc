export interface Appliance {
  id: string;
  name: string;
  quantity: number;
  watts: number;
  hoursPerDay: number;
}

export type SystemVoltage = 12 | 24 | 48;
export type BatteryType = "lithium" | "lead-acid";

export interface SystemConfig {
  voltage: SystemVoltage;
  backupHours: number;
  batteryType: BatteryType;
  peakSunHours: number;
  panelWattage: number;
  manualBatteryAh: number;
  manualBatteryVoltage: SystemVoltage;
  cableCurrentAmps: number;
  cableLengthMeters: number;
  cableVoltage: SystemVoltage;
  systemCost: number;
  electricityCostPerKwh: number;
}

export const DEFAULT_CONFIG: SystemConfig = {
  voltage: 24,
  backupHours: 6,
  batteryType: "lithium",
  peakSunHours: 5,
  panelWattage: 550,
  manualBatteryAh: 200,
  manualBatteryVoltage: 24,
  cableCurrentAmps: 20,
  cableLengthMeters: 10,
  cableVoltage: 24,
  systemCost: 3500000, // ₦3.5M typical Nigerian system
  electricityCostPerKwh: 480, // ₦480/kWh equivalent generator cost
};

/** Consistent 20% safety buffer applied across all sizing calculations */
const BUFFER = 1.2;

export const APPLIANCE_PRESETS: Omit<Appliance, "id">[] = [
  { name: "LED Bulb", quantity: 5, watts: 10, hoursPerDay: 6 },
  { name: "Ceiling Fan", quantity: 3, watts: 75, hoursPerDay: 8 },
  { name: "Television", quantity: 1, watts: 100, hoursPerDay: 5 },
  { name: "Laptop", quantity: 1, watts: 60, hoursPerDay: 6 },
  { name: "WiFi Router", quantity: 1, watts: 10, hoursPerDay: 24 },
  { name: "Desktop Computer", quantity: 1, watts: 200, hoursPerDay: 8 },
  { name: "Refrigerator", quantity: 1, watts: 200, hoursPerDay: 24 },
  { name: "Washing Machine", quantity: 1, watts: 500, hoursPerDay: 1 },
  { name: "Air Conditioner", quantity: 1, watts: 1200, hoursPerDay: 6 },
  { name: "Microwave Oven", quantity: 1, watts: 1000, hoursPerDay: 0.5 },
  { name: "Electric Iron", quantity: 1, watts: 1000, hoursPerDay: 0.5 },
  { name: "Phone Charger", quantity: 2, watts: 10, hoursPerDay: 3 },
  { name: "Water Pump", quantity: 1, watts: 750, hoursPerDay: 2 },
  { name: "Security Camera", quantity: 2, watts: 15, hoursPerDay: 24 },
];

// ─── Calculation Helpers ────────────────────────────────────────
export function applianceEnergy(a: Appliance): number {
  return a.quantity * a.watts * a.hoursPerDay;
}

export function totalDailyEnergy(appliances: Appliance[]): number {
  return appliances.reduce((sum, a) => sum + applianceEnergy(a), 0);
}

export function totalRunningLoad(appliances: Appliance[]): number {
  return appliances.reduce((sum, a) => sum + a.watts * a.quantity, 0);
}

/** Motor-based appliances that have high starting/surge current */
const MOTOR_KEYWORDS = ["refrigerator", "fridge", "freezer", "air conditioner", "ac", "washing machine", "water pump", "pump", "compressor", "blender", "grinder"];

export function isMotorBased(name: string): boolean {
  const lower = name.toLowerCase();
  return MOTOR_KEYWORDS.some((kw) => lower.includes(kw));
}

/** Total surge load: motor appliances get 1.5× starting surge multiplier */
export function totalSurgeLoad(appliances: Appliance[]): number {
  return appliances.reduce((sum, a) => {
    const multiplier = isMotorBased(a.name) ? 1.5 : 1;
    return sum + a.watts * a.quantity * multiplier;
  }, 0);
}

export function hasMotorLoads(appliances: Appliance[]): boolean {
  return appliances.some((a) => isMotorBased(a.name));
}

export function peakLoad(appliances: Appliance[]): number {
  const running = totalRunningLoad(appliances);
  const surge = totalSurgeLoad(appliances);
  return Math.max(running, surge);
}

/** Inverter: uses MAX(running, surge) × 1.2 buffer, rounded up to nearest 100W */
export function recommendedInverterW(appliances: Appliance[]): number {
  const raw = Math.ceil(peakLoad(appliances) * BUFFER);
  return Math.ceil(raw / 100) * 100;
}

export function inverterKva(watts: number): number {
  return Math.round(watts / 0.8);
}

/** Battery energy: 20% buffer on load × backup hours */
export function batteryEnergyWh(load: number, backupHours: number): number {
  return Math.round(load * backupHours * BUFFER);
}

export function batteryCapacityAh(
  energyWh: number,
  voltage: SystemVoltage,
  batteryType: BatteryType
): number {
  const dod = batteryType === "lithium" ? 0.9 : 0.5;
  return Math.ceil(energyWh / voltage / dod);
}

export function batteryStorageKwh(ah: number, voltage: SystemVoltage): number {
  return Math.round((ah * voltage) / 1000);
}

export function backupTime(
  batteryAh: number,
  voltage: SystemVoltage,
  batteryType: BatteryType,
  loadW: number
): number {
  if (loadW === 0) return 0;
  const energyWh = batteryAh * voltage;
  const usable = batteryType === "lithium" ? energyWh * 0.9 : energyWh * 0.5;
  return Math.round(usable / loadW);
}

/** Solar array: must cover daily consumption AND recharge battery within sun hours.
 *  Takes the larger of (daily energy / sun hours) and (battery energy / sun hours),
 *  then applies 20% buffer. */
export function solarSizeRequired(
  dailyEnergyWh: number,
  sunHours: number,
  batteryEnergyWh?: number
): number {
  if (sunHours === 0) return 0;
  const forConsumption = dailyEnergyWh / sunHours;
  const forRecharge = batteryEnergyWh ? batteryEnergyWh / sunHours : 0;
  return Math.ceil(Math.max(forConsumption, forConsumption + forRecharge) * BUFFER);
}

export function panelsRequired(solarSizeW: number, panelWattage: number): number {
  if (panelWattage === 0) return 0;
  return Math.ceil(solarSizeW / panelWattage);
}

export function solarDailyProduction(arraySizeW: number, sunHours: number): number {
  return Math.round(arraySizeW * sunHours);
}

export function solarRechargeTime(batteryWh: number, arraySizeW: number): number {
  if (arraySizeW === 0) return 0;
  return Math.round(batteryWh / arraySizeW);
}

export function recommendedCableSize(amps: number): { mm2: number; awg: string } {
  if (amps <= 10) return { mm2: 2.5, awg: "14 AWG" };
  if (amps <= 15) return { mm2: 2.5, awg: "12 AWG" };
  if (amps <= 20) return { mm2: 4, awg: "10 AWG" };
  if (amps <= 30) return { mm2: 6, awg: "8 AWG" };
  if (amps <= 40) return { mm2: 10, awg: "6 AWG" };
  if (amps <= 60) return { mm2: 16, awg: "4 AWG" };
  if (amps <= 80) return { mm2: 25, awg: "2 AWG" };
  return { mm2: 35, awg: "1 AWG" };
}

export function voltageDrop(
  amps: number,
  lengthM: number,
  cableMm2: number,
  voltage: number
): number {
  const resistivity = 0.0175; // copper Ω·mm²/m
  const drop = (2 * lengthM * resistivity * amps) / cableMm2;
  return Math.round((drop / voltage) * 10000) / 100; // percentage
}

export interface SystemWarning {
  type: "error" | "warning";
  message: string;
}

export function getSystemWarnings(
  appliances: Appliance[],
  config: SystemConfig
): SystemWarning[] {
  const warnings: SystemWarning[] = [];
  const load = totalRunningLoad(appliances);
  const daily = totalDailyEnergy(appliances);
  const invW = recommendedInverterW(appliances);
  const batEnergy = batteryEnergyWh(load, config.backupHours);
  const batAh = batteryCapacityAh(batEnergy, config.voltage, config.batteryType);
  const solarW = solarSizeRequired(daily, config.peakSunHours, batEnergy);
  const solarProd = solarDailyProduction(solarW, config.peakSunHours);

  if (load > invW) {
    warnings.push({ type: "error", message: "Load exceeds recommended inverter capacity." });
  }
  if (config.backupHours > 0) {
    const actualBackup = backupTime(batAh, config.voltage, config.batteryType, load);
    if (actualBackup < config.backupHours * 0.9) {
      warnings.push({ type: "warning", message: "Battery may be too small for required backup time." });
    }
  }
  if (solarProd < daily * 0.9) {
    warnings.push({ type: "warning", message: "Solar panels may not generate enough energy to cover daily consumption." });
  }
  if (daily > 0 && solarW > 0) {
    const rechargeH = solarRechargeTime(batEnergy, solarW);
    if (rechargeH > config.peakSunHours) {
      warnings.push({ type: "warning", message: "Solar array may be too small to fully recharge battery in one day." });
    }
  }

  return warnings;
}

/** Generate simulated hourly consumption profile based on appliance usage patterns */
export function generateHourlyConsumption(appliances: Appliance[]): { hour: string; watts: number }[] {
  // Usage probability by hour (0-23) — simulates typical residential patterns
  const hourlyProfile = [
    0.15, 0.10, 0.10, 0.10, 0.10, 0.20, // 0-5: night/early
    0.45, 0.70, 0.65, 0.50, 0.45, 0.50, // 6-11: morning
    0.55, 0.50, 0.45, 0.50, 0.60, 0.80, // 12-17: afternoon
    0.95, 1.00, 0.90, 0.70, 0.45, 0.25, // 18-23: evening peak
  ];

  return hourlyProfile.map((factor, i) => {
    const totalW = appliances.reduce((sum, a) => {
      const isAlwaysOn = a.hoursPerDay >= 20;
      const usageFactor = isAlwaysOn ? 1 : factor;
      return sum + a.quantity * a.watts * usageFactor;
    }, 0);

    const hour = i.toString().padStart(2, "0") + ":00";
    return { hour, watts: Math.round(totalW) };
  });
}

/** Generate monthly consumption estimate */
export function generateMonthlyConsumption(dailyKwh: number): { month: string; kwh: number }[] {
  // Seasonal variation factors (higher in summer due to cooling)
  const monthFactors = [0.85, 0.82, 0.88, 0.92, 1.0, 1.10, 1.18, 1.15, 1.05, 0.95, 0.88, 0.85];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  return months.map((month, i) => ({
    month,
    kwh: Math.round(dailyKwh * daysInMonth[i] * monthFactors[i]),
  }));
}

let _idCounter = 0;
export function generateId(): string {
  return `app-${Date.now()}-${++_idCounter}`;
}
