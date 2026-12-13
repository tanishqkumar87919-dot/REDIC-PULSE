import { NextResponse } from 'next/server';
import { getPublicEnv, isSupabasePublicConfigured } from '@/config/env';
import { getAuthenticatedUserSession } from '@/lib/auth/user-guard';
import { getRoleDisplayLabel, isStaffRole } from '@/lib/auth/rbac';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabasePublicConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        data: { supabaseConfigured: false, authenticated: false, user: null, unreadCount: 0 },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }

  const session = await getAuthenticatedUserSession();
  if (session.status !== 'authenticated' || !session.user) {
    return NextResponse.json(
      {
        ok: true,
        data: { supabaseConfigured: true, authenticated: false, user: null, unreadCount: 0 },
      },
      { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }

  let unreadCount = 0;
  try {
    const supabase = await createSupabaseServerClient();
    const { count } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', session.user.id)
      .eq('is_read', false);
    unreadCount = count ?? 0;
  } catch {
    unreadCount = 0;
  }

  const { appUrl } = getPublicEnv();
  return NextResponse.json(
    {
      ok: true,
      data: {
        supabaseConfigured: true,
        authenticated: true,
        appUrl,
        unreadCount,
        user: {
          id: session.user.id,
          email: session.user.email,
          fullName: session.user.fullName,
          emailVerified: session.user.emailVerified,
          role: session.user.canonicalRole,
          roleLabel: getRoleDisplayLabel(session.user.role),
          isStaff: isStaffRole(session.user.role),
        },
      },
    },
    { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}
