export const ADMIN_USER_ID = 1;

export function isAdminUser(user) {
  return user?.role === 'admin' && Number(user.id) === ADMIN_USER_ID;
}

export function getDashboardPath(user) {
  if (isAdminUser(user)) return '/admin';
  if (user?.role === 'owner') return '/owner';
  return '/dashboard';
}
