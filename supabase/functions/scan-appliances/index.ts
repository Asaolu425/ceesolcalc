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

1. **Count EVERY visible appliance** — even partially visible ones. Include wall-mounted, ceiling-mounted, and floor-standing items.
2. **Check for multiples** — count identical items (e.g., 4 LED bulbs on a ceiling, 2 fans).
3. **Look for hidden appliances** — chargers plugged into outlets, routers on shelves, decoders near TVs, UPS units under desks.
4. **Assess the SIZE of each appliance** to pick the right wattage sub-category (e.g., 32" vs 55" TV, single vs double door fridge).
5. **Read ALL text on labels** — wattage, voltage, current, model numbers, energy ratings.
6. **For inverter/energy-efficient models**: Note reduced wattage vs conventional.
7. **Nigerian usage context**: Estimate hours based on typical Nigerian household patterns (e.g., fans run 10-18hrs, fridge 24hrs but compressor cycles ~8hrs equivalent, TV 6-10hrs, lights 6-10hrs).
8. **If multiple similar items visible**, list each separately with individual quantities.
9. **Never skip an appliance** — even if confidence is low, include it.
10. **For rooms with obvious missing appliances** (e.g., kitchen with no fridge visible), do NOT add imaginary items — only report what you SEE.`;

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

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this image with extreme thoroughness. 

STEP 1: Scan the ENTIRE image systematically — left to right, top to bottom, foreground to background.
STEP 2: For EACH appliance found:
  - Try to read any power label, nameplate, or sticker (Watts, Volts, Amps, BTU, HP)
  - Identify brand logo or name
  - Estimate physical size (screen inches, fridge liters, fan inches, AC HP)
  - Determine the specific subcategory from the database
STEP 3: Check for commonly missed items: light bulbs, chargers in outlets, routers, decoders, extension boards, wall clocks, security cameras.
STEP 4: Count duplicates carefully (e.g., number of bulbs on ceiling, chairs with phone chargers).

Return ALL detected appliances with maximum detail.`,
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
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited. Please wait a moment and try again." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI service temporarily unavailable." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI analysis failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall) {
      return new Response(
        JSON.stringify({ error: "No appliances could be detected", appliances: [], roomType: "unknown", overallNotes: "" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = JSON.parse(toolCall.function.arguments);

    // Post-process: apply best wattage from the hybrid pipeline
    const processed = (result.appliances || []).map((a: any) => {
      let finalWatts = a.detectedWatts;
      let finalSource = a.source;
      let finalConfidence = a.confidenceLevel;

      // If OCR found exact wattage, prefer it
      if (a.ocrWatts && a.ocrWatts > 0) {
        finalWatts = a.ocrWatts;
        finalSource = "ocr";
        finalConfidence = "high";
      }

      return {
        ...a,
        brand: a.brand || "",
        model: a.model || "",
        notes: a.notes || "",
        subcategory: a.subcategory || "",
        finalWatts,
        finalSource,
        finalConfidence,
      };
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
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
