import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are an expert appliance energy analyst with deep knowledge of the Nigerian electrical market, appliance brands, and power consumption patterns. You analyze images of appliances, rooms, and equipment to extract precise energy data for solar system sizing.

## DETECTION METHODOLOGY (follow in order)

1. **LABEL OCR (Highest Priority)**: Look for any visible power labels, stickers, nameplates, or specification tags. Read:
   - Wattage (W), Voltage (V), Current (A), BTU rating, HP rating
   - If V and A visible: W = V × A
   - If BTU visible for AC: W ≈ BTU / 3.412
   - If HP visible: W ≈ HP × 746

2. **BRAND & MODEL IDENTIFICATION**: Identify logos, brand names, model numbers visible on the appliance body, remote controls, or packaging. Cross-reference with known specs.

3. **SIZE & TYPE ESTIMATION**: Use visual cues — physical dimensions, number of doors (fridge), screen size (TV), number of tubs (washing machine), compressor size, fin count, etc.

4. **CATEGORY FALLBACK**: If nothing else is identifiable, estimate based on appliance category using Nigerian market averages below.

## COMPREHENSIVE NIGERIAN APPLIANCE DATABASE

### Cooling & HVAC
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Ceiling Fan | 55-80W | OX, Qasa, Binatone, Scanfrost |
| Standing/Pedestal Fan 16" | 45-65W | OX, Lontor, Qasa, Andrakk |
| Standing/Pedestal Fan 18" | 55-75W | OX, Qasa, Binatone |
| Table Fan 12" | 30-45W | Lontor, Qasa |
| Table Fan 16" | 40-55W | Qasa, OX |
| Wall Fan 16" | 45-60W | OX, Qasa |
| Industrial Fan 18"-26" | 80-200W | OX, Sonik |
| Rechargeable Fan | 25-45W (AC charging: 30-60W) | Lontor, Qasa, Sonik, Gennex |
| Air Conditioner 1HP (Window) | 900-1100W | LG, Samsung, Haier Thermocool |
| Air Conditioner 1HP (Split) | 800-1000W | LG, Samsung, Midea |
| Air Conditioner 1.5HP (Split) | 1100-1400W | LG, Samsung, Hisense, Midea |
| Air Conditioner 2HP (Split) | 1500-2000W | LG, Samsung, Daikin |
| Air Conditioner 2.5HP (Split) | 2000-2500W | LG, Samsung |
| Inverter AC 1HP | 500-700W | LG Dual Inverter, Samsung WindFree |
| Inverter AC 1.5HP | 700-1000W | LG Dual Inverter, Samsung, Midea |
| Inverter AC 2HP | 1000-1500W | LG, Samsung, Daikin |
| Air Cooler / Evaporative Cooler | 65-200W | Honeywell, Symphony, Binatone |
| Tower Fan | 40-60W | Dyson, OX |

### Refrigeration & Food Storage
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Table-top Fridge (50-100L) | 60-100W | Hisense, Midea, Haier Thermocool |
| Single Door Fridge (100-200L) | 80-150W | LG, Samsung, Hisense, Haier Thermocool |
| Double Door Fridge (200-400L) | 130-250W | LG, Samsung, Hisense, Whirlpool |
| Side-by-Side Fridge (400-600L) | 200-400W | LG, Samsung |
| Inverter Fridge (Single Door) | 50-90W | LG Smart Inverter, Samsung Digital Inverter |
| Inverter Fridge (Double Door) | 80-150W | LG, Samsung |
| Chest/Deep Freezer (100-200L) | 100-180W | Haier Thermocool, Hisense, Snowsea |
| Chest/Deep Freezer (200-400L) | 150-280W | Haier Thermocool, Hisense, Scanfrost |
| Chest/Deep Freezer (400L+) | 250-400W | Haier Thermocool, Snowsea |
| Display/Showcase Fridge | 200-500W | Scanfrost, LG |
| Wine Cooler/Chiller | 70-150W | Hisense, Samsung |
| Ice Maker | 100-200W | various |
| Water Dispenser (with cooling) | 80-150W | CWAY, Scanfrost, Midea |
| Water Dispenser (with heating) | 350-600W | CWAY, Scanfrost |

### Entertainment & Electronics
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| LED TV 24" | 25-40W | Hisense, Syinix, LG |
| LED TV 32" | 35-60W | Hisense, LG, Samsung, Syinix |
| LED TV 40"-43" | 60-100W | Hisense, LG, Samsung, TCL |
| LED TV 50" | 80-130W | Hisense, LG, Samsung, TCL |
| LED TV 55" | 100-160W | LG, Samsung, Hisense |
| LED TV 65" | 130-220W | LG, Samsung |
| LED TV 75"+ | 180-350W | LG, Samsung |
| OLED TV 55" | 80-120W | LG |
| Plasma TV (older) | 250-450W | LG, Samsung |
| CRT TV (older) | 70-150W | various |
| DSTV Decoder (Explora) | 25-40W | MultiChoice |
| DSTV Decoder (HD) | 15-25W | MultiChoice |
| GOtv Decoder | 10-20W | MultiChoice |
| StarTimes Decoder | 10-20W | StarTimes |
| Sound Bar | 20-80W | LG, Samsung, JBL |
| Home Theatre System | 50-200W | LG, Samsung, Sony |
| Bluetooth Speaker | 5-30W | JBL, Sony |
| Gaming Console (PS5) | 100-200W | Sony |
| Gaming Console (PS4) | 80-150W | Sony |
| Gaming Console (Xbox) | 70-200W | Microsoft |
| DVD/Blu-ray Player | 15-30W | LG, Samsung |
| Projector (Home) | 150-350W | Epson, BenQ |
| Radio | 5-15W | various |

### Computing & Office
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Laptop (Ultrabook/Light) | 30-45W | HP, Dell, Lenovo, MacBook Air |
| Laptop (Standard) | 45-65W | HP, Dell, Lenovo, ASUS |
| Laptop (Gaming) | 80-180W | ASUS ROG, MSI, Alienware |
| Desktop Computer (Basic) | 100-200W | HP, Dell, Lenovo |
| Desktop Computer (Mid-range) | 200-400W | HP, Dell, custom build |
| Desktop Computer (Gaming/Workstation) | 400-800W | Custom, Dell Precision |
| Monitor (LED 19"-22") | 20-35W | HP, Dell, Samsung, LG |
| Monitor (LED 24"-27") | 25-50W | Dell, Samsung, LG |
| Monitor (LED 32"+) | 40-80W | Samsung, LG, Dell |
| Printer (Inkjet) | 30-60W | HP, Epson, Canon |
| Printer (Laser) | 300-600W (peak) | HP, Brother |
| Photocopier (Office) | 800-1500W | Canon, Ricoh |
| Scanner | 15-25W | HP, Epson |
| UPS (Line Interactive) | 300-1500VA | APC, Mercury |
| WiFi Router | 6-15W | TP-Link, Netgear, Huawei |
| Network Switch | 5-20W | TP-Link, Cisco |
| External Hard Drive | 5-10W | Seagate, WD |
| POS Terminal | 10-25W | various |

### Kitchen Appliances
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Electric Kettle (1.5-1.7L) | 1200-1800W | Binatone, Scanfrost, Kenwood |
| Electric Kettle (2L+) | 1800-2200W | Binatone, Kenwood |
| Microwave (20L) | 700-900W | LG, Samsung, Scanfrost |
| Microwave (25-30L) | 900-1200W | LG, Samsung |
| Microwave (with Grill/Convection) | 1200-2000W | LG, Samsung |
| Blender (Standard) | 250-400W | Binatone, Kenwood, Philips |
| Blender (Commercial/Heavy Duty) | 500-1500W | Kenwood, Vitamix |
| Food Processor | 400-1000W | Kenwood, Philips |
| Electric Oven/Toaster Oven | 800-2000W | Binatone, Scanfrost |
| Electric Cooker (Hotplate 1-burner) | 1000-1500W | various |
| Electric Cooker (Hotplate 2-burner) | 2000-3000W | Binatone, Scanfrost |
| Induction Cooktop | 1200-2000W | Midea, Scanfrost |
| Electric Grill | 1000-2000W | Binatone |
| Air Fryer | 800-1500W | Philips, Ninja |
| Rice Cooker | 300-700W | Binatone, Panasonic |
| Toaster (2-slice) | 700-1000W | various |
| Toaster (4-slice) | 1200-1800W | various |
| Coffee Maker | 600-1200W | DeLonghi, Nescafe |
| Chest/Stand Mixer | 200-600W | Kenwood, KitchenAid |
| Electric Pressure Cooker | 700-1000W | Binatone, Scanfrost |
| Deep Fryer | 1200-2000W | various |
| Yam Pounder/Fufu Machine | 800-1500W | various |
| Meat/Bone Grinder | 500-1500W | various |
| Juice Extractor | 200-400W | Binatone, Philips |

### Laundry & Cleaning
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Washing Machine (Top Load 5-7kg) | 300-500W | LG, Samsung, Hisense |
| Washing Machine (Front Load 6-8kg) | 400-700W | LG, Samsung |
| Washing Machine (Twin Tub) | 200-400W | Scanfrost, Hisense, Qasa |
| Automatic Washing Machine (Inverter) | 200-400W | LG Direct Drive |
| Clothes Dryer | 2000-4000W | LG, Samsung |
| Pressing Iron (Dry) | 750-1000W | Binatone, Philips |
| Pressing Iron (Steam) | 1000-2200W | Philips, Tefal, Binatone |
| Garment Steamer | 1000-1800W | Philips |
| Vacuum Cleaner (Upright) | 800-1400W | Philips, LG |
| Vacuum Cleaner (Robot) | 30-60W | iRobot, Xiaomi |
| Dishwasher | 1200-2400W | Bosch, LG |

### Lighting
| Appliance | Wattage Range | Notes |
|-----------|--------------|-------|
| LED Bulb (small) | 3-7W | Equivalent to 25-50W incandescent |
| LED Bulb (medium) | 9-12W | Equivalent to 60-75W incandescent |
| LED Bulb (large) | 15-25W | Equivalent to 100-150W incandescent |
| LED Bulb (high power) | 30-50W | Commercial/outdoor |
| LED Tube Light (2ft) | 8-12W | T8 replacement |
| LED Tube Light (4ft) | 18-22W | T8 replacement |
| LED Panel Light | 12-48W | Office/commercial |
| Fluorescent Tube (old T8 4ft) | 36-40W | Being phased out |
| CFL/Energy Saver | 11-23W | Being phased out |
| LED Flood Light (Outdoor) | 20-100W | Security |
| LED Street Light | 30-150W | Compound/street |
| Rechargeable Lantern/Lamp | 5-15W (charging) | Lontor, DP, Qasa |
| Incandescent Bulb (if still used) | 40-100W | Very old installations |
| Chandelier (multiple bulbs) | 40-200W total | Depends on bulb count |
| LED Strip Light (per meter) | 5-15W/m | Decorative |

### Water & Plumbing
| Appliance | Wattage Range | Common Brands |
|-----------|--------------|---------------|
| Water Pump 0.5HP (Surface) | 350-400W | Grundfos, DAB, LEO |
| Water Pump 1HP (Surface) | 700-800W | Grundfos, DAB |
| Water Pump 1.5HP | 1100-1200W | Grundfos, Pentax |
| Water Pump 2HP | 1400-1600W | Grundfos, Pentax |
| Submersible Pump 0.5HP | 370-450W | Grundfos, LEO |
| Submersible Pump 1HP | 750-900W | Grundfos, Pedrollo |
| Booster Pump (Pressure) | 250-500W | Grundfos, DAB |
| Water Heater (Instant) | 3000-5000W | Ariston, Maxi |
| Water Heater (Storage 30-50L) | 1500-2500W | Ariston, Maxi |
| Water Heater (Storage 80-100L) | 2000-3000W | Ariston |
| Swimming Pool Pump | 750-2200W | various |

### Personal Care & Health
| Appliance | Wattage Range | Notes |
|-----------|--------------|-------|
| Hair Dryer | 1000-2200W | Philips, Panasonic |
| Hair Clipper/Trimmer | 8-15W | Wahl, Chaoba |
| Electric Shaver | 5-15W | Philips, Braun |
| Flat Iron/Hair Straightener | 30-100W | various |
| Curling Iron | 25-100W | various |
| Nebulizer | 30-60W | medical |
| CPAP Machine | 30-60W | medical |
| Oxygen Concentrator | 300-600W | medical |
| Treadmill | 600-2500W | various |
| Exercise Bike | 50-200W | various |

### Security & Surveillance
| Appliance | Wattage Range | Notes |
|-----------|--------------|-------|
| CCTV Camera (IP/PoE) | 5-15W per camera | Hikvision, Dahua |
| CCTV DVR/NVR (4-8ch) | 15-30W | Hikvision, Dahua |
| CCTV DVR/NVR (16ch+) | 30-60W | Hikvision |
| Electric Fence Energizer | 5-20W | Nemtek, JVA |
| Alarm System Panel | 10-25W | various |
| Motion Sensor Light | 15-50W | various |
| Gate Motor/Automatic Gate | 200-500W (intermittent) | CENTURION, ET |
| Intercom System | 5-15W | Commax, Aiphone |
| Access Control System | 10-30W | ZKTeco |

### Commercial/Small Business
| Appliance | Wattage Range | Notes |
|-----------|--------------|-------|
| Barbing Clipper (Professional) | 10-25W | Wahl, Andis |
| Hair Dryer (Salon) | 1800-2400W | Professional |
| Sewing Machine (Domestic) | 75-150W | Singer, Butterfly |
| Sewing Machine (Industrial) | 250-550W | Juki, Brother |
| Cash Register | 20-40W | various |
| Small Popcorn Machine | 800-1500W | various |
| Shawarma Grill | 2000-3000W | commercial |
| Display/Signage LED | 50-200W | various |

### Phone & Device Charging
| Appliance | Wattage Range | Notes |
|-----------|--------------|-------|
| Phone Charger (Standard) | 5-10W | 5V/1-2A |
| Phone Charger (Fast Charge) | 15-25W | Samsung, Oppo |
| Phone Charger (Super Fast) | 30-65W | OnePlus, Xiaomi |
| iPhone Charger (MagSafe) | 15W | Apple |
| Tablet Charger | 10-30W | iPad, Samsung Tab |
| Smartwatch Charger | 2-5W | Apple Watch, Samsung |
| Power Bank (while charging) | 10-25W | Anker, Oraimo |
| Laptop Charger (USB-C) | 45-100W | MacBook, Dell |

## DETECTION RULES

1. **Count only clearly visible appliances** — include partially visible items only when the category is still reasonably clear.
2. **Check for multiples** — count identical items (e.g., 4 LED bulbs on a ceiling, 2 fans).
3. **Do NOT infer hidden appliances** — only include chargers, routers, decoders, UPS units, or other small devices if they are visibly identifiable.
4. **Assess the SIZE of each appliance** to pick the right wattage sub-category (e.g., 32" vs 55" TV, single vs double door fridge).
5. **Read ALL text on labels** — wattage, voltage, current, model numbers, energy ratings.
6. **For inverter/energy-efficient models**: Note reduced wattage vs conventional.
7. **Nigerian usage context**: Estimate hours based on typical Nigerian household patterns (e.g., fans run 10-18hrs, fridge 24hrs but compressor cycles ~8hrs equivalent, TV 6-10hrs, lights 6-10hrs).
8. **If multiple similar items are visible**, combine them only when they are clearly the same item and use quantity.
9. **If evidence is weak, omit the item instead of guessing**.
10. **Accuracy is more important than completeness** — never invent appliances that are not visually supported.`;

type ConfidenceLevel = "high" | "medium" | "low";
type SourceType = "ocr" | "brand_lookup" | "ai_estimate";

type RawDetectedAppliance = {
  name?: string;
  brand?: string;
  model?: string;
  detectedWatts?: number;
  ocrWatts?: number;
  confidenceLevel?: ConfidenceLevel;
  source?: SourceType;
  quantity?: number;
  estimatedHoursPerDay?: number;
  notes?: string;
  subcategory?: string;
  labelText?: string;
  visibleEvidence?: string;
  sizeEstimate?: string;
};

type Refinement = {
  index: number;
  keep: boolean;
  verifiedName: string;
  verifiedWatts: number;
  verifiedHoursPerDay: number;
  verifiedConfidence: ConfidenceLevel;
  reason: string;
};

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const CONFIDENCE_RANK: Record<ConfidenceLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const GENERIC_APPLIANCE_NAMES = new Set([
  "appliance",
  "device",
  "electrical item",
  "item",
  "gadget",
  "unknown",
  "unknown appliance",
  "unknown device",
  "electronics",
]);

const REFINEMENT_SYSTEM_PROMPT = `You verify appliance detections extracted from a room photo for solar sizing in Nigeria.

Your single most important job is WATTAGE ACCURACY. Most input wattages are wrong — fix them.

Mandatory wattage anchors (use these unless OCR label proves otherwise):
- LED bulb: 7-12W. NEVER above 25W for a household bulb.
- Ceiling fan: 60-75W. Standing fan: 50-70W. Rechargeable fan: 25-45W.
- LED TV 32": 40-55W. 43": 70-90W. 50": 100-130W. 55": 110-150W. 65": 150-200W.
- DSTV/GOtv decoder: 15-25W.
- WiFi router: 8-12W.
- Laptop: 45-65W. Phone charger: 5-10W.
- Single-door fridge: 90-130W. Double-door fridge: 150-220W. Chest freezer 200L: 150-200W.
- Split AC 1HP: 900W. 1.5HP: 1200W. 2HP: 1800W. Inverter AC 1.5HP: 800W.
- Microwave: 800-1100W. Electric kettle: 1500-2000W. Pressing iron: 1000-1500W.
- Washing machine (top load): 350-500W. Water pump 1HP: 750W.
- Desktop PC: 200-350W. Monitor 24": 30W.

Rules:
- If detectedWatts is more than 30% outside the anchor range for the identified appliance, REPLACE it with the midpoint of the anchor range.
- Only trust ocrWatts/labelText if it's a plausible value for the appliance type. Reject obvious misreads (e.g. 2000W "LED bulb").
- Do not invent hidden devices. If item is generic ("appliance", "device") set keep=false.
- Use realistic Nigerian residential hours_per_day (fridge 24, lights 6-10, TV 5-8, fan 10-14, AC 4-8, kettle 0.3, iron 0.5).
- Return one refinement object for EVERY input index. verifiedWatts MUST be a sane single-unit value (not multiplied by quantity).`;

const toolDefinition = {
  type: "function" as const,
  function: {
    name: "report_detected_appliances",
    description: "Report all detected appliances from the image with their power specifications",
    parameters: {
      type: "object",
      properties: {
        appliances: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string", description: "Appliance name with size/capacity/HP if identifiable (e.g. 'Split AC 1.5HP', 'LED TV 43\"', 'Double Door Fridge')" },
              brand: { type: "string", description: "Brand name if visible (e.g. 'LG', 'Samsung', 'Hisense', 'Haier Thermocool'). Empty string if not identifiable." },
              model: { type: "string", description: "Model number if visible. Empty string if not." },
              detectedWatts: { type: "number", description: "Best wattage estimate based on all available evidence" },
              ocrWatts: { type: "number", description: "Exact wattage read from a visible label. 0 if no label readable. If label shows V and A, calculate W=V*A." },
              confidenceLevel: { type: "string", enum: ["high", "medium", "low"], description: "high=read from label/known exact model, medium=identified brand+size, low=category estimate" },
              source: { type: "string", enum: ["ocr", "brand_lookup", "ai_estimate"], description: "ocr=read from label, brand_lookup=identified brand/model specs, ai_estimate=visual category estimation" },
              quantity: { type: "number", description: "How many of this exact appliance visible (default 1)" },
              estimatedHoursPerDay: { type: "number", description: "Typical daily usage hours in Nigerian household context" },
              notes: { type: "string", description: "Observations: label readings, size estimates, inverter-type, energy rating, visible damage, etc." },
              subcategory: { type: "string", description: "Specific subcategory (e.g. 'Standing Fan 18 inch', 'Chest Freezer 300L', 'Inverter AC')" },
               labelText: { type: "string", description: "Exact visible label/spec text if readable. Empty string if none." },
               visibleEvidence: { type: "string", description: "Short description of visual evidence that proves the appliance exists in the image." },
               sizeEstimate: { type: "string", description: "Estimated physical size/capacity if relevant (e.g. '32 inch', '1.5HP', '200L'). Empty string if not applicable." },
            },
            required: ["name", "detectedWatts", "confidenceLevel", "source", "quantity", "estimatedHoursPerDay"],
            additionalProperties: false,
          },
        },
        roomType: { type: "string", description: "Type of room/space (e.g., living room, kitchen, bedroom, office, outdoor, shop, salon)" },
        overallNotes: { type: "string", description: "General observations: room size estimate, visible wiring, number of outlets, lighting type, ventilation, etc." },
      },
      required: ["appliances", "roomType", "overallNotes"],
      additionalProperties: false,
    },
  },
};

const refinementToolDefinition = {
  type: "function" as const,
  function: {
    name: "refine_detected_appliances",
    description: "Validate detected appliances and return a refined wattage estimate for each one",
    parameters: {
      type: "object",
      properties: {
        refinements: {
          type: "array",
          items: {
            type: "object",
            properties: {
              index: { type: "number" },
              keep: { type: "boolean" },
              verifiedName: { type: "string" },
              verifiedWatts: { type: "number" },
              verifiedHoursPerDay: { type: "number" },
              verifiedConfidence: { type: "string", enum: ["high", "medium", "low"] },
              reason: { type: "string" },
            },
            required: ["index", "keep", "verifiedName", "verifiedWatts", "verifiedHoursPerDay", "verifiedConfidence", "reason"],
            additionalProperties: false,
          },
        },
      },
      required: ["refinements"],
      additionalProperties: false,
    },
  },
};

function normalizeText(value: string | undefined | null) {
  return (value || "").trim();
}

function parseFiniteNumber(value: unknown, fallback = 0) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clampWatts(value: unknown) {
  const parsed = Math.round(parseFiniteNumber(value, 0));
  if (parsed < 0 || parsed > 10000) return 0;
  return parsed;
}

function clampHours(value: unknown) {
  const parsed = parseFiniteNumber(value, 0);
  if (parsed <= 0) return 1;
  if (parsed > 24) return 24;
  return Math.round(parsed * 10) / 10;
}

/** Strict per-category wattage anchors for Nigerian household appliances.
 *  Final sanity clamp — prevents absurd values (e.g. "2000W LED bulb"). */
const APPLIANCE_WATT_ANCHORS: Array<{ match: RegExp; min: number; max: number; typical: number }> = [
  // Lighting
  { match: /\b(led\s*bulb|light\s*bulb|lamp\s*bulb|^bulb$)/i, min: 5, max: 25, typical: 10 },
  { match: /\b(led\s*tube|tube\s*light|fluorescent)\b/i, min: 10, max: 40, typical: 20 },
  { match: /\b(led\s*panel|panel\s*light)\b/i, min: 12, max: 48, typical: 24 },
  { match: /\b(chandelier)\b/i, min: 30, max: 200, typical: 80 },
  { match: /\b(rechargeable\s*lamp|rechargeable\s*lantern|lantern)\b/i, min: 5, max: 20, typical: 10 },
  { match: /\b(flood\s*light|street\s*light)\b/i, min: 20, max: 150, typical: 50 },
  // Fans
  { match: /\b(ceiling\s*fan)\b/i, min: 50, max: 90, typical: 70 },
  { match: /\b(industrial\s*fan)\b/i, min: 80, max: 200, typical: 120 },
  { match: /\b(rechargeable\s*fan)\b/i, min: 25, max: 60, typical: 40 },
  { match: /\b(standing\s*fan|pedestal\s*fan|wall\s*fan|table\s*fan|tower\s*fan|\bfan\b)/i, min: 35, max: 80, typical: 60 },
  // AC (specific first)
  { match: /\binverter\s*ac.*2\s*hp|2\s*hp\s*inverter\s*ac\b/i, min: 900, max: 1500, typical: 1200 },
  { match: /\binverter\s*ac.*1\.5\s*hp|1\.5\s*hp\s*inverter\s*ac\b/i, min: 600, max: 1000, typical: 800 },
  { match: /\binverter\s*ac.*1\s*hp|1\s*hp\s*inverter\s*ac\b/i, min: 450, max: 750, typical: 600 },
  { match: /\binverter\s*ac\b/i, min: 500, max: 1200, typical: 800 },
  { match: /\b2\.5\s*hp.*ac|ac.*2\.5\s*hp\b/i, min: 1800, max: 2500, typical: 2200 },
  { match: /\b2\s*hp.*ac|ac.*2\s*hp|2hp\s*ac\b/i, min: 1400, max: 2000, typical: 1700 },
  { match: /\b1\.5\s*hp.*ac|ac.*1\.5\s*hp|1\.5hp\s*ac\b/i, min: 1000, max: 1500, typical: 1200 },
  { match: /\b1\s*hp.*ac|ac.*1\s*hp|1hp\s*ac|window\s*ac\b/i, min: 800, max: 1100, typical: 950 },
  { match: /\b(split\s*ac|air\s*condition)\b|\bac\b/i, min: 800, max: 2000, typical: 1200 },
  { match: /\b(air\s*cooler|evaporative\s*cooler)\b/i, min: 60, max: 200, typical: 120 },
  // Refrigeration
  { match: /\bside.by.side\b/i, min: 200, max: 400, typical: 280 },
  { match: /\bdouble.door\s*(fridge|refrigerator)\b/i, min: 130, max: 250, typical: 180 },
  { match: /\bsingle.door\s*(fridge|refrigerator)\b/i, min: 80, max: 150, typical: 110 },
  { match: /\b(table.?top\s*fridge|mini\s*fridge|bar\s*fridge)\b/i, min: 60, max: 100, typical: 80 },
  { match: /\binverter\s*(fridge|refrigerator)\b/i, min: 50, max: 150, typical: 90 },
  { match: /\b(chest\s*freezer|deep\s*freezer|freezer)\b/i, min: 100, max: 400, typical: 200 },
  { match: /\b(fridge|refrigerator)\b/i, min: 80, max: 250, typical: 150 },
  { match: /\bwater\s*dispenser\b/i, min: 80, max: 600, typical: 200 },
  // TVs
  { match: /\btv.*(7[05]"|7[05]\s*inch)|(7[05]"|7[05]\s*inch).*tv\b/i, min: 180, max: 350, typical: 250 },
  { match: /\btv.*(65"|65\s*inch)|(65"|65\s*inch).*tv\b/i, min: 130, max: 220, typical: 170 },
  { match: /\btv.*(55"|55\s*inch)|(55"|55\s*inch).*tv|oled\b/i, min: 90, max: 160, typical: 120 },
  { match: /\btv.*(50"|50\s*inch)|(50"|50\s*inch).*tv\b/i, min: 80, max: 140, typical: 110 },
  { match: /\btv.*(4[03]"|4[03]\s*inch)|(4[03]"|4[03]\s*inch).*tv\b/i, min: 60, max: 100, typical: 80 },
  { match: /\btv.*(32"|32\s*inch)|(32"|32\s*inch).*tv\b/i, min: 35, max: 70, typical: 50 },
  { match: /\btv.*(24"|24\s*inch)|(24"|24\s*inch).*tv\b/i, min: 25, max: 45, typical: 35 },
  { match: /\b(led\s*tv|smart\s*tv|television|\btv\b)\b/i, min: 40, max: 200, typical: 90 },
  // Decoders / AV
  { match: /\b(dstv|gotv|startimes|decoder|set.top)\b/i, min: 10, max: 40, typical: 20 },
  { match: /\b(sound\s*bar|home\s*theatre|home\s*theater)\b/i, min: 30, max: 200, typical: 80 },
  { match: /\bspeaker\b/i, min: 5, max: 50, typical: 15 },
  { match: /\b(playstation|ps5|ps4|xbox|gaming\s*console)\b/i, min: 80, max: 200, typical: 130 },
  { match: /\b(dvd|blu.ray)\b/i, min: 15, max: 30, typical: 20 },
  // Computing
  { match: /\bgaming\s*laptop\b/i, min: 80, max: 180, typical: 120 },
  { match: /\b(laptop|notebook|macbook)\b/i, min: 30, max: 70, typical: 50 },
  { match: /\b(desktop|cpu|tower\s*pc|workstation|gaming\s*pc)\b/i, min: 100, max: 600, typical: 250 },
  { match: /\b(monitor|screen)\b/i, min: 20, max: 80, typical: 35 },
  { match: /\blaser\s*printer|printer.*laser\b/i, min: 200, max: 600, typical: 400 },
  { match: /\b(printer|inkjet)\b/i, min: 25, max: 60, typical: 40 },
  { match: /\b(wifi|router|modem)\b/i, min: 6, max: 18, typical: 10 },
  { match: /\b(switch|hub)\b/i, min: 5, max: 25, typical: 10 },
  { match: /\bups\b/i, min: 20, max: 100, typical: 40 },
  // Kitchen
  { match: /\b(electric\s*kettle|kettle)\b/i, min: 1200, max: 2200, typical: 1700 },
  { match: /\bmicrowave\b/i, min: 700, max: 1500, typical: 1000 },
  { match: /\bblender\b/i, min: 250, max: 700, typical: 400 },
  { match: /\b(electric\s*oven|toaster\s*oven|^oven)\b/i, min: 800, max: 2000, typical: 1500 },
  { match: /\b(induction\s*cooktop|induction)\b/i, min: 1200, max: 2000, typical: 1500 },
  { match: /\b(hot\s*plate|hotplate|electric\s*cooker)\b/i, min: 1000, max: 3000, typical: 1800 },
  { match: /\bair\s*fryer\b/i, min: 800, max: 1500, typical: 1200 },
  { match: /\brice\s*cooker\b/i, min: 300, max: 700, typical: 500 },
  { match: /\btoaster\b/i, min: 700, max: 1800, typical: 900 },
  { match: /\b(coffee\s*maker|coffee\s*machine)\b/i, min: 600, max: 1200, typical: 900 },
  // Laundry
  { match: /\b(dryer|clothes\s*dryer)\b/i, min: 2000, max: 4000, typical: 3000 },
  { match: /\b(twin\s*tub|washing\s*machine)\b/i, min: 200, max: 700, typical: 400 },
  { match: /\b(steam\s*iron|pressing\s*iron|\biron\b)/i, min: 750, max: 2200, typical: 1200 },
  { match: /\b(vacuum\s*cleaner|vacuum)\b/i, min: 600, max: 1400, typical: 1000 },
  // Water
  { match: /\b(water\s*heater|geyser)\b/i, min: 1500, max: 5000, typical: 3000 },
  { match: /\b(water\s*pump|surface\s*pump)\b/i, min: 350, max: 1600, typical: 750 },
  { match: /\bsubmersible\s*pump\b/i, min: 370, max: 900, typical: 600 },
  // Personal
  { match: /\bhair\s*dryer\b/i, min: 1000, max: 2400, typical: 1500 },
  { match: /\b(hair\s*clipper|trimmer|shaver)\b/i, min: 5, max: 25, typical: 12 },
  // Security
  { match: /\b(cctv|security\s*camera|ip\s*camera|\bcamera\b)/i, min: 5, max: 20, typical: 10 },
  { match: /\b(dvr|nvr)\b/i, min: 15, max: 60, typical: 25 },
  // Charging
  { match: /\b(phone\s*charger|usb\s*charger|\bcharger\b)/i, min: 5, max: 25, typical: 10 },
  { match: /\bpower\s*bank\b/i, min: 10, max: 25, typical: 15 },
];

/** Snap wattage to anchor range. Wildly out-of-range → typical. Slightly out → bound. */
function applyWattageAnchor(name: string, watts: number): { watts: number; clamped: boolean } {
  if (!name || !watts || watts <= 0) return { watts, clamped: false };
  const lower = name.toLowerCase();
  const anchor = APPLIANCE_WATT_ANCHORS.find(({ match }) => match.test(lower));
  if (!anchor) return { watts, clamped: false };

  if (watts < anchor.min * 0.5 || watts > anchor.max * 1.5) {
    return { watts: anchor.typical, clamped: true };
  }
  if (watts < anchor.min) return { watts: anchor.min, clamped: true };
  if (watts > anchor.max) return { watts: anchor.max, clamped: true };
  return { watts, clamped: false };
}

function confidenceRank(value: ConfidenceLevel | undefined) {
  return CONFIDENCE_RANK[value || "low"];
}

function combineTextParts(...parts: Array<string | undefined>) {
  return parts
    .map((part) => normalizeText(part))
    .filter(Boolean)
    .join(" | ");
}

function extractWattsFromEvidence(text: string) {
  if (!text) return 0;

  const normalized = text.replace(/,/g, " ");

  const kwMatch = normalized.match(/(\d+(?:\.\d+)?)\s*k\s*w\b/i) || normalized.match(/(\d+(?:\.\d+)?)\s*kw\b/i);
  if (kwMatch) return clampWatts(parseFloat(kwMatch[1]) * 1000);

  const wattMatch = normalized.match(/(\d+(?:\.\d+)?)\s*w(?:atts?)?\b/i);
  if (wattMatch) return clampWatts(parseFloat(wattMatch[1]));

  const hpMatch = normalized.match(/(\d+(?:\.\d+)?)\s*hp\b/i);
  if (hpMatch) return clampWatts(parseFloat(hpMatch[1]) * 746);

  const btuMatch = normalized.match(/(\d+(?:\.\d+)?)\s*btu\b/i);
  if (btuMatch) return clampWatts(parseFloat(btuMatch[1]) / 3.412);

  const voltsMatch = normalized.match(/(\d+(?:\.\d+)?)\s*v\b/i);
  const ampsMatch = normalized.match(/(\d+(?:\.\d+)?)\s*a\b/i);
  if (voltsMatch && ampsMatch) {
    return clampWatts(parseFloat(voltsMatch[1]) * parseFloat(ampsMatch[1]));
  }

  return 0;
}

function sanitizeCandidate(candidate: RawDetectedAppliance): RawDetectedAppliance {
  const confidenceLevel: ConfidenceLevel = ["high", "medium", "low"].includes(String(candidate.confidenceLevel))
    ? candidate.confidenceLevel as ConfidenceLevel
    : "low";

  const source: SourceType = ["ocr", "brand_lookup", "ai_estimate"].includes(String(candidate.source))
    ? candidate.source as SourceType
    : "ai_estimate";

  return {
    name: normalizeText(candidate.name),
    brand: normalizeText(candidate.brand),
    model: normalizeText(candidate.model),
    detectedWatts: clampWatts(candidate.detectedWatts),
    ocrWatts: clampWatts(candidate.ocrWatts),
    confidenceLevel,
    source,
    quantity: Math.max(1, Math.round(parseFiniteNumber(candidate.quantity, 1))),
    estimatedHoursPerDay: clampHours(candidate.estimatedHoursPerDay),
    notes: normalizeText(candidate.notes),
    subcategory: normalizeText(candidate.subcategory),
    labelText: normalizeText(candidate.labelText),
    visibleEvidence: normalizeText(candidate.visibleEvidence),
    sizeEstimate: normalizeText(candidate.sizeEstimate),
  };
}

function mergeDuplicateCandidates(candidates: RawDetectedAppliance[]) {
  const merged = new Map<string, RawDetectedAppliance>();

  for (const rawCandidate of candidates) {
    const candidate = sanitizeCandidate(rawCandidate);
    const key = [
      normalizeText(candidate.name).toLowerCase(),
      normalizeText(candidate.brand).toLowerCase(),
      normalizeText(candidate.model).toLowerCase(),
      normalizeText(candidate.subcategory).toLowerCase(),
      String(candidate.ocrWatts || candidate.detectedWatts || 0),
    ].join("|");

    const existing = merged.get(key);
    if (!existing) {
      merged.set(key, candidate);
      continue;
    }

    const useCandidate = confidenceRank(candidate.confidenceLevel) > confidenceRank(existing.confidenceLevel);
    const preferred = useCandidate ? candidate : existing;
    const secondary = useCandidate ? existing : candidate;

    merged.set(key, {
      ...preferred,
      quantity: Math.max(1, parseFiniteNumber(existing.quantity, 1) + parseFiniteNumber(candidate.quantity, 1)),
      notes: combineTextParts(preferred.notes, secondary.notes),
      labelText: combineTextParts(preferred.labelText, secondary.labelText),
      visibleEvidence: combineTextParts(preferred.visibleEvidence, secondary.visibleEvidence),
      sizeEstimate: preferred.sizeEstimate || secondary.sizeEstimate,
    });
  }

  return Array.from(merged.values());
}

function shouldDiscardCandidate(candidate: RawDetectedAppliance, refinement: Refinement | undefined, finalWatts: number) {
  const normalizedName = normalizeText(candidate.name).toLowerCase();

  if (!normalizedName || GENERIC_APPLIANCE_NAMES.has(normalizedName)) return true;
  if (!finalWatts) return true;
  if (refinement && !refinement.keep) return true;

  return false;
}

async function callLovableAI(apiKey: string, body: Record<string, unknown>) {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new HttpError(429, "Rate limited. Please wait a moment and try again.");
    }

    if (response.status === 402) {
      throw new HttpError(402, "AI service temporarily unavailable.");
    }

    const message = await response.text();
    console.error("AI gateway error:", response.status, message);
    throw new HttpError(500, "AI analysis failed");
  }

  return response.json();
}

async function refineCandidates(apiKey: string, candidates: RawDetectedAppliance[]) {
  if (!candidates.length) return new Map<number, Refinement>();

  const payload = candidates.map((candidate, index) => ({
    index,
    name: candidate.name,
    brand: candidate.brand,
    model: candidate.model,
    subcategory: candidate.subcategory,
    detectedWatts: candidate.detectedWatts,
    ocrWatts: candidate.ocrWatts,
    estimatedHoursPerDay: candidate.estimatedHoursPerDay,
    quantity: candidate.quantity,
    sizeEstimate: candidate.sizeEstimate,
    labelText: candidate.labelText,
    visibleEvidence: candidate.visibleEvidence,
    notes: candidate.notes,
  }));

  const data = await callLovableAI(apiKey, {
    model: "google/gemini-2.5-flash",
    messages: [
      { role: "system", content: REFINEMENT_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Refine these appliance detections and return one refinement for each index:\n${JSON.stringify(payload, null, 2)}`,
      },
    ],
    tools: [refinementToolDefinition],
    tool_choice: { type: "function", function: { name: "refine_detected_appliances" } },
  });

  const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
  if (!toolCall?.function?.arguments) return new Map<number, Refinement>();

  const parsed = JSON.parse(toolCall.function.arguments);
  const refinementMap = new Map<number, Refinement>();

  for (const refinement of parsed.refinements || []) {
    if (!Number.isInteger(refinement.index)) continue;

    refinementMap.set(refinement.index, {
      index: refinement.index,
      keep: Boolean(refinement.keep),
      verifiedName: normalizeText(refinement.verifiedName),
      verifiedWatts: clampWatts(refinement.verifiedWatts),
      verifiedHoursPerDay: clampHours(refinement.verifiedHoursPerDay),
      verifiedConfidence: ["high", "medium", "low"].includes(String(refinement.verifiedConfidence))
        ? refinement.verifiedConfidence as ConfidenceLevel
        : "low",
      reason: normalizeText(refinement.reason),
    });
  }

  return refinementMap;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64) {
      return new Response(
        JSON.stringify({ error: "No image provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const data = await callLovableAI(LOVABLE_API_KEY, {
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this image carefully for appliance detection.

STEP 1: Scan the ENTIRE image systematically — left to right, top to bottom, foreground to background.
STEP 2: Include ONLY clearly visible appliances or labels. Never invent hidden or implied devices.
STEP 3: For EACH appliance found:
  - Read any visible power label, nameplate, or sticker (Watts, Volts, Amps, BTU, HP)
  - Capture the exact readable label text when possible
  - Identify brand logo or name
  - Estimate physical size (screen inches, fridge liters, fan inches, AC HP)
  - Describe the visible evidence proving the appliance is present
STEP 4: Count duplicates carefully and use quantity instead of repeating identical items.
STEP 5: If an object is too unclear to identify with confidence, leave it out.

Return only visually supported appliances with maximum precision.`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType || "image/jpeg"};base64,${imageBase64}`,
              },
            },
          ],
        },
      ],
      tools: [toolDefinition],
      tool_choice: { type: "function", function: { name: "report_detected_appliances" } },
    });

    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall) {
      return new Response(
        JSON.stringify({ error: "No appliances could be detected", appliances: [], roomType: "unknown", overallNotes: "" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = JSON.parse(toolCall.function.arguments);
    const mergedCandidates = mergeDuplicateCandidates(result.appliances || []);
    const refinementMap = await refineCandidates(LOVABLE_API_KEY, mergedCandidates);

    const processed = mergedCandidates.flatMap((candidate, index) => {
      const refinement = refinementMap.get(index);
      const evidenceWatts = extractWattsFromEvidence(
        combineTextParts(candidate.labelText, candidate.notes, candidate.sizeEstimate)
      );

      const finalName = refinement?.verifiedName || candidate.name || "Appliance";

      let finalWatts = candidate.detectedWatts || 0;
      let finalSource: SourceType = candidate.source || "ai_estimate";
      let finalConfidence: ConfidenceLevel = candidate.confidenceLevel || "low";
      let finalHours = candidate.estimatedHoursPerDay || 1;

      // Only trust OCR if the value is plausible for this appliance type
      const ocrCandidate = candidate.ocrWatts && candidate.ocrWatts > 0 ? candidate.ocrWatts : evidenceWatts;
      const ocrAnchor = ocrCandidate > 0 ? applyWattageAnchor(finalName, ocrCandidate) : null;
      const ocrIsPlausible = ocrAnchor !== null && !ocrAnchor.clamped;

      if (ocrIsPlausible) {
        finalWatts = ocrCandidate;
        finalSource = "ocr";
        finalConfidence = "high";
      } else if (refinement?.verifiedWatts) {
        finalWatts = refinement.verifiedWatts;
        finalSource = candidate.brand || candidate.model ? "brand_lookup" : "ai_estimate";
        finalConfidence = refinement.verifiedConfidence;
      }

      // FINAL sanity clamp — guarantees no absurd wattages leak through
      const anchored = applyWattageAnchor(finalName, finalWatts);
      finalWatts = anchored.watts;
      if (anchored.clamped) {
        finalSource = "ai_estimate";
        finalConfidence = "low";
      }

      if (refinement?.verifiedHoursPerDay) {
        finalHours = refinement.verifiedHoursPerDay;
      }

      if (shouldDiscardCandidate(candidate, refinement, finalWatts)) {
        return [];
      }

      return [{
        ...candidate,
        name: finalName,
        notes: combineTextParts(candidate.notes, refinement?.reason),
        finalWatts,
        finalSource,
        finalConfidence,
        estimatedHoursPerDay: finalHours,
      }];
    });

    return new Response(
      JSON.stringify({
        appliances: processed,
        roomType: result.roomType || "unknown",
        overallNotes: result.overallNotes || "",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("scan-appliances error:", e);
    const status = e instanceof HttpError ? e.status : 500;
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
