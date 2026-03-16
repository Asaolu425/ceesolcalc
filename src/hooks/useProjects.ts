import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Appliance, SystemConfig, DEFAULT_CONFIG } from "@/lib/solar-calculations";

export interface Project {
  id: string;
  name: string;
  appliances: Appliance[];
  config: SystemConfig;
  created_at: string;
  updated_at: string;
}

export function useProjects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load all projects
  const fetchProjects = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("solar_projects")
      .select("id, name, appliances, config, created_at, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("Failed to load projects", error);
    } else {
      setProjects(
        (data || []).map((p) => ({
          ...p,
          appliances: (p.appliances as unknown as Appliance[]) || [],
          config: { ...DEFAULT_CONFIG, ...(p.config as unknown as SystemConfig) },
        }))
      );
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Create new project
  const createProject = useCallback(
    async (name = "Untitled Project") => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("solar_projects")
        .insert({
          user_id: user.id,
          name,
          appliances: [] as unknown as any,
          config: DEFAULT_CONFIG as unknown as any,
        })
        .select("id, name, appliances, config, created_at, updated_at")
        .single();

      if (error) {
        toast.error("Failed to create project");
        return null;
      }
      const project: Project = {
        ...data,
        appliances: [],
        config: DEFAULT_CONFIG,
      };
      setProjects((prev) => [project, ...prev]);
      setCurrentProjectId(project.id);
      toast.success(`Project "${name}" created`);
      return project;
    },
    [user]
  );

  // Delete project
  const deleteProject = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("solar_projects").delete().eq("id", id);
      if (error) {
        toast.error("Failed to delete project");
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (currentProjectId === id) setCurrentProjectId(null);
      toast.success("Project deleted");
    },
    [currentProjectId]
  );

  // Rename project
  const renameProject = useCallback(async (id: string, name: string) => {
    const { error } = await supabase.from("solar_projects").update({ name }).eq("id", id);
    if (!error) {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
    }
  }, []);

  // Auto-save (debounced)
  const saveProject = useCallback(
    (id: string, appliances: Appliance[], config: SystemConfig) => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      setSaving(true);
      saveTimer.current = setTimeout(async () => {
        const { error } = await supabase
          .from("solar_projects")
          .update({
            appliances: appliances as unknown as any,
            config: config as unknown as any,
          })
          .eq("id", id);
        setSaving(false);
        if (error) console.error("Auto-save failed", error);
      }, 1500);
    },
    []
  );

  return {
    projects,
    currentProjectId,
    setCurrentProjectId,
    loading,
    saving,
    createProject,
    deleteProject,
    renameProject,
    saveProject,
    fetchProjects,
  };
}
