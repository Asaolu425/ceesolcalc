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
const CG = [10, 107, 53] as const;   // brand green
const CD = [10, 25, 47] as const;    // brand dark
const TD = [35, 35, 35] as const;    // text dark
const TM = [110, 110, 110] as const; // text mid
const TL = [160, 160, 160] as const; // text light
const WH = [255, 255, 255] as const;
const LB = [246, 248, 250] as const; // light bg
const HL = [228, 243, 230] as const; // highlight green bg

const PW = 210;  // page width
const PH = 297;  // page height
const M = 18;    // margin
const CW = PW - M * 2; // content width
const LH = 5.5;  // line height for table rows
const COL_VAL = PW - M; // right edge for values

const fmt = (n: number) => n.toLocaleString("en-NG");
const naira = (n: number) => `₦${fmt(n)}`;

// ─── Real Price Lookups ─────────────────────────────────────────
function getPanelPrice(watts: number, tier: string): number {
  const m = SOLAR_PANELS.find(p => p.tier === tier && p.watts === watts);
  if (m) return m.priceNaira;
  const tp = SOLAR_PANELS.filter(p => p.tier === tier);
  return tp.length ? tp[0].priceNaira : 140_000;
}
function getInverterPrice(kva: number, tier: string): number {
  const m = INVERTERS.find(i => i.tier === tier && i.ratedKva >= kva);
  if (m) return m.priceNaira;
  const ti = INVERTERS.filter(i => i.tier === tier).sort((a, b) => b.ratedKva - a.ratedKva);
  return ti.length ? ti[0].priceNaira : 530_000;
}
function getBatteryPrice(bat: typeof BATTERIES[0]): number {
  return bat.priceNaira;
}

// ─── PDF Drawing Helpers ────────────────────────────────────────
function header(d: jsPDF) {
  d.setFillColor(...CD);
  d.rect(0, 0, PW, 28, "F");
  d.setFillColor(...CG);
  d.rect(0, 28, PW, 1.2, "F");

  d.setTextColor(...WH);
  d.setFontSize(14);
  d.setFont("helvetica", "bold");
  d.text("CEEJAY SOLAR", M, 12);
  d.setFontSize(7.5);
  d.setFont("helvetica", "normal");
  d.text("Professional Solar Design & Installation  |  Powered by Ceesol", M, 19);
  d.text("asaoluemmanuel2k@gmail.com  |  +234 905 047 1379", M, 25);

  d.setFontSize(7);
  d.text(new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), PW - M, 25, { align: "right" });
}

function footer(d: jsPDF, pg: number, total: number) {
  d.setDrawColor(210, 210, 210);
  d.line(M, PH - 12, PW - M, PH - 12);
  d.setTextColor(...TL);
  d.setFontSize(6);
  d.text("Engr. Asaolu Emmanuel  |  CeeJay Solar  |  Ceesol Energy Platform", M, PH - 7);
  d.text(`Page ${pg} / ${total}`, PW - M, PH - 7, { align: "right" });
}

function section(d: jsPDF, y: number, title: string): number {
  d.setFillColor(...CG);
  d.rect(M, y, 2.5, 9, "F");
  d.setTextColor(...TD);
  d.setFontSize(11);
  d.setFont("helvetica", "bold");
  d.text(title, M + 6, y + 7);
  d.setDrawColor(225, 225, 225);
  d.line(M, y + 11, PW - M, y + 11);
  return y + 15;
}

function row(d: jsPDF, y: number, label: string, value: string, hl = false): number {
  if (hl) {
    d.setFillColor(...HL);
    d.rect(M, y - 1, CW, LH + 2, "F");
  }
  d.setTextColor(...TM);
  d.setFontSize(8);
  d.setFont("helvetica", "normal");
  d.text(label, M + 4, y + 3.5);
  d.setTextColor(...TD);
  d.setFont("helvetica", "bold");
  d.setFontSize(8);
  d.text(value, COL_VAL - 4, y + 3.5, { align: "right" });
  return y + LH + 2;
}

function rowDot(d: jsPDF, y: number, label: string, value: string): number {
  d.setTextColor(...TM);
  d.setFontSize(7.5);
  d.setFont("helvetica", "normal");
  d.text(label, M + 4, y + 3);
  // dotted leader
  const lw = d.getTextWidth(label);
  const vw = d.getTextWidth(value);
  const startX = M + 4 + lw + 2;
  const endX = COL_VAL - 4 - vw - 2;
  if (endX > startX) {
    d.setDrawColor(200, 200, 200);
    d.setLineDashPattern([0.5, 1.5], 0);
    d.line(startX, y + 2, endX, y + 2);
    d.setLineDashPattern([], 0);
  }
  d.setTextColor(...TD);
  d.setFont("helvetica", "bold");
  d.text(value, COL_VAL - 4, y + 3, { align: "right" });
  return y + LH + 1;
}

function pgBreak(d: jsPDF, y: number, need: number): number {
  if (y + need > PH - 18) {
    d.addPage();
    header(d);
    return 36;
  }
  return y;
}

// ─── 3D Canvas Capture ──────────────────────────────────────────
export function capture3DCanvas(): string | null {
  const allCanvas = document.querySelectorAll("canvas");
  for (const c of allCanvas) {
    // Check if it's a WebGL canvas by looking at attributes set by r3f
    if (c.getAttribute("data-engine") || c.style.display !== "none") {
      try {
        const dataUrl = c.toDataURL("image/png");
        // Verify it's not blank (a blank canvas data URL is very short)
        if (dataUrl.length > 1000) return dataUrl;
      } catch { /* cross-origin or tainted */ }
    }
  }
  return null;
}

// ─── Main Export ────────────────────────────────────────────────
export async function exportFullPDF(opts: PDFExportOptions): Promise<void> {
  const { appliances, config, clientName, clientEmail, clientPhone, location, notes, designerCanvasEl, threeDImageDataUrl, components, roofConfig } = opts;

  const doc = new jsPDF("portrait", "mm", "a4");

  // ── Calculations ──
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
  const bHrs = Math.floor(backupH);
  const bMin = Math.round((backupH % 1) * 60);

  // ── Prices ──
  const matchedPanel = SOLAR_PANELS.find(p => p.watts === config.panelWattage) || SOLAR_PANELS[4];
  const matchedInverter = INVERTERS.find(i => i.ratedKva >= invKva / 1000) || INVERTERS[5];
  const matchedBattery = BATTERIES.find(b => b.capacityAh >= 100) || BATTERIES[5];

  const panelUP = getPanelPrice(config.panelWattage, matchedPanel?.tier || "Mid-Range");
  const panelsCost = panelUP * numPanels;
  const inverterCost = getInverterPrice(invKva / 1000, matchedInverter?.tier || "Mid-Range");
  const batUnits = Math.max(1, Math.ceil(batAh / (matchedBattery?.capacityAh || 200)));
  const batUP = getBatteryPrice(matchedBattery);
  const batteryCost = batUP * batUnits;
  const accessCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.08);
  const installCost = Math.round((panelsCost + inverterCost + batteryCost) * 0.12);
  const totalCost = panelsCost + inverterCost + batteryCost + accessCost + installCost;

  const monthlyKwh = dailyKwh * 30;
  const monthlyFuel = Math.round(monthlyKwh * 0.4 * 1200);
  const monthlySav = monthlyFuel;
  const roiMo = monthlySav > 0 ? Math.ceil(totalCost / monthlySav) : 0;

  const recs = autoMatchSystem(load, daily, config.backupHours, config.peakSunHours);
  const rec = recs.find(r => r.tier === "Mid-Range") || recs[0];

  // Page count
  let totalPg = 2;
  if (components && components.length > 0) totalPg++;
  if (threeDImageDataUrl) totalPg++;
  let pg = 0;

  // ══════════════════════════════════════════════════════════════
  // PAGE 1 — System Summary & Cost
  // ══════════════════════════════════════════════════════════════
  pg++;
  header(doc);
  let y = 35;

  // Title
  doc.setFillColor(...LB);
  doc.roundedRect(M, y, CW, 22, 2, 2, "F");
  doc.setTextColor(...CG);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("Solar System Design Report", PW / 2, y + 10, { align: "center" });
  doc.setTextColor(...TM);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Professional Installation Proposal", PW / 2, y + 17, { align: "center" });
  y += 27;

  // Client
  if (clientName || clientEmail || clientPhone || location) {
    y = section(doc, y, "Client Information");
    if (clientName) y = row(doc, y, "Name", clientName);
    if (clientEmail) y = row(doc, y, "Email", clientEmail);
    if (clientPhone) y = row(doc, y, "Phone", clientPhone);
    if (location) y = row(doc, y, "Location", location);
    y += 3;
  }

  // System Overview
  y = section(doc, y, "System Overview");
  y = row(doc, y, "Daily Energy Consumption", `${dailyKwh.toFixed(1)} kWh`);
  y = row(doc, y, "Peak Running Load", `${fmt(load)} W`);
  y = row(doc, y, "Solar Array Size", `${fmt(actualSolarW)} W  (${numPanels} x ${config.panelWattage}W)`);
  y = row(doc, y, "Inverter Capacity", `${(invW / 1000).toFixed(1)} kW  /  ${fmt(invKva)} VA`);
  y = row(doc, y, "Battery Bank", `${fmt(batAh)} Ah  (${config.voltage}V, ${config.batteryType})`);
  y = row(doc, y, "Total Battery Storage", `${batKwh} kWh`);
  y = row(doc, y, "Estimated Backup Time", `${bHrs} hours ${bMin} minutes`, true);
  y = row(doc, y, "Solar Recharge Time", `${rechargeH} hours`);
  y = row(doc, y, "Daily Solar Production", `${(solarProd / 1000).toFixed(1)} kWh`);
  y += 3;

  // Equipment
  if (rec) {
    y = pgBreak(doc, y, 50);
    y = section(doc, y, "Recommended Equipment");
    y = row(doc, y, "Solar Panel", `${rec.panel.brand} ${rec.panel.model} (${rec.panel.watts}W)`);
    y = row(doc, y, "Panel Count", `${rec.panelCount} panels = ${fmt(rec.totalSolarW)}W`);
    y = row(doc, y, "Inverter", `${rec.inverter.brand} ${rec.inverter.model} (${rec.inverter.ratedKva} kVA)`);
    y = row(doc, y, "Battery", `${rec.battery.brand} ${rec.battery.model} (${rec.battery.capacityAh}Ah)`);
    y = row(doc, y, "Battery Count", `${rec.batteryCount} units = ${rec.totalStorageKwh} kWh`);
    y += 3;
  }

  // Cost
  y = pgBreak(doc, y, 70);
  y = section(doc, y, "Cost Estimate (Naira)");
  y = rowDot(doc, y, `Solar Panels (${numPanels} x ${config.panelWattage}W)`, naira(panelsCost));
  y = rowDot(doc, y, `Inverter (${(invW / 1000).toFixed(1)} kW)`, naira(inverterCost));
  y = rowDot(doc, y, `Batteries (${batUnits} x ${matchedBattery?.capacityAh || 200}Ah)`, naira(batteryCost));
  y = rowDot(doc, y, "Accessories & Wiring (8%)", naira(accessCost));
  y = rowDot(doc, y, "Installation (12%)", naira(installCost));
  y += 1;

  // Total bar
  doc.setFillColor(...CG);
  doc.roundedRect(M, y, CW, 11, 2, 2, "F");
  doc.setTextColor(...WH);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL ESTIMATED COST", M + 5, y + 7.5);
  doc.setFontSize(12);
  doc.text(naira(totalCost), COL_VAL - 5, y + 7.5, { align: "right" });
  y += 16;

  // Savings
  y = pgBreak(doc, y, 45);
  y = section(doc, y, "Savings & ROI");
  y = row(doc, y, "Monthly Generator Fuel Cost", naira(monthlyFuel));
  y = row(doc, y, "Monthly Solar Savings", naira(monthlySav), true);
  y = row(doc, y, "Annual Savings", naira(monthlySav * 12));
  y = row(doc, y, "Payback Period", `${(roiMo / 12).toFixed(1)} years (${roiMo} months)`);
  y = row(doc, y, "25-Year Net Savings", naira(monthlySav * 12 * 25 - totalCost));

  footer(doc, pg, totalPg);

  // ══════════════════════════════════════════════════════════════
  // PAGE 2 — Appliance Table
  // ══════════════════════════════════════════════════════════════
  doc.addPage();
  pg++;
  header(doc);
  y = 35;
  y = section(doc, y, "Appliance Load Analysis");

  // Column positions
  const c0 = M + 4;       // Appliance name
  const c1 = M + 85;      // Qty (center)
  const c2 = M + 108;     // Watts (center)
  const c3 = M + 132;     // Hrs/Day (center)
  const c4 = COL_VAL - 4; // Wh/Day (right)

  // Header row
  doc.setFillColor(...CD);
  doc.rect(M, y, CW, 8, "F");
  doc.setTextColor(...WH);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.text("APPLIANCE", c0, y + 5.5);
  doc.text("QTY", c1, y + 5.5, { align: "center" });
  doc.text("WATTS", c2, y + 5.5, { align: "center" });
  doc.text("HRS/DAY", c3, y + 5.5, { align: "center" });
  doc.text("WH/DAY", c4, y + 5.5, { align: "right" });
  y += 10;

  appliances.forEach((a, i) => {
    y = pgBreak(doc, y, 7);
    if (i % 2 === 0) {
      doc.setFillColor(...LB);
      doc.rect(M, y - 1, CW, 7, "F");
    }
    const whDay = a.quantity * a.watts * a.hoursPerDay;
    doc.setTextColor(...TD);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text((a.name || "Unnamed").substring(0, 32), c0, y + 3.5);
    doc.text(String(a.quantity), c1, y + 3.5, { align: "center" });
    doc.text(fmt(a.watts), c2, y + 3.5, { align: "center" });
    doc.text(String(a.hoursPerDay), c3, y + 3.5, { align: "center" });
    doc.setFont("helvetica", "bold");
    doc.text(fmt(whDay), c4, y + 3.5, { align: "right" });
    y += 7;
  });

  // Totals
  y += 1;
  doc.setFillColor(...HL);
  doc.rect(M, y - 1, CW, 8, "F");
  doc.setTextColor(...CG);
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL", c0, y + 4);
  doc.text(`${fmt(load)} W`, c2, y + 4, { align: "center" });
  doc.text(`${fmt(daily)} Wh`, c4, y + 4, { align: "right" });
  y += 12;

  // Notes
  if (notes) {
    y = pgBreak(doc, y, 20);
    y = section(doc, y, "Notes");
    doc.setTextColor(...TM);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(notes, CW - 8);
    doc.text(lines, M + 4, y + 3);
    y += lines.length * 4 + 6;
  }

  footer(doc, pg, totalPg);

  // ══════════════════════════════════════════════════════════════
  // PAGE 3 — BOM (if components)
  // ══════════════════════════════════════════════════════════════
  if (components && components.length > 0) {
    doc.addPage();
    pg++;
    header(doc);
    y = 35;
    y = section(doc, y, "Bill of Materials");

    const grouped = components.reduce<Record<string, { count: number; comp: PlacedComponent }>>((acc, c) => {
      const k = c.label;
      if (!acc[k]) acc[k] = { count: 0, comp: c };
      acc[k].count++;
      return acc;
    }, {});
    const items = Object.values(grouped).sort((a, b) => a.comp.type.localeCompare(b.comp.type));

    doc.setFillColor(...CD);
    doc.rect(M, y, CW, 8, "F");
    doc.setTextColor(...WH);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.text("#", M + 4, y + 5.5);
    doc.text("COMPONENT", M + 14, y + 5.5);
    doc.text("TYPE", M + 95, y + 5.5);
    doc.text("SPECS", M + 125, y + 5.5);
    doc.text("QTY", COL_VAL - 4, y + 5.5, { align: "right" });
    y += 10;

    items.forEach((item, i) => {
      y = pgBreak(doc, y, 7);
      if (i % 2 === 0) {
        doc.setFillColor(...LB);
        doc.rect(M, y - 1, CW, 7, "F");
      }
      doc.setTextColor(...TD);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text(String(i + 1), M + 4, y + 3.5);
      doc.text(item.comp.label.substring(0, 28), M + 14, y + 3.5);
      doc.text(item.comp.type.replace(/-/g, " "), M + 95, y + 3.5);
      doc.text((item.comp.specs || "—").substring(0, 22), M + 125, y + 3.5);
      doc.setFont("helvetica", "bold");
      doc.text(String(item.count), COL_VAL - 4, y + 3.5, { align: "right" });
      y += 7;
    });

    if (roofConfig) {
      y += 6;
      y = section(doc, y, "Roof Configuration");
      y = row(doc, y, "Roof Type", roofConfig.type.charAt(0).toUpperCase() + roofConfig.type.slice(1));
      y = row(doc, y, "Dimensions", `${roofConfig.widthM}m x ${roofConfig.heightM}m`);
      y = row(doc, y, "Available Area", `${(roofConfig.widthM * roofConfig.heightM).toFixed(1)} m²`);
    }

    footer(doc, pg, totalPg);
  }

  // ══════════════════════════════════════════════════════════════
  // PAGE — 3D Installation View
  // ══════════════════════════════════════════════════════════════
  if (threeDImageDataUrl) {
    doc.addPage();
    pg++;
    header(doc);
    y = 35;
    y = section(doc, y, "3D Installation Preview");

    try {
      // Load image to get real dimensions
      const imgEl = await loadImage(threeDImageDataUrl);
      const ratio = imgEl.height / imgEl.width;
      const imgW = CW;
      const maxH = PH - y - 30;
      const imgH = Math.min(imgW * ratio, maxH);

      doc.setDrawColor(200, 200, 200);
      doc.roundedRect(M - 0.5, y - 0.5, imgW + 1, imgH + 1, 1.5, 1.5, "S");
      doc.addImage(threeDImageDataUrl, "PNG", M, y, imgW, imgH);
      y += imgH + 5;

      // System info below image
      doc.setTextColor(...TM);
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.text(`${numPanels} x ${config.panelWattage}W solar panels  |  ${fmt(batAh)}Ah battery  |  ${(invW / 1000).toFixed(1)}kW inverter`, PW / 2, y, { align: "center" });
      y += 5;
      doc.setTextColor(...TL);
      doc.setFontSize(6);
      doc.text("3D visualization generated by CeeSol Solar Design Platform", PW / 2, y, { align: "center" });
    } catch (err) {
      console.error("Failed to add 3D image:", err);
      doc.setTextColor(...TM);
      doc.setFontSize(8);
      doc.text("3D preview not available — view the Designer 3D tab before exporting.", M + 4, y + 5);
    }

    footer(doc, pg, totalPg);
  }

  // ── Designer Canvas ──
  if (designerCanvasEl) {
    try {
      const canvas = await html2canvas(designerCanvasEl, { backgroundColor: "#0a1210", scale: 2, useCORS: true, logging: false });
      if (!threeDImageDataUrl) {
        doc.addPage();
        pg++;
        header(doc);
        y = 35;
      } else {
        y = pgBreak(doc, y, 100);
      }
      y = section(doc, y, "Visual Design Layout");
      const imgData = canvas.toDataURL("image/png");
      const imgW = CW;
      const imgH = Math.min((canvas.height / canvas.width) * imgW, PH - y - 25);
      doc.addImage(imgData, "PNG", M, y, imgW, imgH);
      footer(doc, pg, totalPg);
    } catch (err) {
      console.error("Designer canvas capture failed:", err);
    }
  }

  // ── Save ──
  const fn = clientName
    ? `CeeJay-Solar-Report-${clientName.replace(/\s+/g, "-")}.pdf`
    : `CeeJay-Solar-Report-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fn);
}

// Helper to load image and get real dimensions
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
