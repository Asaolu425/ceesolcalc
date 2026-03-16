import { useState } from "react";
import { motion } from "framer-motion";
import { Zap, Settings, Cable, LayoutDashboard, Package, PenTool, LogOut } from "lucide-react";
import { Appliance, SystemConfig, DEFAULT_CONFIG, totalDailyEnergy } from "@/lib/solar-calculations";
import LoadSizing from "@/components/calculator/LoadSizing";
import SystemSizing from "@/components/calculator/SystemSizing";
import CableAndROI from "@/components/calculator/CableAndROI";
import Dashboard from "@/components/calculator/Dashboard";
import EquipmentSelector from "@/components/calculator/EquipmentSelector";
import VisualDesigner from "@/components/calculator/VisualDesigner";
import SolarChatWidget from "@/components/calculator/SolarChatWidget";
import cjLogo from "@/assets/cj-solar-logo.png";
import { useAuth } from "@/contexts/AuthContext";

const tabs = [
  { id: "load", label: "Load Sizing", icon: Zap },
  { id: "system", label: "System Sizing", icon: Settings },
  { id: "equipment", label: "Equipment", icon: Package },
  { id: "designer", label: "Designer", icon: PenTool },
  { id: "cable-roi", label: "Cable & ROI", icon: Cable },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
] as const;

type TabId = (typeof tabs)[number]["id"];

const SolarDesignCalculator = () => {
  const [activeTab, setActiveTab] = useState<TabId>("load");
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const { signOut } = useAuth();

  const dailyKwh = totalDailyEnergy(appliances) / 1000;

  return (
    <div className="min-h-screen bg-background">
      {/* Simple header with logo and name */}
      <header className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 md:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <img src={cjLogo} alt="CeeJay Solar logo" className="w-9 h-9 rounded-lg" />
            <span className="font-display text-xl font-bold text-foreground">CeeJay Solar</span>
          </div>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>
      <div className="pb-16">
        <div className="container mx-auto px-4 md:px-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-8 pt-8"
          >
            <span className="text-sm font-semibold text-primary uppercase tracking-wider">CeeSol Professional Tool</span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mt-2 mb-3">
              Solar System <span className="text-gradient-solar">Design Calculator</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Complete load sizing, battery, inverter, solar panel, cost estimator, and ROI calculations for solar installers and homeowners
            </p>
          </motion.div>

          {/* Tab navigation */}
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? "bg-gradient-solar text-primary-foreground shadow-md"
                    : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.label.split(" ")[0]}</span>
              </button>
            ))}
          </div>

          {/* Quick stats bar */}
          {appliances.length > 0 && (
            <div className="flex flex-wrap justify-center gap-4 mb-6 text-sm">
              <span className="bg-secondary/50 border border-border rounded-lg px-3 py-1.5">
                <span className="text-muted-foreground">Appliances:</span>{" "}
                <span className="font-semibold text-foreground">{appliances.length}</span>
              </span>
              <span className="bg-secondary/50 border border-border rounded-lg px-3 py-1.5">
                <span className="text-muted-foreground">Daily:</span>{" "}
                <span className="font-semibold text-primary">{dailyKwh.toFixed(1)} kWh</span>
              </span>
            </div>
          )}

          {/* Content */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="bg-card rounded-2xl border border-border p-6 sm:p-8"
          >
            {activeTab === "load" && (
              <LoadSizing appliances={appliances} setAppliances={setAppliances} />
            )}
            {activeTab === "system" && (
              <SystemSizing appliances={appliances} config={config} setConfig={setConfig} />
            )}
            {activeTab === "equipment" && (
              <EquipmentSelector appliances={appliances} config={config} setConfig={setConfig} />
            )}
            {activeTab === "designer" && (
              <VisualDesigner appliances={appliances} config={config} />
            )}
            {activeTab === "cable-roi" && (
              <CableAndROI config={config} setConfig={setConfig} dailyEnergyKwh={dailyKwh} />
            )}
            {activeTab === "dashboard" && (
              <Dashboard appliances={appliances} config={config} />
            )}
          </motion.div>
        </div>
      </div>
      <Footer />
      <SolarChatWidget />
    </div>
  );
};

export default SolarDesignCalculator;
