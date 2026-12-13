import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const DATABASE_TS = path.join(ROOT, 'src', 'types', 'database.ts');

const REQUIRED_TABLES = [
  'users',
  'user_roles',
  'articles',
  'categories',
  'authors',
  'tags',
  'article_tags',
  'article_sources',
  'media_library',
  'market_updates',
  'ipo_information',
  'government_schemes',
  'upcoming_launches',
  'developer_projects',
  'industry_research',
  'research_reports',
  'newsletter_subscribers',
  'bookmarks',
  'notifications',
  'user_category_follows',
  'reading_history',
  'admin_activity_logs',
  'website_settings',
];

const REQUIRED_BUCKETS = ['public-media', 'research-reports', 'user-avatars'];

const migrationFiles = fs
  .readdirSync(MIGRATIONS_DIR)
  .filter((name) => name.endsWith('.sql'))
  .sort();

if (migrationFiles.length === 0) {
  console.error('FAIL: No SQL migration files found.');
  process.exit(1);
}

const fullSql = migrationFiles
  .map((file) => fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'))
  .join('\n\n');

const tsSchema = fs.readFileSync(DATABASE_TS, 'utf8');

const errors = [];

for (const table of REQUIRED_TABLES) {
  const createPattern = new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${table}\\b`);
  if (!createPattern.test(fullSql)) {
    errors.push(`Missing CREATE TABLE public.${table} in SQL migrations.`);
  }

  const rlsPattern = new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`);
  if (!rlsPattern.test(fullSql)) {
    errors.push(`Missing ENABLE ROW LEVEL SECURITY on public.${table}.`);
  }

  const tsPattern = new RegExp(`\\b${table}:\\s*\\{`);
  if (!tsPattern.test(tsSchema)) {
    errors.push(`Missing table definition "${table}" in src/types/database.ts.`);
  }
}

for (const bucket of REQUIRED_BUCKETS) {
  if (!fullSql.includes(`'${bucket}'`)) {
    errors.push(`Missing storage bucket definition '${bucket}' in migrations.`);
  }
}

if (!fullSql.includes('CREATE POLICY') || !fullSql.includes('ON storage.objects')) {
  errors.push('Missing storage.objects RLS policies in migrations.');
}

if (errors.length > 0) {
  console.error('Migration & schema validation FAILED:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(
  `PASSED: Verified ${migrationFiles.length} migration files, ${REQUIRED_TABLES.length} RLS-enabled tables, ${REQUIRED_BUCKETS.length} storage buckets, and matching TypeScript definitions.`
);
