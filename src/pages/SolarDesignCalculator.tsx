import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Zap, Settings, Cable, LayoutDashboard, Package, PenTool, LogOut, Plus, Trash2, Save, FolderOpen, Loader2, Shield } from "lucide-react";
import { Appliance, SystemConfig, DEFAULT_CONFIG, totalDailyEnergy } from "@/lib/solar-calculations";
import { capture3DCanvas } from "@/lib/pdf-export";
import LoadSizing from "@/components/calculator/LoadSizing";
import SystemSizing from "@/components/calculator/SystemSizing";
import CableAndROI from "@/components/calculator/CableAndROI";
import Dashboard from "@/components/calculator/Dashboard";
import EquipmentSelector from "@/components/calculator/EquipmentSelector";
import VisualDesigner from "@/components/calculator/VisualDesigner";
import SolarChatWidget from "@/components/calculator/SolarChatWidget";
import cjLogo from "@/assets/cj-solar-logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { useProjects } from "@/hooks/useProjects";

const tabs = [
  { id: "load", label: "Load Sizing", icon: Zap },
  { id: "system", label: "System Sizing", icon: Settings },
  { id: "equipment", label: "Equipment", icon: Package },
  { id: "designer", label: "Designer", icon: PenTool },
  { id: "cable-roi", label: "Cable Sizing", icon: Cable },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
] as const;

type TabId = (typeof tabs)[number]["id"];

const SolarDesignCalculator = () => {
  const [activeTab, setActiveTab] = useState<TabId>("load");
  const [appliances, setAppliances] = useState<Appliance[]>([]);
  const [config, setConfig] = useState<SystemConfig>(DEFAULT_CONFIG);
  const [threeDImageDataUrl, setThreeDImageDataUrl] = useState<string | null>(null);
  const { signOut, isAdmin } = useAuth();
  const {
    projects,
    currentProjectId,
    setCurrentProjectId,
    loading,
    saving,
    createProject,
    deleteProject,
    renameProject,
    saveProject,
  } = useProjects();

  // Load project data when switching projects
  useEffect(() => {
    if (!currentProjectId) return;
    const project = projects.find((p) => p.id === currentProjectId);
    if (project) {
      setAppliances(project.appliances);
      setConfig({ ...DEFAULT_CONFIG, ...project.config });
    }
  }, [currentProjectId, projects]);

  // Auto-save on changes
  useEffect(() => {
    if (!currentProjectId) return;
    saveProject(currentProjectId, appliances, config);
  }, [appliances, config, currentProjectId, saveProject]);

  // Capture 3D canvas when leaving designer tab
  const handleTabChange = useCallback((newTab: TabId) => {
    if (activeTab === "designer") {
      const captured = capture3DCanvas();
      if (captured) setThreeDImageDataUrl(captured);
    }
    setActiveTab(newTab);
  }, [activeTab]);

  const handleNewProject = async () => {
    const name = prompt("Project name:", "New Project");
    if (name) {
      const p = await createProject(name);
      if (p) {
        setAppliances([]);
        setConfig(DEFAULT_CONFIG);
      }
    }
  };

  const handleDeleteProject = async () => {
    if (!currentProjectId) return;
    const project = projects.find((p) => p.id === currentProjectId);
    if (confirm(`Delete "${project?.name}"? This cannot be undone.`)) {
      await deleteProject(currentProjectId);
      setAppliances([]);
      setConfig(DEFAULT_CONFIG);
    }
  };

  const handleSelectProject = (id: string) => {
    setCurrentProjectId(id);
  };

  const dailyKwh = totalDailyEnergy(appliances) / 1000;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 md:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <img src={cjLogo} alt="CeeJay Solar logo" className="w-9 h-9 rounded-lg" />
            <span className="font-display text-xl font-bold text-foreground">CeeSol</span>
          </div>
          <div className="flex items-center gap-3">
            {saving && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="w-3 h-3 animate-spin" /> Saving…
              </span>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors"
              >
                <Shield className="w-4 h-4" />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="pb-16">
        <div className="container mx-auto px-4 md:px-8">
          {/* Project selector bar */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-4 sm:pt-6 pb-3 sm:pb-4">
            <FolderOpen className="w-5 h-5 text-muted-foreground hidden sm:block" />
            {loading ? (
              <span className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading projects…
              </span>
            ) : (
              <>
                <select
                  value={currentProjectId || ""}
                  onChange={(e) => handleSelectProject(e.target.value)}
                  className="bg-secondary border border-border rounded-lg px-3 py-2 text-sm text-foreground w-full sm:w-auto sm:min-w-[200px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="" disabled>
                    {projects.length === 0 ? "No projects yet" : "Select a project…"}
                  </option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleNewProject}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-4 h-4" /> New
                </button>
                {currentProjectId && (
                  <button
                    onClick={handleDeleteProject}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Show calculator only when a project is selected */}
          {currentProjectId ? (
            <>
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="text-center mb-8"
              >
                <h1 className="font-display text-xl sm:text-2xl lg:text-4xl font-bold text-foreground mt-2 mb-2">
                  {projects.find((p) => p.id === currentProjectId)?.name || "Solar Design"}
                </h1>
                <p className="text-muted-foreground text-sm">
                  Auto-saved • Last updated{" "}
                  {new Date(
                    projects.find((p) => p.id === currentProjectId)?.updated_at || ""
                  ).toLocaleString()}
                </p>
              </motion.div>

              {/* Tab navigation */}
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:justify-center gap-1.5 sm:gap-2 mb-6 sm:mb-8">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => handleTabChange(tab.id)}
                    className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? "bg-gradient-solar text-primary-foreground shadow-md"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
                    }`}
                  >
                    <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden text-[11px]">{tab.label.split(" ")[0]}</span>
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
                className="bg-card rounded-xl sm:rounded-2xl border border-border p-3 sm:p-6 md:p-8"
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
                  <Dashboard appliances={appliances} config={config} threeDImageDataUrl={threeDImageDataUrl} />
                )}
              </motion.div>
            </>
          ) : (
            /* Empty state */
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                <FolderOpen className="w-10 h-10 text-primary" />
              </div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-2">No project selected</h2>
              <p className="text-muted-foreground mb-6 max-w-md">
                Create a new project or select an existing one to start designing your solar system.
              </p>
              <button
                onClick={handleNewProject}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold bg-gradient-solar text-primary-foreground hover:shadow-[0_0_30px_-5px_hsl(166_100%_70%/0.4)] transition-all"
              >
                <Plus className="w-5 h-5" /> Create New Project
              </button>
            </div>
          )}
        </div>
      </div>

      <SolarChatWidget />
    </div>
  );
};

export default SolarDesignCalculator;
