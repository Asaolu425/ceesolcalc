import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return json({ error: 'Server configuration error' }, 500)
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const token = authHeader.replace('Bearer ', '')

    const supabaseAuth = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const {
      data: claimsData,
      error: claimsError,
    } = await supabaseAuth.auth.getClaims(token)

    const userId = claimsData?.claims?.sub
    const email = typeof claimsData?.claims?.email === 'string' ? claimsData.claims.email : null

    if (claimsError || !userId || !email) {
      return json({ error: 'Unauthorized' }, 401)
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: adminCheck, error: adminError } = await supabaseAdmin
      .from('admin_emails')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    if (adminError || !adminCheck) {
      return json({ error: 'Forbidden: admin access required' }, 403)
    }

    const body = await req.json().catch(() => null)
    const user_id = body?.user_id

    if (!user_id || typeof user_id !== 'string') {
      return json({ error: 'user_id is required' }, 400)
    }

    if (user_id === userId) {
      return json({ error: 'Cannot delete yourself' }, 400)
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user_id)
    if (deleteError) {
      return json({ error: deleteError.message }, 400)
    }

    return json({ success: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return json({ error: message }, 500)
  }
})
