export function isProtectedAdminPage(pathname: string): boolean {
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return false;
  }
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export function isProtectedAdminApi(pathname: string): boolean {
  if (pathname.startsWith('/api/admin/auth/')) {
    return false;
  }
  return pathname === '/api/admin' || pathname.startsWith('/api/admin/');
}

export function isProtectedUserPage(pathname: string): boolean {
  return (
    pathname === '/profile' ||
    pathname.startsWith('/profile/') ||
    pathname === '/bookmarks' ||
    pathname.startsWith('/bookmarks/') ||
    pathname === '/notifications' ||
    pathname.startsWith('/notifications/')
  );
}

export function isProtectedUserApi(pathname: string): boolean {
  return pathname === '/api/user' || pathname.startsWith('/api/user/');
}
