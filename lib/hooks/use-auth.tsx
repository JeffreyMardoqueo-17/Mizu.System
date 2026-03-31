"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { authService } from "@/lib/services/auth";
import type { User } from "@/lib/types/auth";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: { correo: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = authService.getUser();
    if (stored) {
      setUser({
        id: stored.id,
        tenantId: stored.tenantId,
        role: stored.rol,
        email: stored.correo,
        name: stored.nombre,
      });
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: { correo: string; password: string }) => {
    const userInfo = await authService.login(credentials);
    setUser({
      id: userInfo.id,
      tenantId: userInfo.tenantId,
      role: userInfo.rol,
      email: userInfo.correo,
      name: userInfo.nombre,
    });
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
