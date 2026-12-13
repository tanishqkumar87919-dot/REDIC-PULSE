import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, '.phase10-test-tmp');

function compileModule(relPath, outRelPath) {
  const fullSrc = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullSrc, 'utf8');

  const rewritten = source.replace(/from\s+['"]@\/([^'"]+)['"]/g, (_m, targetPath) => {
    const targetOut = path.join(OUT_DIR, `${targetPath}.mjs`);
    const currentOutDir = path.dirname(path.join(OUT_DIR, outRelPath));
    let rel = path.relative(currentOutDir, targetOut).replace(/\\/g, '/');
    if (!rel.startsWith('.')) rel = `./${rel}`;
    return `from '${rel}'`;
  });

  const transpiled = ts.transpileModule(rewritten, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
    },
  });

  const dest = path.join(OUT_DIR, outRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, transpiled.outputText, 'utf8');
  return dest;
}

async function main() {
  fs.rmSync(OUT_DIR, { recursive: true, force: true });

  try {
    compileModule('src/lib/api/errors.ts', 'lib/api/errors.mjs');
    compileModule('src/config/verticals.ts', 'config/verticals.mjs');
    compileModule('src/config/module-beats.ts', 'config/module-beats.mjs');
    compileModule('src/lib/cms/rich-text.ts', 'lib/cms/rich-text.mjs');
    const rbacPath = compileModule('src/lib/auth/rbac.ts', 'lib/auth/rbac.mjs');
    compileModule('src/lib/cms/validation.ts', 'lib/cms/validation.mjs');
    const valPath = compileModule('src/lib/auth/validation.ts', 'lib/auth/validation.mjs');
    const proxyRoutesPath = compileModule(
      'src/lib/auth/proxy-routes.ts',
      'lib/auth/proxy-routes.mjs'
    );

    const rbac = await import(pathToFileURL(rbacPath).href);
    const val = await import(pathToFileURL(valPath).href);
    const proxyRoutes = await import(pathToFileURL(proxyRoutesPath).href);

    let passed = 0;
    const runCase = (name, fn) => {
      fn();
      passed += 1;
      console.log(`  ✓ ${name}`);
    };

    console.log('Running REDIC PULSE Phase 10 Auth & 5-Role RBAC Tests...');

    runCase('All 5 canonical roles (Super Admin, Admin, Editor, Author, Registered User) & aliases resolve cleanly', () => {
      assert.deepEqual(
        [...rbac.CANONICAL_PLATFORM_ROLES],
        ['super_admin', 'admin', 'editor', 'author', 'registered_user']
      );
      assert.equal(rbac.getRoleDisplayLabel('super_admin'), 'Super Admin');
      assert.equal(rbac.getRoleDisplayLabel('admin'), 'Admin');
      assert.equal(rbac.getRoleDisplayLabel('editor'), 'Editor');
      assert.equal(rbac.getRoleDisplayLabel('author'), 'Author');
      assert.equal(rbac.getRoleDisplayLabel('registered_user'), 'Registered User');
      // Legacy alias normalization
      assert.equal(rbac.normalizePlatformRole('analyst'), 'author');
      assert.equal(rbac.normalizePlatformRole('reader'), 'registered_user');
    });

    runCase('Registered users are strictly blocked from ALL admin sections and publishing actions', () => {
      for (const nonStaff of ['registered_user', 'reader']) {
        assert.equal(rbac.isStaffRole(nonStaff), false);
        assert.equal(rbac.isAdminRole(nonStaff), false);
        assert.equal(rbac.isSuperAdminRole(nonStaff), false);
        assert.equal(rbac.canPublishContent(nonStaff), false);
        for (const navItem of rbac.ADMIN_NAV_ITEMS) {
          assert.equal(
            rbac.canAccessAdminSection(nonStaff, navItem.key),
            false,
            `${nonStaff} must never access ${navItem.key}`
          );
        }
      }
    });

    runCase('Author, Editor, Admin, and Super Admin enforce least-privilege escalation rules', () => {
      // Author
      assert.equal(rbac.isStaffRole('author'), true);
      assert.equal(rbac.canPublishContent('author'), false);
      assert.equal(rbac.canAccessAdminSection('author', 'news'), true);
      assert.equal(rbac.canAccessAdminSection('author', 'users'), false);
      assert.equal(rbac.canAccessAdminSection('author', 'settings'), false);

      // Editor
      assert.equal(rbac.canPublishContent('editor'), true);
      assert.equal(rbac.canAccessAdminSection('editor', 'seo'), true);
      assert.equal(rbac.canAccessAdminSection('editor', 'users'), false);
      assert.equal(rbac.canAssignRole('editor', 'author'), false);

      // Admin
      assert.equal(rbac.isAdminRole('admin'), true);
      assert.equal(rbac.isSuperAdminRole('admin'), false);
      assert.equal(rbac.canAccessAdminSection('admin', 'users'), true);
      assert.equal(rbac.canAccessAdminSection('admin', 'logs'), true);
      assert.equal(rbac.canAssignRole('admin', 'editor', 'registered_user'), true);
      assert.equal(rbac.canAssignRole('admin', 'admin', 'editor'), false);
      assert.equal(rbac.canAssignRole('admin', 'super_admin', 'editor'), false);
      assert.equal(rbac.canAssignRole('admin', 'author', 'admin'), false);

      // Super Admin
      assert.equal(rbac.isSuperAdminRole('super_admin'), true);
      assert.equal(rbac.canAssignRole('super_admin', 'super_admin', 'registered_user'), true);
      assert.equal(rbac.canAssignRole('super_admin', 'admin', 'registered_user'), true);
      assert.equal(rbac.canAssignRole('super_admin', 'editor', 'admin'), true);
      for (const navItem of rbac.ADMIN_NAV_ITEMS) {
        assert.equal(rbac.canAccessAdminSection('super_admin', navItem.key), true);
      }
    });

    runCase('Edge proxy classifiers protect /profile, /bookmarks, /notifications, /api/user/*, and /admin/*', () => {
      assert.equal(proxyRoutes.isProtectedUserPage('/profile'), true);
      assert.equal(proxyRoutes.isProtectedUserPage('/bookmarks'), true);
      assert.equal(proxyRoutes.isProtectedUserPage('/notifications'), true);
      assert.equal(proxyRoutes.isProtectedUserPage('/news'), false);
      assert.equal(proxyRoutes.isProtectedUserApi('/api/user/bookmarks'), true);
      assert.equal(proxyRoutes.isProtectedUserApi('/api/auth/login'), false);
      assert.equal(proxyRoutes.isProtectedAdminPage('/admin/users'), true);
      assert.equal(proxyRoutes.isProtectedAdminPage('/admin/login'), false);
      assert.equal(proxyRoutes.isProtectedAdminApi('/api/admin/records'), true);
      assert.equal(proxyRoutes.isProtectedAdminApi('/api/admin/auth/login'), false);
    });

    runCase('Auth, profile, newsletter, redirect, and bookmark validators enforce security constraints', () => {
      // Safe redirects (block open redirect attacks)
      assert.equal(val.normalizeSafeRedirectTarget('//evil.com', '/profile'), '/profile');
      assert.equal(val.normalizeSafeRedirectTarget('https://evil.com', '/profile'), '/profile');
      assert.equal(val.normalizeSafeRedirectTarget('/bookmarks?tab=all', '/profile'), '/bookmarks?tab=all');

      // Strong password rules
      assert.throws(() => val.validateStrongPassword('short1'), /at least 8 characters/i);
      assert.throws(() => val.validateStrongPassword('onlyletters'), /letter and one number/i);
      assert.equal(val.validateStrongPassword('SecurePulse9'), 'SecurePulse9');

      // Profile & newsletter validation
      const prof = val.validateProfileUpdateInput({
        fullName: 'Riya Sharma',
        organization: 'FinTech India',
        jobTitle: 'Policy Lead',
        bio: 'Tracks RBI and DPI launches.',
      });
      assert.equal(prof.full_name, 'Riya Sharma');
      assert.equal(prof.organization, 'FinTech India');

      const nl = val.validateNewsletterPreferenceInput({
        fullName: 'Riya Sharma',
        verticalSlug: 'technology-ai',
        cadence: 'market-close',
        subscribed: true,
      });
      assert.equal(nl.cadence, 'market_close');
      assert.equal(nl.status, 'active');

      // Bookmark / reading history mutual exclusion + sample non-UUID guard
      assert.throws(
        () => val.validateBookmarkOrHistoryTarget({ articleId: 'sample-art-01' }),
        /Sample articles cannot be saved/i
      );
      assert.throws(
        () =>
          val.validateBookmarkOrHistoryTarget({
            articleId: '11111111-1111-4111-8111-111111111111',
            researchReportId: '22222222-2222-4222-8222-222222222222',
          }),
        /exactly one target/i
      );
      const okTarget = val.validateBookmarkOrHistoryTarget({
        researchReportId: '22222222-2222-4222-8222-222222222222',
      });
      assert.equal(okTarget.articleId, null);
      assert.equal(okTarget.researchReportId, '22222222-2222-4222-8222-222222222222');
    });

    runCase('SQL migration 0010 provisions 5 roles, escalation guard, category follows & reading history RLS', () => {
      const sql = fs.readFileSync(
        path.join(ROOT, 'supabase/migrations/202612130010_auth_roles_preferences_history.sql'),
        'utf8'
      );
      for (const slug of rbac.CANONICAL_PLATFORM_ROLES) {
        assert.match(sql, new RegExp(`'${slug}'`));
      }
      assert.match(sql, /guard_user_role_escalation/);
      assert.match(sql, /handle_auth_user_email_sync/);
      assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.user_category_follows/);
      assert.match(sql, /CREATE TABLE IF NOT EXISTS public\.reading_history/);
      assert.match(sql, /ALTER TABLE public\.user_category_follows ENABLE ROW LEVEL SECURITY/);
      assert.match(sql, /ALTER TABLE public\.reading_history ENABLE ROW LEVEL SECURITY/);
    });

    console.log(`\nAll ${passed} Phase 10 Auth & RBAC verification tests passed cleanly.`);
  } finally {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
