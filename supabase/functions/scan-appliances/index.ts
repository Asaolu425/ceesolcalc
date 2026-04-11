import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are an expert appliance energy analyst specializing in the Nigerian market. You analyze images of appliances/rooms and extract detailed information for solar sizing.

For each appliance you detect in the image, provide:
1. **name**: The appliance type (e.g., "Standing Fan", "Air Conditioner (1.5HP)")
2. **brand**: Brand name if visible (e.g., "Samsung", "LG", "Hisense", "Thermocool")
3. **model**: Model number if visible
4. **detectedWatts**: Your best wattage estimate
5. **ocrWatts**: If you can read a power label showing Watts, Voltage, or Current, extract it. If only V and A are visible, calculate W = V × A.
6. **confidenceLevel**: "high" if you read exact specs from a label, "medium" if you identified the brand/model, "low" if it's a general category estimate
7. **source**: "ocr" if from label reading, "brand_lookup" if from brand/model identification, "ai_estimate" if from visual category detection
8. **quantity**: How many of this exact appliance you see (default 1)
9. **estimatedHoursPerDay**: Typical daily usage hours in a Nigerian household
10. **notes**: Any relevant observations (e.g., "Label shows 220V 5.5A", "Appears to be inverter-type")

Nigerian market context:
- Standing/Pedestal fan: 55-75W
- Ceiling fan: 60-80W
- Table fan: 35-50W
- Air Conditioner 1HP: 900-1100W
- Air Conditioner 1.5HP: 1100-1350W
- Air Conditioner 2HP: 1600-2000W
- Inverter AC 1.5HP: 800-1000W
- LED TV 32": 40-65W
- LED TV 43": 70-110W
- LED TV 55": 100-150W
- Refrigerator (table-top): 60-100W
- Refrigerator (single door): 100-150W
- Refrigerator (double door): 150-250W
- Deep Freezer: 150-250W
- Laptop: 45-65W
- Desktop Computer: 150-300W
- WiFi Router: 8-15W
- Phone Charger: 5-20W
- LED Bulb: 5-15W
- Pressing Iron: 800-1200W
- Electric Kettle: 1200-2000W
- Microwave: 800-1200W
- Washing Machine: 300-500W
- Water Pump 0.5HP: 350-400W
- Water Pump 1HP: 700-800W
- Blender: 250-400W
- DSTV/GOtv Decoder: 25-35W
- Security Camera: 10-20W

IMPORTANT: Be thorough but accurate. If unsure about an appliance, include it with "low" confidence. Never miss visible appliances. If no appliances are detected, return an empty array.`;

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
                  text: "Analyze this image. Detect ALL appliances visible. For each one, read any power labels (Watts, Voltage, Current) if visible. Identify brands and models if possible. Return structured data.",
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
          tools: [
            {
              type: "function",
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
                          name: { type: "string", description: "Appliance name with size/capacity if known" },
                          brand: { type: "string", description: "Brand name if visible, empty string if not" },
                          model: { type: "string", description: "Model number if visible, empty string if not" },
                          detectedWatts: { type: "number", description: "Best wattage estimate" },
                          ocrWatts: { type: "number", description: "Wattage read from label (0 if not readable)" },
                          confidenceLevel: { type: "string", enum: ["high", "medium", "low"] },
                          source: { type: "string", enum: ["ocr", "brand_lookup", "ai_estimate"] },
                          quantity: { type: "number", description: "Number of this appliance visible" },
                          estimatedHoursPerDay: { type: "number", description: "Typical daily usage hours" },
                          notes: { type: "string", description: "Additional observations about the appliance" },
                        },
                        required: ["name", "detectedWatts", "confidenceLevel", "source", "quantity", "estimatedHoursPerDay"],
                        additionalProperties: false,
                      },
                    },
                    roomType: { type: "string", description: "Type of room detected (e.g., living room, kitchen, bedroom, office)" },
                    overallNotes: { type: "string", description: "General observations about the space and appliances" },
                  },
                  required: ["appliances"],
                  additionalProperties: false,
                },
              },
            },
          ],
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
