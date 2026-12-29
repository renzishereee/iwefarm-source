import React, { createContext, useContext, useState, useEffect } from "react";
import { User } from "@/types/auth";
import { authApi, isTokenExpired } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const storedToken = localStorage.getItem("auth_token");
    const storedUser = localStorage.getItem("auth_user");
    if (storedToken && storedUser) {
      if (isTokenExpired(storedToken)) {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
      } else {
        try {
          const parsedUser = JSON.parse(storedUser);
          setToken(storedToken);
          setUser(parsedUser);
        } catch (error) {
          console.error("Error parsing stored user data:", error);
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_user");
        }
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'auth_token') {
        if (!e.newValue) {
          setToken(null);
          setUser(null);
          queryClient.clear();
        } else if (e.newValue !== e.oldValue) {
          setToken(e.newValue);
          const storedUser = localStorage.getItem('auth_user');
          if (storedUser) {
            try {
              setUser(JSON.parse(storedUser));
            } catch {
            }
          }
          queryClient.clear();
        }
      }
      if (e.key === 'auth_user' && !e.newValue) {
        setUser(null);
        setToken(null);
        queryClient.clear();
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [queryClient]);

  useEffect(() => {
    const handleAuthLogout = () => {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      setToken(null);
      setUser(null);
      queryClient.clear();
    };

    window.addEventListener('auth:logout', handleAuthLogout);
    return () => window.removeEventListener('auth:logout', handleAuthLogout);
  }, [queryClient]);

  const { data: profileData, isError, error } = useQuery({
    queryKey: ["user", token],
    queryFn: () => authApi.getProfileWithToken(token!),
    enabled: !!token,
    staleTime: 0,
    refetchOnMount: true,
    retry: 1,
  });

  useEffect(() => {
    if (isError) {
      console.error("Failed to fetch fresh user profile:", error);
      const status = (error as any)?.response?.status;
      const requestToken = String((error as any)?.config?.headers?.Authorization || "")
        .replace(/^Bearer\s+/i, "")
        .trim();
      const currentToken = localStorage.getItem("auth_token") || "";
      if (status === 401 && token && requestToken === token && currentToken === token) {
        localStorage.removeItem("auth_token");
        localStorage.removeItem("auth_user");
        setToken(null);
        setUser(null);
        queryClient.clear();
      }
      setIsLoading(false);
    }
  }, [isError, error, token, queryClient]);

  useEffect(() => {
    if (profileData?.success && profileData?.data && token) {
      const updatedUser: User = {
        id: profileData.data.id,
        full_name: profileData.data.full_name,
        email: profileData.data.email,
        role: profileData.data.role as
          | "admin"
          | "provider"
          | "user"
          | "staff"
          | "manager",
        phone: profileData.data.phone || "",
        gender: profileData.data.gender as "male" | "female" | "other",
        dob: profileData.data.dob || "",
        address: profileData.data.address || "",
        avatar_url: profileData.data.avatar_url || "",
        referral_code: profileData.data.referral_code || "",
        rank_id: profileData.data.rank_id,
        created_at: profileData.data.created_at,
        updated_at: profileData.data.updated_at,
        permissions: profileData.data.permissions || null,
        effectivePermissions: profileData.data.effectivePermissions || {},
      };

      setUser(updatedUser);
      localStorage.setItem("auth_user", JSON.stringify(updatedUser));

      const savedAccounts = JSON.parse(
        localStorage.getItem("sam_ngoc_linh_saved_accounts") || "[]",
      );
      const existingAccountIndex = savedAccounts.findIndex(
        (acc: { email: string }) => acc.email === updatedUser.email,
      );

      if (existingAccountIndex >= 0) {
        savedAccounts[existingAccountIndex] = {
          ...savedAccounts[existingAccountIndex],
          name: updatedUser.full_name,
          avatar:
            updatedUser.avatar_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(updatedUser.full_name)}&background=random`,
          role: updatedUser.role,
        };
        localStorage.setItem(
          "sam_ngoc_linh_saved_accounts",
          JSON.stringify(savedAccounts),
        );
      }

      setIsLoading(false);
    }
  }, [profileData, token]);

  const login = (newToken: string, newUser: User) => {
    queryClient.clear();
    localStorage.setItem("auth_token", newToken);
    localStorage.setItem("auth_user", JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    queryClient.clear();
  };

  const value = {
    user,
    token,
    login,
    logout,
    isAuthenticated: !!token && !!user,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
