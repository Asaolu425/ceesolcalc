import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Download, CheckCircle2, Loader2, User, Mail, Phone, MapPin, FileDown } from "lucide-react";
import { Appliance, SystemConfig, totalRunningLoad, totalDailyEnergy, recommendedInverterW, inverterKva, batteryEnergyWh, batteryCapacityAh, batteryStorageKwh, backupTime, solarSizeRequired, panelsRequired, solarDailyProduction } from "@/lib/solar-calculations";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { exportFullPDF, capture3DCanvas } from "@/lib/pdf-export";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  appliances: Appliance[];
  config: SystemConfig;
  threeDImageDataUrl?: string | null;
}

const QuoteForm = ({ isOpen, onClose, appliances, config, threeDImageDataUrl: storedThreeDImage }: Props) => {
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", cityState: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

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
  const backupH = backupTime(batAh, config.voltage, config.batteryType, load);

  const generateReportHTML = () => {
    return `
<!DOCTYPE html>
<html>
<head><style>
body { font-family: 'Segoe UI', Arial, sans-serif; color: #222; max-width: 700px; margin: 0 auto; padding: 20px; }
.header { text-align: center; padding: 30px 0; background: linear-gradient(135deg, #0a6b35, #0a8a8a); color: white; border-radius: 12px; margin-bottom: 30px; }
.header h1 { margin: 0; font-size: 24px; }
.header p { margin: 5px 0 0; opacity: 0.9; font-size: 14px; }
.section { margin-bottom: 24px; }
.section h2 { font-size: 16px; color: #0a6b35; border-bottom: 2px solid #0a6b35; padding-bottom: 6px; margin-bottom: 12px; }
.grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.item { display: flex; justify-content: space-between; padding: 8px 12px; background: #f8f9fa; border-radius: 6px; font-size: 13px; }
.item .label { color: #666; } .item .value { font-weight: 600; color: #222; }
.footer { text-align: center; padding: 20px; border-top: 1px solid #ddd; margin-top: 30px; font-size: 12px; color: #888; }
.highlight { background: #e8f5e9; border: 1px solid #a5d6a7; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0; }
.highlight .big { font-size: 28px; font-weight: bold; color: #0a6b35; }
</style></head>
<body>
<div class="header">
  <h1>Ceejay Solar – Solar System Recommendation Report</h1>
  <p>Professional Solar Design & Installation</p>
</div>

<div class="section">
  <h2>👤 Customer Information</h2>
  <div class="grid">
    <div class="item"><span class="label">Name</span><span class="value">${form.fullName}</span></div>
    <div class="item"><span class="label">Email</span><span class="value">${form.email}</span></div>
    <div class="item"><span class="label">Phone</span><span class="value">${form.phone}</span></div>
    <div class="item"><span class="label">Location</span><span class="value">${form.cityState}</span></div>
  </div>
</div>

<div class="section">
  <h2>⚡ Solar System Calculation Results</h2>
  <div class="grid">
    <div class="item"><span class="label">Daily Energy Consumption</span><span class="value">${dailyKwh.toFixed(1)} kWh</span></div>
    <div class="item"><span class="label">Peak Load</span><span class="value">${load.toLocaleString()} W</span></div>
    <div class="item"><span class="label">Number of Solar Panels</span><span class="value">${numPanels} panels</span></div>
    <div class="item"><span class="label">Recommended Panel Wattage</span><span class="value">${config.panelWattage}W</span></div>
    <div class="item"><span class="label">Total Solar Array</span><span class="value">${actualSolarW.toLocaleString()}W</span></div>
    <div class="item"><span class="label">Battery Capacity Required</span><span class="value">${batAh} Ah (${config.voltage}V)</span></div>
    <div class="item"><span class="label">Battery Storage</span><span class="value">${batKwh} kWh</span></div>
    <div class="item"><span class="label">Recommended Inverter Size</span><span class="value">${(invW / 1000).toFixed(1)} kW (${invKva} kVA)</span></div>
    <div class="item"><span class="label">Estimated Backup Time</span><span class="value">${Math.floor(backupH)} hrs ${Math.round((backupH % 1) * 60)} min</span></div>
    <div class="item"><span class="label">Battery Type</span><span class="value">${config.batteryType === "lithium" ? "Lithium (LiFePO4)" : "Lead-Acid"}</span></div>
  </div>
</div>

<div class="section">
  <h2>📋 Appliance Load Summary</h2>
  <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
    <thead><tr style="background: #0a6b35; color: white;">
      <th style="padding: 8px; text-align: left;">Appliance</th>
      <th style="padding: 8px; text-align: center;">Qty</th>
      <th style="padding: 8px; text-align: center;">Watts</th>
      <th style="padding: 8px; text-align: center;">Hrs/Day</th>
      <th style="padding: 8px; text-align: right;">Wh/Day</th>
    </tr></thead>
    <tbody>${appliances.map(a => `
      <tr style="border-bottom: 1px solid #eee;">
        <td style="padding: 6px 8px;">${a.name || "Unnamed"}</td>
        <td style="padding: 6px 8px; text-align: center;">${a.quantity}</td>
        <td style="padding: 6px 8px; text-align: center;">${a.watts}</td>
        <td style="padding: 6px 8px; text-align: center;">${a.hoursPerDay}</td>
        <td style="padding: 6px 8px; text-align: right; font-weight: 600;">${(a.quantity * a.watts * a.hoursPerDay).toLocaleString()}</td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>

<div class="highlight">
  <p style="margin: 0 0 5px; color: #666; font-size: 13px;">Estimated Backup Time</p>
  <div class="big">${Math.floor(backupH)} hours ${Math.round((backupH % 1) * 60)} minutes</div>
</div>

<div class="footer">
  <p><strong>Engineer:</strong> Engr Asaolu Emmanuel</p>
  <p><strong>Company:</strong> Ceejay Solar</p>
  <p>Generated from: CeeSol Solar Calculator</p>
  <p>© ${new Date().getFullYear()} Ceejay Solar. All rights reserved.</p>
</div>
</body></html>`;
  };

  const downloadPDF = async () => {
    try {
      const liveCapture = capture3DCanvas();
      await exportFullPDF({
        appliances,
        config,
        clientName: form.fullName,
        clientEmail: form.email,
        clientPhone: form.phone,
        location: form.cityState,
        threeDImageDataUrl: liveCapture || storedThreeDImage,
      });
      toast.success("PDF report downloaded!");
    } catch {
      // Fallback to print
      const html = generateReportHTML();
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        setTimeout(() => printWindow.print(), 500);
      }
    }
  };

  const handleSubmit = async () => {
    if (!form.fullName || !form.email || !form.phone || !form.cityState) {
      toast.error("Please fill in all fields");
      return;
    }
    setSending(true);
    try {
      const reportData = {
        customer: form,
        system: {
          dailyKwh: dailyKwh.toFixed(1),
          peakLoad: load,
          numPanels,
          panelWattage: config.panelWattage,
          totalSolarW: actualSolarW,
          batteryAh: batAh,
          batteryVoltage: config.voltage,
          batteryType: config.batteryType,
          batteryKwh: batKwh,
          inverterKw: (invW / 1000).toFixed(1),
          inverterKva: invKva,
          backupHours: backupH,
          backupMinutes: Math.round((backupH % 1) * 60),
        },
        appliances: appliances.map(a => ({
          name: a.name, qty: a.quantity, watts: a.watts,
          hours: a.hoursPerDay, whPerDay: a.quantity * a.watts * a.hoursPerDay,
        })),
        reportHtml: generateReportHTML(),
      };

      const { error } = await supabase.functions.invoke("send-solar-report", {
        body: reportData,
      });

      if (error) throw error;
      setSent(true);
      toast.success("Report sent successfully!");
    } catch (err) {
      console.error("Send error:", err);
      toast.error("Failed to send report. You can still download the PDF.");
    }
    setSending(false);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-card border border-border rounded-2xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto"
        >
          {sent ? (
            <div className="text-center space-y-4 py-8">
              <CheckCircle2 className="w-16 h-16 text-primary mx-auto" />
              <h3 className="font-display text-2xl font-bold text-foreground">Report Sent! ✅</h3>
              <p className="text-muted-foreground">Your solar report has been sent. Our engineer will contact you shortly.</p>
              <div className="flex flex-col gap-3 pt-4">
                <button onClick={downloadPDF}
                  className="flex items-center justify-center gap-2 bg-gradient-solar text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:opacity-90">
                  <Download className="w-4 h-4" /> Download PDF Report
                </button>
                <button onClick={onClose}
                  className="text-muted-foreground hover:text-foreground transition-colors py-2">
                  Close
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-display text-xl font-bold text-foreground">Get Your Solar Quote</h3>
                  <p className="text-sm text-muted-foreground">Fill in your details to receive a professional solar report</p>
                </div>
                <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-1.5">
                    <User className="w-3 h-3" /> Full Name
                  </label>
                  <input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-1.5">
                    <Mail className="w-3 h-3" /> Email Address
                  </label>
                  <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-1.5">
                    <Phone className="w-3 h-3" /> Phone Number
                  </label>
                  <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                    placeholder="+234 ..."
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-1.5">
                    <MapPin className="w-3 h-3" /> City / State
                  </label>
                  <input value={form.cityState} onChange={e => setForm({ ...form, cityState: e.target.value })}
                    placeholder="e.g. Lagos, Nigeria"
                    className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm" />
                </div>
              </div>

              {/* Preview summary */}
              <div className="bg-muted/50 border border-border rounded-xl p-4 mt-4 text-xs space-y-1">
                <p className="font-semibold text-foreground text-sm mb-2">📊 Your System Summary</p>
                <p className="text-muted-foreground">Daily Consumption: <span className="text-foreground font-medium">{dailyKwh.toFixed(1)} kWh</span></p>
                <p className="text-muted-foreground">Solar Panels: <span className="text-foreground font-medium">{numPanels} × {config.panelWattage}W ({actualSolarW.toLocaleString()}W)</span></p>
                <p className="text-muted-foreground">Inverter: <span className="text-foreground font-medium">{(invW / 1000).toFixed(1)} kW ({invKva} kVA)</span></p>
                <p className="text-muted-foreground">Battery: <span className="text-foreground font-medium">{batAh} Ah ({batKwh} kWh)</span></p>
                <p className="text-muted-foreground">Backup: <span className="text-foreground font-medium">{Math.floor(backupH)} hrs {Math.round((backupH % 1) * 60)} min</span></p>
              </div>

              <div className="flex gap-3 mt-6">
                <button onClick={handleSubmit} disabled={sending}
                  className="flex-1 flex items-center justify-center gap-2 bg-gradient-solar text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? "Sending..." : "Send Report"}
                </button>
                <button onClick={downloadPDF}
                  className="flex items-center gap-2 border border-border text-foreground px-4 py-3 rounded-lg font-medium hover:bg-secondary transition-colors">
                  <Download className="w-4 h-4" /> PDF
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default QuoteForm;
