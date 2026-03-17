import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, batteryStorageKwh, backupTime, solarSizeRequired, panelsRequired, solarDailyProduction, solarRechargeTime } from "@/lib/solar-calculations";
import { SOLAR_PANELS, INVERTERS, BATTERIES, autoMatchSystem } from "@/lib/solar-equipment";
import type { PlacedComponent } from "@/components/calculator/VisualDesigner";

// ─── Types ──────────────────────────────────────────────────────
interface PDFExportOptions {
  appliances: Appliance[];
  config: SystemConfig;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  location?: string;
  notes?: string;
  designerCanvasEl?: HTMLElement | null;
  threeDImageDataUrl?: string | null;
  components?: PlacedComponent[];
  roofConfig?: { type: string; widthM: number; heightM: number };
}

// ─── Constants ──────────────────────────────────────────────────
const BRAND_GREEN = [10, 107, 53] as const;
const BRAND_DARK = [10, 25, 47] as const;
const TEXT_DARK = [30, 30, 30] as const;
const TEXT_MID = [100, 100, 100] as const;
const TEXT_LIGHT = [150, 150, 150] as const;
const WHITE = [255, 255, 255] as const;
const LIGHT_BG = [248, 249, 250] as const;

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 15;
const CONTENT_W = PAGE_W - MARGIN * 2;

const naira = (n: number) => `₦${n.toLocaleString()}`;

// ─── Real Price Lookups (from equipment catalog) ────────────────
function estimatePanelPrice(watts: number, tier: string): number {
  const match = SOLAR_PANELS.find(p => p.tier === tier && p.watts === watts);
  if (match) return match.priceNaira;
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

// ─── PDF Helpers ────────────────────────────────────────────────
function addHeader(doc: jsPDF) {
  doc.setFillColor(...BRAND_DARK);
  doc.rect(0, 0, PAGE_W, 32, "F");
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(0, 32, PAGE_W, 1.5, "F");

  doc.setTextColor(...WHITE);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("CeeJay Solar", MARGIN, 14);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Professional Solar Design & Installation", MARGIN, 21);
  doc.text("Powered by Ceesol", MARGIN, 27);

  doc.setFontSize(7);
  doc.text("asaoluemmanuel2k@gmail.com", PAGE_W - MARGIN, 14, { align: "right" });
  doc.text("+234 905 047 1379", PAGE_W - MARGIN, 20, { align: "right" });
  doc.text(`Date: ${new Date().toLocaleDateString("en-GB")}`, PAGE_W - MARGIN, 26, { align: "right" });
}

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  doc.setDrawColor(220, 220, 220);
  doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
  doc.setTextColor(...TEXT_LIGHT);
  doc.setFontSize(6.5);
  doc.text("Engineer: Engr Asaolu Emmanuel | CeeJay Solar | Ceesol Energy Platform", MARGIN, PAGE_H - 9);
  doc.text(`Page ${pageNum} of ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 9, { align: "right" });
}

function sectionTitle(doc: jsPDF, y: number, title: string, emoji: string): number {
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(MARGIN, y, 3, 11, "F");
  doc.setTextColor(...TEXT_DARK);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(`${emoji}  ${title}`, MARGIN + 6, y + 8);
  doc.setDrawColor(230, 230, 230);
  doc.line(MARGIN, y + 13, PAGE_W - MARGIN, y + 13);
  return y + 17;
}

function tableRow(doc: jsPDF, y: number, label: string, value: string, highlight = false): number {
  if (highlight) {
    doc.setFillColor(232, 245, 233);
    doc.rect(MARGIN, y - 3, CONTENT_W, 9, "F");
  }
  doc.setTextColor(...TEXT_MID);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(label, MARGIN + 3, y + 2);
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.text(value, PAGE_W - MARGIN - 3, y + 2, { align: "right" });
  return y + 9;
}

function checkPageBreak(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_H - 20) {
    doc.addPage();
    addHeader(doc);
    return 40;
  }
  return y;
}

// ─── 3D Canvas Capture Helper ──────────────────────────────────
export function capture3DCanvas(): string | null {
  // Find the WebGL canvas in the DOM rendered by react-three-fiber
  const canvases = document.querySelectorAll("canvas");
  for (const c of canvases) {
    const ctx = c.getContext("webgl2") || c.getContext("webgl");
    if (ctx) {
      // Force a render to ensure the canvas has content
      try {
        return c.toDataURL("image/png");
      } catch {
        return null;
      }
    }
  }
  return null;
}

// ─── Main Export Function ───────────────────────────────────────
export async function exportFullPDF(options: PDFExportOptions): Promise<void> {
  const { appliances, config, clientName, clientEmail, clientPhone, location, notes, designerCanvasEl, threeDImageDataUrl, components, roofConfig } = options;

  const doc = new jsPDF("portrait", "mm", "a4");

  // Calculate system values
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
  const backupHours = Math.floor(backupH);
  const backupMinutes = Math.round((backupH % 1) * 60);

  // Cost estimates using real catalog prices
  const matchedPanel = SOLAR_PANELS.find(p => p.watts === config.panelWattage) || SOLAR_PANELS[4];
  const matchedInverter = INVERTERS.find(i => i.ratedKva >= invKva / 1000) || INVERTERS[5];
  const matchedBattery = BATTERIES.find(b => b.capacityAh >= 100) || BATTERIES[5];
  const panelUnitPrice = estimatePanelPrice(config.panelWattage, matchedPanel?.tier || "Mid-Range");
  const panelsCost = panelUnitPrice * numPanels;
  const inverterCost = estimateInverterPrice(invKva / 1000, matchedInverter?.tier || "Mid-Range");
  const batteryUnits = Math.max(1, Math.ceil(batAh / (matchedBattery?.capacityAh || 200)));
  const batteryUnitPrice = estimateBatteryPrice(matchedBattery);
  const batteryCost = batteryUnitPrice * batteryUnits;
  const accessoriesCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.08);
  const installationCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.12);
  const totalCost = panelsCost + inverterCost + batteryCost + accessoriesCost + installationCost;

  // Savings
  const dieselLitersPerKwh = 0.4;
  const dieselPricePerLiter = 1200;
  const monthlyKwh = dailyKwh * 30;
  const monthlyFuelCost = monthlyKwh * dieselLitersPerKwh * dieselPricePerLiter;
  const monthlySavings = monthlyFuelCost;
  const roiMonths = monthlySavings > 0 ? Math.ceil(totalCost / monthlySavings) : 0;
  const roiYears = (roiMonths / 12).toFixed(1);

  // Equipment recommendation
  const recommendations = autoMatchSystem(load, daily, config.backupHours, config.peakSunHours);
  const rec = recommendations.find(r => r.tier === "Mid-Range") || recommendations[0];

  let pageNum = 0;
  const countPages = () => {
    let p = 2; // page 1 + page 2
    if (components && components.length > 0) p++;
    if (threeDImageDataUrl || designerCanvasEl) p++;
    return p;
  };
  const totalPages = countPages();

  // ══════════════════════════════════════════════════════════════
  // PAGE 1: Proposal Summary
  // ══════════════════════════════════════════════════════════════
  pageNum++;
  addHeader(doc);
  let y = 40;

  // Title block
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(MARGIN, y, CONTENT_W, 28, 3, 3, "F");
  doc.setTextColor(...BRAND_GREEN);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Solar System Design Report", PAGE_W / 2, y + 12, { align: "center" });
  doc.setTextColor(...TEXT_MID);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("& Installation Proposal", PAGE_W / 2, y + 21, { align: "center" });
  y += 34;

  // Client info
  if (clientName || clientEmail || clientPhone || location) {
    y = sectionTitle(doc, y, "Client Information", "👤");
    if (clientName) y = tableRow(doc, y, "Client Name", clientName);
    if (clientEmail) y = tableRow(doc, y, "Email", clientEmail);
    if (clientPhone) y = tableRow(doc, y, "Phone", clientPhone);
    if (location) y = tableRow(doc, y, "Location", location);
    y += 4;
  }

  // System overview
  y = sectionTitle(doc, y, "System Overview", "⚡");
  y = tableRow(doc, y, "Daily Energy Consumption", `${dailyKwh.toFixed(1)} kWh`);
  y = tableRow(doc, y, "Peak Running Load", `${load.toLocaleString()} W`);
  y = tableRow(doc, y, "Solar Array", `${actualSolarW.toLocaleString()} W  (${numPanels} × ${config.panelWattage}W)`);
  y = tableRow(doc, y, "Inverter Size", `${(invW / 1000).toFixed(1)} kW  (${invKva} kVA)`);
  y = tableRow(doc, y, "Battery Capacity", `${batAh} Ah  (${config.voltage}V ${config.batteryType})`);
  y = tableRow(doc, y, "Battery Storage", `${batKwh} kWh`);
  y = tableRow(doc, y, "Estimated Backup Time", `${backupHours}h ${backupMinutes}m`, true);
  y = tableRow(doc, y, "Solar Recharge Time", `${rechargeH} hours`);
  y = tableRow(doc, y, "Daily Solar Production", `${(solarProd / 1000).toFixed(1)} kWh`);
  y += 4;

  // Recommended equipment summary
  if (rec) {
    y = checkPageBreak(doc, y, 55);
    y = sectionTitle(doc, y, "Recommended Equipment", "🔧");
    y = tableRow(doc, y, "Solar Panel", `${rec.panel.brand} ${rec.panel.model}  (${rec.panel.watts}W ${rec.panel.type})`);
    y = tableRow(doc, y, "Panel Quantity", `${rec.panelCount} panels  =  ${rec.totalSolarW}W total`);
    y = tableRow(doc, y, "Inverter", `${rec.inverter.brand} ${rec.inverter.model}  (${rec.inverter.ratedKva}kVA)`);
    y = tableRow(doc, y, "Battery", `${rec.battery.brand} ${rec.battery.model}  (${rec.battery.capacityAh}Ah ${rec.battery.type})`);
    y = tableRow(doc, y, "Battery Quantity", `${rec.batteryCount} units  =  ${rec.totalStorageKwh}kWh total`);
    y += 4;
  }

  // Cost estimate
  y = checkPageBreak(doc, y, 75);
  y = sectionTitle(doc, y, "Cost Estimate", "💰");
  y = tableRow(doc, y, `Solar Panels  (${numPanels} × ${config.panelWattage}W @ ${naira(panelUnitPrice)})`, naira(panelsCost));
  y = tableRow(doc, y, `Inverter  (${(invW / 1000).toFixed(1)}kW / ${invKva}kVA)`, naira(inverterCost));
  y = tableRow(doc, y, `Batteries  (${batteryUnits} × ${matchedBattery?.capacityAh || 200}Ah @ ${naira(batteryUnitPrice)})`, naira(batteryCost));
  y = tableRow(doc, y, "Accessories & Wiring  (8%)", naira(accessoriesCost));
  y = tableRow(doc, y, "Installation  (12%)", naira(installationCost));

  // Total highlight box
  doc.setFillColor(...BRAND_GREEN);
  doc.roundedRect(MARGIN, y, CONTENT_W, 12, 2, 2, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL ESTIMATED COST", MARGIN + 4, y + 8);
  doc.setFontSize(13);
  doc.text(naira(totalCost), PAGE_W - MARGIN - 4, y + 8, { align: "right" });
  y += 17;

  // Savings & ROI
  y = checkPageBreak(doc, y, 50);
  y = sectionTitle(doc, y, "Savings & ROI", "📊");
  y = tableRow(doc, y, "Monthly Generator Cost (Diesel)", naira(Math.round(monthlyFuelCost)));
  y = tableRow(doc, y, "Monthly Solar Savings", naira(Math.round(monthlySavings)), true);
  y = tableRow(doc, y, "Annual Savings", naira(Math.round(monthlySavings * 12)));
  y = tableRow(doc, y, "Payback Period", `${roiYears} years  (${roiMonths} months)`);
  y = tableRow(doc, y, "25-Year Net Profit", naira(Math.round(monthlySavings * 12 * 25 - totalCost)));

  addFooter(doc, pageNum, totalPages);

  // ══════════════════════════════════════════════════════════════
  // PAGE 2: Appliance Load Details
  // ══════════════════════════════════════════════════════════════
  doc.addPage();
  pageNum++;
  addHeader(doc);
  y = 40;
  y = sectionTitle(doc, y, "Appliance Load Analysis", "📋");

  // Table header
  doc.setFillColor(...BRAND_DARK);
  doc.rect(MARGIN, y, CONTENT_W, 7, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  const colX = [MARGIN + 3, MARGIN + 82, MARGIN + 102, MARGIN + 126, MARGIN + 152];
  doc.text("Appliance", colX[0], y + 5);
  doc.text("Qty", colX[1], y + 5);
  doc.text("Watts", colX[2], y + 5);
  doc.text("Hrs/Day", colX[3], y + 5);
  doc.text("Wh/Day", colX[4], y + 5);
  y += 9;

  appliances.forEach((a, i) => {
    y = checkPageBreak(doc, y, 7);
    if (i % 2 === 0) {
      doc.setFillColor(...LIGHT_BG);
      doc.rect(MARGIN, y - 3, CONTENT_W, 7, "F");
    }
    doc.setTextColor(...TEXT_DARK);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text((a.name || "Unnamed").slice(0, 35), colX[0], y + 2);
    doc.text(String(a.quantity), colX[1], y + 2);
    doc.text(String(a.watts), colX[2], y + 2);
    doc.text(String(a.hoursPerDay), colX[3], y + 2);
    doc.setFont("helvetica", "bold");
    doc.text((a.quantity * a.watts * a.hoursPerDay).toLocaleString(), colX[4], y + 2);
    y += 7;
  });

  // Totals row
  y += 2;
  doc.setFillColor(232, 245, 233);
  doc.rect(MARGIN, y - 3, CONTENT_W, 9, "F");
  doc.setTextColor(...BRAND_GREEN);
  doc.setFontSize(8.5);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL", colX[0], y + 3);
  doc.text(`${load.toLocaleString()} W`, colX[2], y + 3);
  doc.text(`${daily.toLocaleString()} Wh`, colX[4], y + 3);
  y += 14;

  // Notes
  if (notes) {
    y = checkPageBreak(doc, y, 25);
    y = sectionTitle(doc, y, "Notes", "📝");
    doc.setTextColor(...TEXT_MID);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    const noteLines = doc.splitTextToSize(notes, CONTENT_W - 10);
    doc.text(noteLines, MARGIN + 5, y + 2);
    y += noteLines.length * 4 + 8;
  }

  addFooter(doc, pageNum, totalPages);

  // ══════════════════════════════════════════════════════════════
  // PAGE 3: BOM (if components exist)
  // ══════════════════════════════════════════════════════════════
  if (components && components.length > 0) {
    doc.addPage();
    pageNum++;
    addHeader(doc);
    y = 40;
    y = sectionTitle(doc, y, "Bill of Materials", "📦");

    const grouped = components.reduce<Record<string, { count: number; comp: PlacedComponent }>>((acc, c) => {
      const key = c.label;
      if (!acc[key]) acc[key] = { count: 0, comp: c };
      acc[key].count++;
      return acc;
    }, {});
    const items = Object.values(grouped).sort((a, b) => a.comp.type.localeCompare(b.comp.type));

    // BOM table header
    doc.setFillColor(...BRAND_DARK);
    doc.rect(MARGIN, y, CONTENT_W, 7, "F");
    doc.setTextColor(...WHITE);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("#", MARGIN + 3, y + 5);
    doc.text("Component", MARGIN + 12, y + 5);
    doc.text("Type", MARGIN + 90, y + 5);
    doc.text("Specs", MARGIN + 120, y + 5);
    doc.text("Qty", PAGE_W - MARGIN - 5, y + 5, { align: "right" });
    y += 9;

    items.forEach((item, i) => {
      y = checkPageBreak(doc, y, 7);
      if (i % 2 === 0) {
        doc.setFillColor(...LIGHT_BG);
        doc.rect(MARGIN, y - 3, CONTENT_W, 7, "F");
      }
      doc.setTextColor(...TEXT_DARK);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text(String(i + 1), MARGIN + 3, y + 2);
      doc.text(item.comp.label.slice(0, 30), MARGIN + 12, y + 2);
      doc.text(item.comp.type.replace("-", " "), MARGIN + 90, y + 2);
      doc.text((item.comp.specs || "—").slice(0, 25), MARGIN + 120, y + 2);
      doc.setFont("helvetica", "bold");
      doc.text(String(item.count), PAGE_W - MARGIN - 5, y + 2, { align: "right" });
      y += 7;
    });

    if (roofConfig) {
      y += 8;
      y = sectionTitle(doc, y, "Roof Configuration", "🏠");
      y = tableRow(doc, y, "Roof Type", roofConfig.type.charAt(0).toUpperCase() + roofConfig.type.slice(1));
      y = tableRow(doc, y, "Dimensions", `${roofConfig.widthM}m × ${roofConfig.heightM}m`);
      y = tableRow(doc, y, "Available Area", `${(roofConfig.widthM * roofConfig.heightM).toFixed(1)} m²`);
    }

    addFooter(doc, pageNum, totalPages);
  }

  // ══════════════════════════════════════════════════════════════
  // PAGE: 3D Installation View + Designer Layout
  // ══════════════════════════════════════════════════════════════
  const has3D = !!threeDImageDataUrl;
  const hasDesigner = !!designerCanvasEl;

  if (has3D || hasDesigner) {
    doc.addPage();
    pageNum++;
    addHeader(doc);
    y = 40;

    // 3D Installation View
    if (has3D && threeDImageDataUrl) {
      y = sectionTitle(doc, y, "3D Installation Preview", "🏠");

      try {
        const imgW = CONTENT_W;
        // Create a temp image to get aspect ratio
        const img = new Image();
        img.src = threeDImageDataUrl;
        const aspectRatio = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.6;
        const imgH = imgW * aspectRatio;
        const maxImgH = has3D && hasDesigner ? (PAGE_H - y - 80) / 2 : PAGE_H - y - 30;
        const finalH = Math.min(imgH, maxImgH);

        // Add a subtle border
        doc.setDrawColor(220, 220, 220);
        doc.roundedRect(MARGIN - 0.5, y - 0.5, imgW + 1, finalH + 1, 2, 2, "S");
        doc.addImage(threeDImageDataUrl, "PNG", MARGIN, y, imgW, finalH);
        y += finalH + 4;

        doc.setTextColor(...TEXT_LIGHT);
        doc.setFontSize(6.5);
        doc.text("3D visualization generated by CeeSol Solar Design Platform", PAGE_W / 2, y, { align: "center" });
        y += 10;
      } catch (err) {
        console.error("Failed to add 3D image to PDF:", err);
      }
    }

    // Designer Canvas capture
    if (hasDesigner && designerCanvasEl) {
      y = checkPageBreak(doc, y, 120);
      y = sectionTitle(doc, y, "Visual Design Layout", "🎨");

      try {
        const canvas = await html2canvas(designerCanvasEl, {
          backgroundColor: "#0a1210",
          scale: 2,
          useCORS: true,
          logging: false,
        });

        const imgData = canvas.toDataURL("image/png");
        const imgW = CONTENT_W;
        const imgH = (canvas.height / canvas.width) * imgW;
        const maxImgH = PAGE_H - y - 25;
        const finalH = Math.min(imgH, maxImgH);

        doc.setDrawColor(220, 220, 220);
        doc.roundedRect(MARGIN - 0.5, y - 0.5, imgW + 1, finalH + 1, 2, 2, "S");
        doc.addImage(imgData, "PNG", MARGIN, y, imgW, finalH);
        y += finalH + 4;

        doc.setTextColor(...TEXT_LIGHT);
        doc.setFontSize(6.5);
        doc.text("Layout from CeeSol Visual Designer", PAGE_W / 2, y, { align: "center" });
      } catch (err) {
        console.error("Failed to capture designer canvas:", err);
      }
    }

    addFooter(doc, pageNum, totalPages);
  }

  // Save
  const fileName = clientName
    ? `CeeJay-Solar-Proposal-${clientName.replace(/\s+/g, "-")}.pdf`
    : `CeeJay-Solar-Report-${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(fileName);
}
