import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const respond = (success: boolean, payload: Record<string, unknown>) =>
  new Response(JSON.stringify({ success, ...payload }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

async function getCaller(token: string, supabaseUrl: string, anonKey: string) {
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: userData, error: userError } = await authClient.auth.getUser(token)
  if (!userError && userData.user?.id && userData.user.email) {
    return { id: userData.user.id, email: userData.user.email }
  }

  const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token)
  const claimId = typeof claimsData?.claims?.sub === 'string' ? claimsData.claims.sub : null
  const claimEmail = typeof claimsData?.claims?.email === 'string' ? claimsData.claims.email : null

  if (!claimsError && claimId && claimEmail) {
    return { id: claimId, email: claimEmail }
  }

  console.error('delete-user auth verification failed', {
    userError: userError?.message,
    claimsError: claimsError?.message,
  })

  return null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')

    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return respond(false, { error: 'Server configuration error' })
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return respond(false, { error: 'Unauthorized' })
    }

    const token = authHeader.replace('Bearer ', '')
    const caller = await getCaller(token, supabaseUrl, anonKey)

    if (!caller) {
      return respond(false, { error: 'Unauthorized' })
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: adminCheck, error: adminError } = await adminClient
      .from('admin_emails')
      .select('id')
      .eq('email', caller.email)
      .maybeSingle()

    if (adminError || !adminCheck) {
      return respond(false, { error: 'Forbidden: admin access required' })
    }

    const body = await req.json().catch(() => null)
    const userId = body?.user_id

    if (!userId || typeof userId !== 'string') {
      return respond(false, { error: 'user_id is required' })
    }

    if (userId === caller.id) {
      return respond(false, { error: 'Cannot delete yourself' })
    }

    const { data: targetUserData, error: targetUserError } = await adminClient.auth.admin.getUserById(userId)
    if (targetUserError || !targetUserData.user) {
      return respond(false, { error: 'User not found' })
    }

    const targetEmail = targetUserData.user.email ?? null

    const cleanupOperations = [
      adminClient.from('profiles').delete().eq('user_id', userId),
      adminClient.from('solar_projects').delete().eq('user_id', userId),
    ]

    if (targetEmail) {
      cleanupOperations.push(adminClient.from('admin_emails').delete().eq('email', targetEmail))
    }

    const cleanupResults = await Promise.all(cleanupOperations)
    const cleanupError = cleanupResults.find((result) => result.error)?.error
    if (cleanupError) {
      console.error('delete-user cleanup failed', cleanupError)
      return respond(false, { error: 'Failed to clean up user data' })
    }

    const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId)
    if (deleteError) {
      console.error('delete-user auth deletion failed', deleteError)
      return respond(false, { error: deleteError.message })
    }

    return respond(true, { userId })
  } catch (error) {
    console.error('delete-user unexpected error', error)
    return respond(false, {
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})
