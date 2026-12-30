import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function verifyAdmin(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;

  const token = authHeader.replace('Bearer ', '');
  const supabaseAdmin = getAdminClient();

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return null;

  const { data: roleRow } = await supabaseAdmin
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  return roleRow?.role === 'admin' ? supabaseAdmin : null;
}

export async function GET(req: NextRequest) {
  const supabaseAdmin = await verifyAdmin(req);
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const [{ data: authData, error: authErr }, { data: rolesData, error: rolesErr }] =
    await Promise.all([
      supabaseAdmin.auth.admin.listUsers(),
      supabaseAdmin.from('user_roles').select('*'),
    ]);

  if (authErr || rolesErr) {
    return NextResponse.json(
      { error: authErr?.message || rolesErr?.message },
      { status: 500 }
    );
  }

  const roleMap = new Map((rolesData || []).map((r) => [r.user_id, r]));
  const users = (authData?.users || []).map((u) => {
    const r = roleMap.get(u.id);
    return {
      id: u.id,
      email: u.email ?? '',
      role: r?.role ?? 'user',
      branch_ids: r?.branch_ids ?? [],
    };
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const supabaseAdmin = await verifyAdmin(req);
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { email, password, role, branch_ids } = await req.json();
  const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createErr || !created.user) {
    return NextResponse.json({ error: createErr?.message || 'Failed to create user' }, { status: 400 });
  }

  const { error: roleErr } = await supabaseAdmin.from('user_roles').insert({
    user_id: created.user.id,
    email,
    role: role || 'user',
    branch_ids: role === 'admin' ? [] : branch_ids || [],
  });

  if (roleErr) {
    return NextResponse.json({ error: roleErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const supabaseAdmin = await verifyAdmin(req);
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId, email, role, password, branch_ids } = await req.json();

  if (password && password.trim().length >= 6) {
    const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(userId, {
      password: password.trim(),
    });
    if (pwErr) return NextResponse.json({ error: pwErr.message }, { status: 400 });
  }

  const { error: roleErr } = await supabaseAdmin.from('user_roles').upsert(
    {
      user_id: userId,
      email,
      role,
      branch_ids: role === 'admin' ? [] : branch_ids || [],
    },
    { onConflict: 'user_id' }
  );

  if (roleErr) return NextResponse.json({ error: roleErr.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const supabaseAdmin = await verifyAdmin(req);
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { userId } = await req.json();
  await supabaseAdmin.from('user_roles').delete().eq('user_id', userId);
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
