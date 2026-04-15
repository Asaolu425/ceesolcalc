import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Users, FolderOpen, Mail, BarChart3, ArrowLeft, Loader2, Shield, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import cjLogo from "@/assets/cj-solar-logo.png";

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  company_name: string | null;
  phone: string | null;
  created_at: string;
}

interface SolarProject {
  id: string;
  name: string;
  user_id: string;
  location: string | null;
  client_name: string | null;
  client_email: string | null;
  created_at: string;
  updated_at: string;
}

interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  message: string | null;
  created_at: string;
}

type TabId = "overview" | "users" | "projects" | "inquiries";

const Admin = () => {
  const { isAdmin, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<SolarProject[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const handleDeleteUser = async (userId: string, displayName: string | null) => {
    if (!confirm(`Are you sure you want to delete user "${displayName || 'Unknown'}"? This cannot be undone.`)) return;
    setDeletingUserId(userId);
    try {
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { user_id: userId },
      });
      if (error) throw new Error(error.message || "Delete request failed");
      if (!data?.success) throw new Error(data?.error || "Delete failed");
      setProfiles((prev) => prev.filter((p) => p.user_id !== userId));
      setProjects((prev) => prev.filter((p) => p.user_id !== userId));
      toast({ title: "User deleted", description: `${displayName || 'User'} has been removed.` });
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message || "Unable to delete user", variant: "destructive" });
    } finally {
      setDeletingUserId(null);
    }
  };

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate("/");
    }
  }, [isAdmin, authLoading, navigate]);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchData = async () => {
      setLoading(true);
      const [profilesRes, projectsRes, inquiriesRes] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("solar_projects").select("*").order("updated_at", { ascending: false }),
        supabase.from("contact_inquiries").select("*").order("created_at", { ascending: false }),
      ]);
      setProfiles(profilesRes.data || []);
      setProjects(projectsRes.data || []);
      setInquiries(inquiriesRes.data || []);
      setLoading(false);
    };
    fetchData();
  }, [isAdmin]);

  if (authLoading || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const tabs = [
    { id: "overview" as TabId, label: "Overview", icon: BarChart3 },
    { id: "users" as TabId, label: "Users", icon: Users },
    { id: "projects" as TabId, label: "Projects", icon: FolderOpen },
    { id: "inquiries" as TabId, label: "Inquiries", icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 md:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate("/")} className="p-2 rounded-lg hover:bg-secondary transition-colors">
              <ArrowLeft className="w-4 h-4 text-muted-foreground" />
            </button>
            <img src={cjLogo} alt="CeeJay Solar" className="w-8 h-8 rounded-lg" />
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="font-display text-lg font-bold text-foreground">Admin Panel</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 md:px-8 py-6">
        {/* Tab nav */}
        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Overview */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard icon={Users} label="Registered Users" value={profiles.length} color="text-blue-500" />
                  <StatCard icon={FolderOpen} label="Solar Projects" value={projects.length} color="text-primary" />
                  <StatCard icon={Mail} label="Contact Inquiries" value={inquiries.length} color="text-yellow-500" />
                </div>

                <div className="bg-card border border-border rounded-xl p-6">
                  <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
                  <div className="space-y-3">
                    {projects.slice(0, 5).map((p) => (
                      <div key={p.id} className="flex items-center justify-between text-sm border-b border-border pb-2 last:border-0">
                        <div>
                          <span className="font-medium text-foreground">{p.name}</span>
                          {p.client_name && <span className="text-muted-foreground ml-2">— {p.client_name}</span>}
                        </div>
                        <span className="text-xs text-muted-foreground">{new Date(p.updated_at).toLocaleDateString()}</span>
                      </div>
                    ))}
                    {projects.length === 0 && <p className="text-sm text-muted-foreground">No projects yet.</p>}
                  </div>
                </div>
              </div>
            )}

            {/* Users */}
            {activeTab === "users" && (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Name</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Company</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Phone</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Joined</th>
                        <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {profiles.map((p) => (
                        <tr key={p.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-foreground font-medium">{p.display_name || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.company_name || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.phone || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</td>
                          <td className="px-4 py-3 text-right">
                            {p.user_id !== user?.id && (
                              <button
                                onClick={() => handleDeleteUser(p.user_id, p.display_name)}
                                disabled={deletingUserId === p.user_id}
                                className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors disabled:opacity-50"
                                title="Delete user"
                              >
                                {deletingUserId === p.user_id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {profiles.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No users yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Projects */}
            {activeTab === "projects" && (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Project</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Client</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Location</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projects.map((p) => (
                        <tr key={p.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-foreground font-medium">{p.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.client_name || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.location || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{new Date(p.updated_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                      {projects.length === 0 && (
                        <tr><td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">No projects yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Inquiries */}
            {activeTab === "inquiries" && (
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Name</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Email</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">City</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Message</th>
                        <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inquiries.map((inq) => (
                        <tr key={inq.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 text-foreground font-medium">{inq.name}</td>
                          <td className="px-4 py-3 text-muted-foreground">{inq.email}</td>
                          <td className="px-4 py-3 text-muted-foreground">{inq.city || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{inq.message || "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{new Date(inq.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                      {inquiries.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No inquiries yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) => (
  <div className="bg-card border border-border rounded-xl p-5">
    <div className="flex items-center gap-3 mb-2">
      <div className={`p-2 rounded-lg bg-muted ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-sm text-muted-foreground">{label}</span>
    </div>
    <p className="font-display text-3xl font-bold text-foreground">{value}</p>
  </div>
);

export default Admin;
