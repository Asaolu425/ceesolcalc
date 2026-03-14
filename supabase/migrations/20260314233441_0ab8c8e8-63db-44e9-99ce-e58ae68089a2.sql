
CREATE TABLE public.solar_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL DEFAULT 'Untitled Project',
  client_name TEXT,
  client_phone TEXT,
  client_email TEXT,
  location TEXT,
  roof_type TEXT NOT NULL DEFAULT 'metal',
  roof_width_m NUMERIC NOT NULL DEFAULT 10,
  roof_height_m NUMERIC NOT NULL DEFAULT 8,
  components JSONB NOT NULL DEFAULT '[]'::jsonb,
  appliances JSONB NOT NULL DEFAULT '[]'::jsonb,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.solar_projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own projects" ON public.solar_projects
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own projects" ON public.solar_projects
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own projects" ON public.solar_projects
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own projects" ON public.solar_projects
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view shared projects" ON public.solar_projects
  FOR SELECT TO anon, authenticated
  USING (share_token IS NOT NULL);

CREATE TRIGGER update_solar_projects_updated_at
  BEFORE UPDATE ON public.solar_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
