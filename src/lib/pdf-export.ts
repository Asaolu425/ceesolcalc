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
  components?: PlacedComponent[];
  roofConfig?: { type: string; widthM: number; heightM: number };
}

// ─── Constants ──────────────────────────────────────────────────
const BRAND_GREEN = [10, 107, 53] as const;
const BRAND_DARK = [10, 25, 47] as const;
const BRAND_CYAN = [100, 255, 218] as const;
const BRAND_GOLD = [255, 215, 0] as const;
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

// ─── Price Estimators (mirror Dashboard.tsx) ────────────────────
function estimatePanelPrice(watts: number, tier: string): number {
  if (tier === "Premium") return 250000;
  if (tier === "Mid-Range") return watts >= 580 ? 160000 : 130000;
  return watts >= 400 ? 100000 : 85000;
}

function estimateInverterPrice(kva: number, tier: string): number {
  if (tier === "Premium") return kva >= 5 ? 1200000 : 900000;
  if (tier === "Mid-Range") {
    if (kva >= 12) return 2200000;
    if (kva >= 8) return 1500000;
    if (kva >= 5) return 850000;
    return 650000;
  }
  return kva >= 5 ? 500000 : 350000;
}

function estimateBatteryPrice(bat: typeof BATTERIES[0]): number {
  if (bat.type.includes("Lithium")) {
    if (bat.capacityAh >= 200) return 850000;
    if (bat.capacityAh >= 120) return 550000;
    return 450000;
  }
  if (bat.type === "Tubular") return 100000;
  return 120000;
}

// ─── PDF Helpers ────────────────────────────────────────────────
function addHeader(doc: jsPDF) {
  // Header bar
  doc.setFillColor(...BRAND_DARK);
  doc.rect(0, 0, PAGE_W, 35, "F");
  
  // Accent line
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(0, 35, PAGE_W, 2, "F");

  doc.setTextColor(...WHITE);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("CeeJay Solar", MARGIN, 16);
  
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text("Professional Solar Design & Installation", MARGIN, 24);
  doc.text("Powered by Ceesol", MARGIN, 30);

  // Right side info
  doc.setFontSize(8);
  doc.text("asaoluemmanuel2k@gmail.com", PAGE_W - MARGIN, 16, { align: "right" });
  doc.text("+234 905 047 1379", PAGE_W - MARGIN, 22, { align: "right" });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, PAGE_W - MARGIN, 28, { align: "right" });
}

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  doc.setDrawColor(220, 220, 220);
  doc.line(MARGIN, PAGE_H - 15, PAGE_W - MARGIN, PAGE_H - 15);
  doc.setTextColor(...TEXT_LIGHT);
  doc.setFontSize(7);
  doc.text("Engineer: Engr Asaolu Emmanuel | CeeJay Solar | Ceesol Energy Platform", MARGIN, PAGE_H - 10);
  doc.text(`Page ${pageNum} of ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 10, { align: "right" });
  doc.text(`© ${new Date().getFullYear()} CeeJay Solar. All rights reserved.`, PAGE_W / 2, PAGE_H - 10, { align: "center" });
}

function sectionTitle(doc: jsPDF, y: number, title: string, emoji: string): number {
  doc.setFillColor(...BRAND_GREEN);
  doc.rect(MARGIN, y, 3, 12, "F");
  doc.setTextColor(...TEXT_DARK);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(`${emoji} ${title}`, MARGIN + 7, y + 9);
  doc.setDrawColor(230, 230, 230);
  doc.line(MARGIN, y + 15, PAGE_W - MARGIN, y + 15);
  return y + 20;
}

function tableRow(doc: jsPDF, y: number, label: string, value: string, highlight = false): number {
  if (highlight) {
    doc.setFillColor(232, 245, 233);
    doc.rect(MARGIN, y - 4, CONTENT_W, 10, "F");
  }
  doc.setTextColor(...TEXT_MID);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(label, MARGIN + 3, y + 2);
  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.text(value, PAGE_W - MARGIN - 3, y + 2, { align: "right" });
  return y + 10;
}

function checkPageBreak(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > PAGE_H - 25) {
    doc.addPage();
    addHeader(doc);
    return 45;
  }
  return y;
}

// ─── Main Export Function ───────────────────────────────────────
export async function exportFullPDF(options: PDFExportOptions): Promise<void> {
  const { appliances, config, clientName, clientEmail, clientPhone, location, notes, designerCanvasEl, components, roofConfig } = options;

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

  // Cost estimates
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

  let totalPages = 3; // estimate
  if (designerCanvasEl) totalPages++;
  if (components && components.length > 0) totalPages++;

  // ══════════════════════════════════════════════════════════════
  // PAGE 1: Cover / Proposal Summary
  // ══════════════════════════════════════════════════════════════
  addHeader(doc);
  let y = 45;

  // Title
  doc.setFillColor(248, 249, 250);
  doc.roundedRect(MARGIN, y, CONTENT_W, 35, 3, 3, "F");
  doc.setTextColor(...BRAND_GREEN);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("Solar System Design Report", PAGE_W / 2, y + 15, { align: "center" });
  doc.setTextColor(...TEXT_MID);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("& Installation Proposal", PAGE_W / 2, y + 25, { align: "center" });
  y += 42;

  // Client info
  if (clientName || clientEmail || clientPhone || location) {
    y = sectionTitle(doc, y, "Client Information", "👤");
    if (clientName) y = tableRow(doc, y, "Client Name", clientName);
    if (clientEmail) y = tableRow(doc, y, "Email", clientEmail);
    if (clientPhone) y = tableRow(doc, y, "Phone", clientPhone);
    if (location) y = tableRow(doc, y, "Location", location);
    y += 5;
  }

  // System overview
  y = sectionTitle(doc, y, "System Overview", "⚡");
  y = tableRow(doc, y, "Daily Energy Consumption", `${dailyKwh.toFixed(1)} kWh`);
  y = tableRow(doc, y, "Peak Running Load", `${load.toLocaleString()} W`);
  y = tableRow(doc, y, "Solar Array", `${actualSolarW.toLocaleString()} W (${numPanels} × ${config.panelWattage}W)`);
  y = tableRow(doc, y, "Inverter Size", `${(invW / 1000).toFixed(1)} kW (${invKva} kVA)`);
  y = tableRow(doc, y, "Battery Capacity", `${batAh} Ah (${config.voltage}V ${config.batteryType})`);
  y = tableRow(doc, y, "Battery Storage", `${batKwh} kWh`);
  y = tableRow(doc, y, "Estimated Backup Time", `${backupHours}h ${backupMinutes}m`, true);
  y = tableRow(doc, y, "Solar Recharge Time", `${rechargeH} hours`);
  y = tableRow(doc, y, "Daily Solar Production", `${Math.round(solarProd / 1000)} kWh`);
  y += 5;

  // Cost estimate
  y = checkPageBreak(doc, y, 80);
  y = sectionTitle(doc, y, "Cost Estimate", "💰");
  y = tableRow(doc, y, `Solar Panels (${numPanels} × ${config.panelWattage}W)`, naira(panelsCost));
  y = tableRow(doc, y, `Inverter (${(invW / 1000).toFixed(1)}kW)`, naira(inverterCost));
  y = tableRow(doc, y, `Battery (${batteryUnits} × ${matchedBattery?.capacityAh || 200}Ah)`, naira(batteryCost));
  y = tableRow(doc, y, "Accessories & Wiring", naira(accessoriesCost));
  y = tableRow(doc, y, "Installation", naira(installationCost));

  // Total highlight box
  doc.setFillColor(...BRAND_GREEN);
  doc.roundedRect(MARGIN, y, CONTENT_W, 14, 2, 2, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL ESTIMATED COST", MARGIN + 5, y + 10);
  doc.setFontSize(14);
  doc.text(naira(totalCost), PAGE_W - MARGIN - 5, y + 10, { align: "right" });
  y += 20;

  // Savings
  y = checkPageBreak(doc, y, 50);
  y = sectionTitle(doc, y, "Savings & ROI", "📊");
  y = tableRow(doc, y, "Monthly Generator Cost (Diesel)", naira(Math.round(monthlyFuelCost)));
  y = tableRow(doc, y, "Monthly Solar Savings", naira(Math.round(monthlySavings)), true);
  y = tableRow(doc, y, "Annual Savings", naira(Math.round(monthlySavings * 12)));
  y = tableRow(doc, y, "Payback Period", `${roiYears} years (${roiMonths} months)`);
  y = tableRow(doc, y, "25-Year Net Profit", naira(Math.round(monthlySavings * 12 * 25 - totalCost)));

  addFooter(doc, 1, totalPages);

  // ══════════════════════════════════════════════════════════════
  // PAGE 2: Appliance Load Details
  // ══════════════════════════════════════════════════════════════
  doc.addPage();
  addHeader(doc);
  y = 45;
  y = sectionTitle(doc, y, "Appliance Load Analysis", "📋");

  // Table header
  doc.setFillColor(...BRAND_DARK);
  doc.rect(MARGIN, y, CONTENT_W, 8, "F");
  doc.setTextColor(...WHITE);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  const colX = [MARGIN + 3, MARGIN + 80, MARGIN + 100, MARGIN + 125, MARGIN + 150];
  doc.text("Appliance", colX[0], y + 6);
  doc.text("Qty", colX[1], y + 6);
  doc.text("Watts", colX[2], y + 6);
  doc.text("Hrs/Day", colX[3], y + 6);
  doc.text("Wh/Day", colX[4], y + 6);
  y += 10;

  appliances.forEach((a, i) => {
    y = checkPageBreak(doc, y, 8);
    if (i % 2 === 0) {
      doc.setFillColor(...LIGHT_BG);
      doc.rect(MARGIN, y - 3, CONTENT_W, 8, "F");
    }
    doc.setTextColor(...TEXT_DARK);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(a.name || "Unnamed", colX[0], y + 3);
    doc.text(String(a.quantity), colX[1], y + 3);
    doc.text(String(a.watts), colX[2], y + 3);
    doc.text(String(a.hoursPerDay), colX[3], y + 3);
    doc.setFont("helvetica", "bold");
    doc.text((a.quantity * a.watts * a.hoursPerDay).toLocaleString(), colX[4], y + 3);
    y += 8;
  });

  // Totals
  y += 3;
  doc.setFillColor(232, 245, 233);
  doc.rect(MARGIN, y - 3, CONTENT_W, 10, "F");
  doc.setTextColor(...BRAND_GREEN);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL", colX[0], y + 4);
  doc.text(`${load.toLocaleString()} W`, colX[2], y + 4);
  doc.text(`${daily.toLocaleString()} Wh`, colX[4], y + 4);
  y += 15;

  // Equipment recommendation
  y = checkPageBreak(doc, y, 60);
  y = sectionTitle(doc, y, "Recommended Equipment", "🔧");
  
  const recommendations = autoMatchSystem(load, daily, config.backupHours, config.peakSunHours);
  if (recommendations.length > 0) {
    const rec = recommendations.find(r => r.tier === "Mid-Range") || recommendations[0];
    y = tableRow(doc, y, "Panel", `${rec.panel.brand} ${rec.panel.model} (${rec.panel.watts}W ${rec.panel.type})`);
    y = tableRow(doc, y, "Panel Count", `${rec.panelCount} × ${rec.panel.watts}W = ${rec.totalSolarW}W`);
    y = tableRow(doc, y, "Inverter", `${rec.inverter.brand} ${rec.inverter.model} (${rec.inverter.ratedKva}kVA ${rec.inverter.type})`);
    y = tableRow(doc, y, "Battery", `${rec.battery.brand} ${rec.battery.model} (${rec.battery.capacityAh}Ah ${rec.battery.type})`);
    y = tableRow(doc, y, "Battery Count", `${rec.batteryCount} × ${rec.battery.energyKwh}kWh = ${rec.totalStorageKwh}kWh`);
  }

  if (notes) {
    y += 5;
    y = checkPageBreak(doc, y, 30);
    y = sectionTitle(doc, y, "Notes", "📝");
    doc.setTextColor(...TEXT_MID);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const noteLines = doc.splitTextToSize(notes, CONTENT_W - 10);
    doc.text(noteLines, MARGIN + 5, y + 3);
  }

  addFooter(doc, 2, totalPages);

  // ══════════════════════════════════════════════════════════════
  // PAGE 3: BOM (if components exist)
  // ══════════════════════════════════════════════════════════════
  if (components && components.length > 0) {
    doc.addPage();
    addHeader(doc);
    y = 45;
    y = sectionTitle(doc, y, "Bill of Materials", "📋");

    const grouped = components.reduce<Record<string, { count: number; comp: PlacedComponent }>>((acc, c) => {
      const key = c.label;
      if (!acc[key]) acc[key] = { count: 0, comp: c };
      acc[key].count++;
      return acc;
    }, {});
    const items = Object.values(grouped).sort((a, b) => a.comp.type.localeCompare(b.comp.type));

    // BOM table header
    doc.setFillColor(...BRAND_DARK);
    doc.rect(MARGIN, y, CONTENT_W, 8, "F");
    doc.setTextColor(...WHITE);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("#", MARGIN + 3, y + 6);
    doc.text("Component", MARGIN + 12, y + 6);
    doc.text("Type", MARGIN + 90, y + 6);
    doc.text("Specs", MARGIN + 120, y + 6);
    doc.text("Qty", PAGE_W - MARGIN - 5, y + 6, { align: "right" });
    y += 10;

    items.forEach((item, i) => {
      y = checkPageBreak(doc, y, 8);
      if (i % 2 === 0) {
        doc.setFillColor(...LIGHT_BG);
        doc.rect(MARGIN, y - 3, CONTENT_W, 8, "F");
      }
      doc.setTextColor(...TEXT_DARK);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text(String(i + 1), MARGIN + 3, y + 3);
      doc.text(item.comp.label.slice(0, 30), MARGIN + 12, y + 3);
      doc.text(item.comp.type.replace("-", " "), MARGIN + 90, y + 3);
      doc.text((item.comp.specs || "—").slice(0, 25), MARGIN + 120, y + 3);
      doc.setFont("helvetica", "bold");
      doc.text(String(item.count), PAGE_W - MARGIN - 5, y + 3, { align: "right" });
      y += 8;
    });

    if (roofConfig) {
      y += 10;
      y = sectionTitle(doc, y, "Roof Configuration", "🏠");
      y = tableRow(doc, y, "Roof Type", roofConfig.type.charAt(0).toUpperCase() + roofConfig.type.slice(1));
      y = tableRow(doc, y, "Dimensions", `${roofConfig.widthM}m × ${roofConfig.heightM}m`);
      y = tableRow(doc, y, "Available Area", `${(roofConfig.widthM * roofConfig.heightM).toFixed(1)} m²`);
    }

    addFooter(doc, 3, totalPages);
  }

  // ══════════════════════════════════════════════════════════════
  // PAGE: Visual Designer Layout (canvas capture)
  // ══════════════════════════════════════════════════════════════
  if (designerCanvasEl) {
    try {
      const canvas = await html2canvas(designerCanvasEl, {
        backgroundColor: "#0a1210",
        scale: 2,
        useCORS: true,
        logging: false,
      });
      
      doc.addPage();
      addHeader(doc);
      y = 45;
      y = sectionTitle(doc, y, "Visual Design Layout", "🎨");

      const imgData = canvas.toDataURL("image/png");
      const imgW = CONTENT_W;
      const imgH = (canvas.height / canvas.width) * imgW;
      const maxImgH = PAGE_H - y - 30;
      const finalH = Math.min(imgH, maxImgH);
      
      doc.addImage(imgData, "PNG", MARGIN, y, imgW, finalH);
      y += finalH + 5;

      doc.setTextColor(...TEXT_LIGHT);
      doc.setFontSize(7);
      doc.text("Auto-generated layout from CeeSol Visual Designer", PAGE_W / 2, y, { align: "center" });

      addFooter(doc, totalPages, totalPages);
    } catch (err) {
      console.error("Failed to capture designer canvas:", err);
    }
  }

  // Save
  const fileName = clientName
    ? `CeeJay-Solar-Proposal-${clientName.replace(/\s+/g, "-")}.pdf`
    : `CeeJay-Solar-Report-${new Date().toISOString().slice(0, 10)}.pdf`;
  
  doc.save(fileName);
}
