import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_STORAGE_CONFIG_KEY = 'support_app_supabase_config_v1';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getActiveSupabaseConfig(): SupabaseConfig {
  const envUrl = (import.meta.env?.VITE_SUPABASE_URL || '') as string;
  const envKey = (import.meta.env?.VITE_SUPABASE_ANON_KEY || '') as string;

  if (
    envUrl &&
    envKey &&
    envUrl.trim() !== '' &&
    envKey.trim() !== '' &&
    !envUrl.includes('your-project.supabase.co') &&
    !envKey.includes('your-anon-key')
  ) {
    return { url: envUrl.trim(), anonKey: envKey.trim() };
  }

  // Fallback to custom config stored in localStorage if user set it in the UI
  try {
    const raw = localStorage.getItem(SUPABASE_STORAGE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.url && parsed.anonKey) {
        return { url: parsed.url.trim(), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch (err) {
    console.error('Error reading localStorage custom supabase config', err);
  }

  return { url: '', anonKey: '' };
}

export function saveCustomSupabaseConfig(config: SupabaseConfig) {
  try {
    localStorage.setItem(SUPABASE_STORAGE_CONFIG_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Error saving custom supabase config', err);
  }
}

export function clearCustomSupabaseConfig() {
  try {
    localStorage.removeItem(SUPABASE_STORAGE_CONFIG_KEY);
  } catch (err) {
    console.error('Error clearing custom supabase config', err);
  }
}

const currentConfig = getActiveSupabaseConfig();

export const isSupabaseConfigured = Boolean(
  currentConfig.url &&
  currentConfig.anonKey &&
  currentConfig.url.startsWith('https://')
);

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getActiveSupabaseConfig();
  if (cfg.url && cfg.anonKey && cfg.url.startsWith('https://')) {
    try {
      return createClient(cfg.url, cfg.anonKey);
    } catch (e) {
      console.error('Failed to create Supabase client:', e);
      return null;
    }
  }
  return null;
}

export const supabase: SupabaseClient | null = getSupabaseClient();

export const SUPABASE_SETUP_SQL = `-- =========================================================
-- SUPABASE POSTGRESQL SCHEMA FOR ISP BROADBAND TICKETING APP
-- Run this in your Supabase Project: SQL Editor -> New Query -> Run
-- =========================================================

-- 1. Create Tickets table
CREATE TABLE IF NOT EXISTS public.tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Medium',
    status TEXT NOT NULL DEFAULT 'Open',
    category TEXT DEFAULT 'General Inquiry',
    ai_reasoning TEXT,
    suggested_resolution_tip TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Upgrade existing tickets table if columns are missing
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tickets' AND column_name='category') THEN
        ALTER TABLE public.tickets ADD COLUMN category TEXT DEFAULT 'General Inquiry';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tickets' AND column_name='ai_reasoning') THEN
        ALTER TABLE public.tickets ADD COLUMN ai_reasoning TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='tickets' AND column_name='suggested_resolution_tip') THEN
        ALTER TABLE public.tickets ADD COLUMN suggested_resolution_tip TEXT;
    END IF;
END $$;

-- 2. Create Replies table
CREATE TABLE IF NOT EXISTS public.replies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Enable Row Level Security (RLS)
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replies ENABLE ROW LEVEL SECURITY;

-- 4. Create public policies (Allow anon and authenticated to SELECT, INSERT, UPDATE)
DROP POLICY IF EXISTS "Allow anon all on tickets" ON public.tickets;
CREATE POLICY "Allow anon all on tickets" 
ON public.tickets 
FOR ALL 
TO anon, authenticated 
USING (true) 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon all on replies" ON public.replies;
CREATE POLICY "Allow anon all on replies" 
ON public.replies 
FOR ALL 
TO anon, authenticated 
USING (true) 
WITH CHECK (true);

-- 5. Enable Realtime broadcast (optional)
DO $$
BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.tickets;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.replies;
EXCEPTION WHEN OTHERS THEN
    -- Ignore if already added or publication missing
    NULL;
END $$;
`;

export interface SupabaseDiagnosticResult {
  isConfigured: boolean;
  urlProvided: boolean;
  anonKeyProvided: boolean;
  canConnect: boolean;
  ticketsTableExists: boolean;
  repliesTableExists: boolean;
  hasRlsAccess: boolean;
  ticketsCount?: number;
  errorMessage?: string;
  advice?: string;
}

export async function testSupabaseConnection(customClient?: SupabaseClient | null): Promise<SupabaseDiagnosticResult> {
  const client = customClient || getSupabaseClient();
  const cfg = getActiveSupabaseConfig();

  const urlProvided = Boolean(cfg.url && cfg.url.trim().length > 0 && !cfg.url.includes('your-project'));
  const anonKeyProvided = Boolean(cfg.anonKey && cfg.anonKey.trim().length > 0 && !cfg.anonKey.includes('your-anon-key'));

  if (!client || !urlProvided || !anonKeyProvided) {
    return {
      isConfigured: false,
      urlProvided,
      anonKeyProvided,
      canConnect: false,
      ticketsTableExists: false,
      repliesTableExists: false,
      hasRlsAccess: false,
      advice: 'No Supabase credentials configured. The application is running seamlessly on local storage fallback.'
    };
  }

  try {
    // 1. Test query on tickets table
    const { data: ticketsData, error: ticketsError, count } = await client
      .from('tickets')
      .select('id', { count: 'exact', head: true });

    if (ticketsError) {
      // Check if table missing (PGRST204 or 42P01 in Postgres)
      if (ticketsError.message.includes('does not exist') || ticketsError.code === '42P01' || ticketsError.message.includes('relation "public.tickets"')) {
        return {
          isConfigured: true,
          urlProvided: true,
          anonKeyProvided: true,
          canConnect: true,
          ticketsTableExists: false,
          repliesTableExists: false,
          hasRlsAccess: false,
          errorMessage: ticketsError.message,
          advice: 'Connected to your Supabase project, but the "tickets" table is missing! Please open your Supabase SQL Editor, paste the SQL schema from the modal, and click "Run".'
        };
      }

      if (ticketsError.message.includes('JWT') || ticketsError.message.includes('apikey') || ticketsError.code === 'PGRST301') {
        return {
          isConfigured: true,
          urlProvided: true,
          anonKeyProvided: true,
          canConnect: false,
          ticketsTableExists: false,
          repliesTableExists: false,
          hasRlsAccess: false,
          errorMessage: ticketsError.message,
          advice: 'Invalid Supabase Anon Key. Check your Supabase Dashboard -> Project Settings -> API -> anon public key.'
        };
      }

      return {
        isConfigured: true,
        urlProvided: true,
        anonKeyProvided: true,
        canConnect: true,
        ticketsTableExists: false,
        repliesTableExists: false,
        hasRlsAccess: false,
        errorMessage: ticketsError.message,
        advice: `Supabase returned: "${ticketsError.message}". Ensure RLS policies are set to allow anon access.`
      };
    }

    // 2. Test query on replies table
    const { error: repliesError } = await client
      .from('replies')
      .select('id', { count: 'exact', head: true });

    const repliesTableExists = !repliesError || !repliesError.message.includes('does not exist');

    return {
      isConfigured: true,
      urlProvided: true,
      anonKeyProvided: true,
      canConnect: true,
      ticketsTableExists: true,
      repliesTableExists,
      hasRlsAccess: true,
      ticketsCount: count ?? 0,
      advice: 'Successfully connected to Supabase PostgreSQL database! All queries are actively syncing.'
    };
  } catch (err: any) {
    return {
      isConfigured: true,
      urlProvided: true,
      anonKeyProvided: true,
      canConnect: false,
      ticketsTableExists: false,
      repliesTableExists: false,
      hasRlsAccess: false,
      errorMessage: err?.message || 'Network error connecting to Supabase',
      advice: 'Could not connect to Supabase. Check your Project URL for typos (must start with https://).'
    };
  }
}
