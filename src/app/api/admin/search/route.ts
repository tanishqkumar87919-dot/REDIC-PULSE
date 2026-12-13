import { apiError, apiSuccess } from '@/lib/api/response';
import { requireAdminApiSession } from '@/lib/auth/admin-guard';
import { canAccessAdminSection, type AdminSectionKey } from '@/lib/auth/rbac';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export interface AdminSearchResultItem {
  id: string;
  section: AdminSectionKey;
  moduleLabel: string;
  title: string;
  subtitle: string;
  status: string;
  href: string;
}

export async function GET(request: Request) {
  try {
    const actor = await requireAdminApiSession('overview');
    const url = new URL(request.url);
    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const supabase = await createSupabaseServerClient();

    const hits: AdminSearchResultItem[] = [];
    const matchText = (text: string) => (!q ? true : text.toLowerCase().includes(q));

    const [articlesRes, govRes, launchRes, devRes, studyRes, repRes, ipoRes, mktRes] =
      await Promise.all([
        canAccessAdminSection(actor.role, 'news')
          ? supabase
              .from('articles')
              .select('id, slug, title, status, categories(short_label)')
              .order('updated_at', { ascending: false })
              .limit(40)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'government')
          ? supabase
              .from('government_schemes')
              .select('id, slug, title, ministry, status')
              .order('updated_at', { ascending: false })
              .limit(25)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'upcoming')
          ? supabase
              .from('upcoming_launches')
              .select('id, slug, title, organization, status')
              .order('updated_at', { ascending: false })
              .limit(25)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'developers')
          ? supabase
              .from('developer_projects')
              .select('id, slug, name, maintainer, status')
              .order('updated_at', { ascending: false })
              .limit(25)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'future')
          ? supabase
              .from('industry_research')
              .select('id, slug, title, sector, status')
              .order('updated_at', { ascending: false })
              .limit(25)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'research')
          ? supabase
              .from('research_reports')
              .select('id, slug, title, research_category, status')
              .order('updated_at', { ascending: false })
              .limit(25)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'markets')
          ? supabase
              .from('ipo_information')
              .select('id, slug, company_name, sector, status')
              .order('updated_at', { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [] }),
        canAccessAdminSection(actor.role, 'markets')
          ? supabase
              .from('market_updates')
              .select('id, symbol, name, exchange, status')
              .order('recorded_at', { ascending: false })
              .limit(20)
          : Promise.resolve({ data: [] }),
      ]);

    for (const a of (articlesRes.data ?? []) as Array<{
      id: string;
      slug: string;
      title: string;
      status: string;
      categories?: { short_label?: string } | null;
    }>) {
      if (matchText(`${a.title} ${a.slug} ${a.categories?.short_label ?? ''}`)) {
        hits.push({
          id: a.id,
          section: 'news',
          moduleLabel: a.categories?.short_label ?? 'Article',
          title: a.title,
          subtitle: `/news/${a.slug}`,
          status: a.status,
          href: `/admin/articles/${a.id}`,
        });
      }
    }

    for (const s of (govRes.data ?? []) as Array<{
      id: string;
      slug: string;
      title: string;
      ministry: string;
      status: string;
    }>) {
      if (matchText(`${s.title} ${s.ministry} ${s.slug}`)) {
        hits.push({
          id: s.id,
          section: 'government',
          moduleLabel: 'Gov Scheme',
          title: s.title,
          subtitle: s.ministry,
          status: s.status,
          href: '/admin/government',
        });
      }
    }

    for (const l of (launchRes.data ?? []) as Array<{
      id: string;
      slug: string;
      title: string;
      organization: string;
      status: string;
    }>) {
      if (matchText(`${l.title} ${l.organization} ${l.slug}`)) {
        hits.push({
          id: l.id,
          section: 'upcoming',
          moduleLabel: 'Launch',
          title: l.title,
          subtitle: l.organization,
          status: l.status,
          href: '/admin/upcoming',
        });
      }
    }

    for (const p of (devRes.data ?? []) as Array<{
      id: string;
      slug: string;
      name: string;
      maintainer: string;
      status: string;
    }>) {
      if (matchText(`${p.name} ${p.maintainer} ${p.slug}`)) {
        hits.push({
          id: p.id,
          section: 'developers',
          moduleLabel: 'Dev Hub',
          title: p.name,
          subtitle: p.maintainer,
          status: p.status,
          href: '/admin/developers',
        });
      }
    }

    for (const st of (studyRes.data ?? []) as Array<{
      id: string;
      slug: string;
      title: string;
      sector: string;
      status: string;
    }>) {
      if (matchText(`${st.title} ${st.sector} ${st.slug}`)) {
        hits.push({
          id: st.id,
          section: 'future',
          moduleLabel: 'Future Dossier',
          title: st.title,
          subtitle: st.sector,
          status: st.status,
          href: '/admin/future',
        });
      }
    }

    for (const rep of (repRes.data ?? []) as Array<{
      id: string;
      slug: string;
      title: string;
      research_category: string;
      status: string;
    }>) {
      if (matchText(`${rep.title} ${rep.research_category} ${rep.slug}`)) {
        hits.push({
          id: rep.id,
          section: 'research',
          moduleLabel: 'Research Report',
          title: rep.title,
          subtitle: rep.research_category,
          status: rep.status,
          href: '/admin/research',
        });
      }
    }

    for (const ipo of (ipoRes.data ?? []) as Array<{
      id: string;
      slug: string;
      company_name: string;
      sector: string;
      status: string;
    }>) {
      if (matchText(`${ipo.company_name} ${ipo.sector} ${ipo.slug}`)) {
        hits.push({
          id: ipo.id,
          section: 'markets',
          moduleLabel: 'IPO',
          title: ipo.company_name,
          subtitle: ipo.sector,
          status: ipo.status,
          href: '/admin/markets',
        });
      }
    }

    for (const m of (mktRes.data ?? []) as Array<{
      id: string;
      symbol: string;
      name: string;
      exchange: string;
      status: string;
    }>) {
      if (matchText(`${m.symbol} ${m.name} ${m.exchange}`)) {
        hits.push({
          id: m.id,
          section: 'markets',
          moduleLabel: 'Market Quote',
          title: `${m.symbol} · ${m.name}`,
          subtitle: m.exchange,
          status: m.status,
          href: '/admin/markets',
        });
      }
    }

    return apiSuccess({ results: hits.slice(0, 30), query: q }, 200, {
      'Cache-Control': 'no-store, max-age=0',
    });
  } catch (error) {
    return apiError(error);
  }
}
