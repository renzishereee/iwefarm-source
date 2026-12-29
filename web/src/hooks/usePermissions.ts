import { useAuth } from '@/contexts/AuthContext';
import { useCallback } from 'react';

export const usePermissions = () => {
  const { user } = useAuth();

  const hasPermission = useCallback(
    (permKey: string): boolean => {
      if (!user) return false;
      if (user.role === 'admin') return true;
      return Boolean(user.effectivePermissions?.[permKey]);
    },
    [user]
  );

  const hasAnyPermission = useCallback(
    (permKeys: string[]): boolean => {
      return permKeys.some((key) => hasPermission(key));
    },
    [hasPermission]
  );

  const hasAllPermissions = useCallback(
    (permKeys: string[]): boolean => {
      return permKeys.every((key) => hasPermission(key));
    },
    [hasPermission]
  );

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    permissions: user?.effectivePermissions || {},
    isAdmin: user?.role === 'admin',
  };
};
