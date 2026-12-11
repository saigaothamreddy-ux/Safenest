import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, clearToken, getToken, setToken } from "../lib/api";

export type UserRole = "victim" | "coordinator" | "professional" | "admin" | "emergency_admin";

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  preferred_language: "en" | "hi";
  roles: UserRole[];
}

interface AuthCtx {
  user: AuthUser | null;
  victimProfile: any;
  professionalProfile: any;
  unreadNotifications: number;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    email: string;
    password: string;
    display_name: string;
    role: "victim" | "professional";
    preferred_language: "en" | "hi";
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  getDefaultDashboardPath: (u?: AuthUser | null) => string;
}

const AuthContext = createContext<AuthCtx | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [victimProfile, setVictimProfile] = useState<any>(null);
  const [professionalProfile, setProfessionalProfile] = useState<any>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setVictimProfile(null);
      setProfessionalProfile(null);
      setUnreadNotifications(0);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<any>("/auth/me");
      setUser(res.user);
      setVictimProfile(res.victim_profile);
      setProfessionalProfile(res.professional_profile);
      setUnreadNotifications(res.unread_notifications || 0);
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<any>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setToken(res.token, res.expiresInSeconds || 3600);
    setUser(res.user);
    await refreshMe();
    return res.user as AuthUser;
  };

  const register = async (payload: {
    email: string;
    password: string;
    display_name: string;
    role: "victim" | "professional";
    preferred_language: "en" | "hi";
  }) => {
    const res = await apiRequest<any>("/auth/register", {
      method: "POST",
      body: payload,
    });
    setToken(res.token, res.expiresInSeconds || 3600);
    setUser(res.user);
    await refreshMe();
    return res.user as AuthUser;
  };

  const logout = async () => {
    try {
      if (getToken()) {
        await apiRequest("/auth/logout", { method: "POST" });
      }
    } catch {
      // ignore
    }
    clearToken();
    setUser(null);
    setVictimProfile(null);
    setProfessionalProfile(null);
    setUnreadNotifications(0);
  };

  const getDefaultDashboardPath = (target?: AuthUser | null) => {
    const u = target ?? user;
    if (!u) return "/auth";
    if (u.roles.includes("admin") || u.roles.includes("emergency_admin")) return "/dashboard/admin";
    if (u.roles.includes("coordinator")) return "/dashboard/coordinator";
    if (u.roles.includes("professional")) return "/dashboard/professional";
    return "/dashboard/user";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        victimProfile,
        professionalProfile,
        unreadNotifications,
        loading,
        login,
        register,
        logout,
        refreshMe,
        getDefaultDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
