import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const authHeader = req.headers.get('Authorization') || '';
    const jwt = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!jwt) {
      return jsonResponse({ error: 'Missing Authorization token' }, 401);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const expectedPassId =
      Deno.env.get('ACADEMY_TEACHER_PASS_ID') ||
      Deno.env.get('ACADEMY_STUDENT_PASS_ID');

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Supabase service configuration is missing' }, 500);
    }

    if (!expectedPassId) {
      return jsonResponse(
        { error: 'ACADEMY_TEACHER_PASS_ID secret is not configured' },
        500
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerData, error: userErr } = await supabaseAdmin.auth.getUser(jwt);
    if (userErr || !callerData?.user) {
      return jsonResponse({ error: 'Invalid or expired JWT' }, 401);
    }

    const { data: adminProfile, error: profileErr } = await supabaseAdmin
      .from('academy_users')
      .select('role, is_active')
      .eq('id', callerData.user.id)
      .single();

    if (
      profileErr ||
      !adminProfile ||
      adminProfile.role !== 'admin' ||
      adminProfile.is_active === false
    ) {
      return jsonResponse({ error: 'Admin role required' }, 403);
    }

    const body = await req.json();
    const adminPassId = String(body?.adminPassId || '').trim();
    const fullName = String(body?.fullName || '').trim();
    const admissionNo = String(body?.admissionNo || '').trim();
    const className = String(body?.className || '').trim();
    const parentContact = String(body?.parentContact || '').trim();
    const password = String(body?.password || admissionNo).trim();

    if (!adminPassId || adminPassId !== expectedPassId) {
      return jsonResponse({ error: 'Invalid Admin Pass ID' }, 403);
    }

    if (!fullName || !admissionNo || !className || !parentContact) {
      return jsonResponse(
        {
          error:
            'Full name, admission number, class/grade, and parent contact are required',
        },
        400
      );
    }

    if (password.length < 6) {
      return jsonResponse(
        {
          error:
            'Student password (defaulting to admission number) must be at least 6 characters long',
        },
        400
      );
    }

    const { data: existingAdm, error: admErr } = await supabaseAdmin
      .from('academy_users')
      .select('id')
      .ilike('admission_no', admissionNo)
      .limit(1);

    if (admErr) {
      return jsonResponse({ error: admErr.message }, 400);
    }

    if (existingAdm && existingAdm.length > 0) {
      return jsonResponse(
        {
          error: `Admission number "${admissionNo}" is already assigned to another student.`,
        },
        409
      );
    }

    let email = String(body?.email || '').trim().toLowerCase();
    let generatedEmail = false;

    if (!email) {
      const normalizedAdmNo = admissionNo
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '');
      if (!normalizedAdmNo) {
        return jsonResponse(
          { error: 'Admission number is required to generate a student email' },
          400
        );
      }
      email = `${normalizedAdmNo}@academy.local`;
      generatedEmail = true;
    }

    const { data: createdAuth, error: createErr } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          role: 'student',
          admission_no: admissionNo,
          class_name: className,
          guardian_phone: parentContact,
        },
      });

    if (createErr || !createdAuth?.user) {
      return jsonResponse(
        { error: createErr?.message || 'Failed to create auth user' },
        400
      );
    }

    const { error: upsertErr } = await supabaseAdmin
      .from('academy_users')
      .upsert(
        {
          id: createdAuth.user.id,
          role: 'student',
          full_name: fullName,
          email,
          admission_no: admissionNo,
          class_name: className,
          guardian_phone: parentContact,
          is_active: true,
        },
        { onConflict: 'id' }
      );

    if (upsertErr) {
      await supabaseAdmin.auth.admin.deleteUser(createdAuth.user.id);
      return jsonResponse({ error: upsertErr.message }, 400);
    }

    return jsonResponse(
      { ok: true, userId: createdAuth.user.id, email, generatedEmail },
      201
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return jsonResponse({ error: message }, 500);
  }
});