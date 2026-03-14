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
  systemCost: 5000,
  electricityCostPerKwh: 0.15,
};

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

export function peakLoad(appliances: Appliance[]): number {
  return totalRunningLoad(appliances);
}

export function recommendedInverterW(appliances: Appliance[]): number {
  return Math.ceil(peakLoad(appliances) * 1.25);
}

export function inverterKva(watts: number): number {
  return Math.round((watts / 0.8) * 10) / 10;
}

export function batteryEnergyWh(load: number, backupHours: number): number {
  return load * backupHours;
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
  return Math.round((ah * voltage) / 100) / 10;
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
  return Math.round((usable / loadW) * 10) / 10;
}

export function solarSizeRequired(dailyEnergyWh: number, sunHours: number): number {
  if (sunHours === 0) return 0;
  return Math.ceil((dailyEnergyWh / sunHours) * 1.3); // 30% loss factor
}

export function panelsRequired(solarSizeW: number, panelWattage: number): number {
  if (panelWattage === 0) return 0;
  return Math.ceil(solarSizeW / panelWattage);
}

export function solarDailyProduction(arraySizeW: number, sunHours: number): number {
  return arraySizeW * sunHours;
}

export function solarRechargeTime(batteryWh: number, arraySizeW: number): number {
  if (arraySizeW === 0) return 0;
  return Math.round((batteryWh / arraySizeW) * 10) / 10;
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
  const solarW = solarSizeRequired(daily, config.peakSunHours);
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

let _idCounter = 0;
export function generateId(): string {
  return `app-${Date.now()}-${++_idCounter}`;
}
