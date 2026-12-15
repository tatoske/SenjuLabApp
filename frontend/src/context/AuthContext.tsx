import React, { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { UserRole } from "@/data/admin";
import { apiFetch } from "@/lib/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  memberCode: string;
  points: number;
  birthday?: string | null;
  phone?: string | null;
  favoriteGame?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  idleTimeoutMinutes: number;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    birthday?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (payload: {
    name: string;
    phone?: string;
    birthday?: string;
    favoriteGame?: string;
  }) => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const lastActivityRef = useRef<number>(Date.now());

  const { data, isLoading } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () =>
      apiFetch<{ user: AuthUser | null; idleTimeoutMinutes?: number }>(
        "/api/auth/me",
      ),
    staleTime: 30_000,
    retry: false,
  });

  const user = data?.user ?? null;
  const idleTimeoutMinutes = data?.idleTimeoutMinutes ?? 15;

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local cache even if session already expired
    }
    window.dispatchEvent(new Event("senju:logout"));
    queryClient.setQueryData(["auth", "me"], {
      user: null,
      idleTimeoutMinutes,
    });
    await queryClient.invalidateQueries();
  }, [queryClient, idleTimeoutMinutes]);

  useEffect(() => {
    if (!user) return;

    lastActivityRef.current = Date.now();
    const markActive = () => {
      lastActivityRef.current = Date.now();
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ] as const;
    for (const ev of events) {
      window.addEventListener(ev, markActive, { passive: true });
    }

    const timeoutMs = idleTimeoutMinutes * 60 * 1000;
    const intervalId = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= timeoutMs) {
        void logout().then(() => {
          toast.warning("Sesión cerrada por inactividad.");
          if (!window.location.pathname.startsWith("/auth")) {
            window.location.assign("/auth?reason=idle");
          }
        });
      }
    }, 15_000);

    return () => {
      for (const ev of events) {
        window.removeEventListener(ev, markActive);
      }
      window.clearInterval(intervalId);
    };
  }, [user, idleTimeoutMinutes, logout]);

  const login = async (email: string, password: string) => {
    const res = await apiFetch<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    lastActivityRef.current = Date.now();
    queryClient.setQueryData(["auth", "me"], {
      user: res.user,
      idleTimeoutMinutes,
    });
    await queryClient.invalidateQueries();
    return res.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    birthday?: string;
  }) => {
    const res = await apiFetch<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    lastActivityRef.current = Date.now();
    queryClient.setQueryData(["auth", "me"], {
      user: res.user,
      idleTimeoutMinutes,
    });
    await queryClient.invalidateQueries();
    return res.user;
  };

  const updateProfile = async (payload: {
    name: string;
    phone?: string;
    birthday?: string;
    favoriteGame?: string;
  }) => {
    const res = await apiFetch<{ user: AuthUser }>("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    queryClient.setQueryData(["auth", "me"], {
      user: res.user,
      idleTimeoutMinutes,
    });
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        idleTimeoutMinutes,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe usarse dentro de AuthProvider");
  }
  return ctx;
}
