import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function verifyAdminCaller(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) return null;

  const token = authHeader.replace('Bearer ', '');
  const userClient = createClient(supabaseUrl, supabaseAnonKey);
  const { data: { user }, error } = await userClient.auth.getUser(token);
  if (error || !user) return null;

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);
  const { data: roleData } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (roleData?.role !== 'admin') return null;
  return { user, adminClient };
}

export async function GET(req: Request) {
  const auth = await verifyAdminCaller(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { data: usersData, error } = await auth.adminClient.auth.admin.listUsers();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: rolesData } = await auth.adminClient.from('user_roles').select('*');
  const roleMap = new Map((rolesData || []).map((r) => [r.user_id, r]));

  const users = usersData.users.map((u) => {
    const info = roleMap.get(u.id);
    return {
      id: u.id,
      email: u.email,
      role: info?.role || 'user',
      branch_ids: info?.branch_ids || [],
      created_at: u.created_at,
    };
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const auth = await verifyAdminCaller(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { email, password, role, branch_ids } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  const { data: created, error } = await auth.adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await auth.adminClient.from('user_roles').upsert({
    user_id: created.user.id,
    email: created.user.email,
    role: role === 'admin' ? 'admin' : 'user',
    branch_ids: Array.isArray(branch_ids) ? branch_ids : [],
  });

  return NextResponse.json({ success: true });
}

export async function PATCH(req: Request) {
  const auth = await verifyAdminCaller(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { userId, email, role, password, branch_ids } = await req.json();
  if (!userId) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

  if (password && password.trim().length > 0) {
    const { error: pwError } = await auth.adminClient.auth.admin.updateUserById(userId, {
      password: password.trim(),
    });
    if (pwError) return NextResponse.json({ error: pwError.message }, { status: 400 });
  }

  const { error: roleError } = await auth.adminClient.from('user_roles').upsert({
    user_id: userId,
    email,
    role: role === 'admin' ? 'admin' : 'user',
    branch_ids: Array.isArray(branch_ids) ? branch_ids : [],
  });

  if (roleError) return NextResponse.json({ error: roleError.message }, { status: 400 });
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  const auth = await verifyAdminCaller(req);
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

  if (userId === auth.user.id) {
    return NextResponse.json({ error: 'You cannot delete your own account' }, { status: 400 });
  }

  const { error } = await auth.adminClient.auth.admin.deleteUser(userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ success: true });
}
