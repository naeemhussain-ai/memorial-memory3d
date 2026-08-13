import { createContext, useEffect, useState, useCallback } from "react";
import { apiFetch, apiPost, setToken, clearToken } from "@/lib/api-client";
import { changePassword as apiChangePassword, updateProfile as apiUpdateProfile } from "@/lib/memorial-api";
import type { AuthUser } from "@/types/memorial";

interface AuthCtx {
  user: AuthUser | null;
  loading: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  changePassword: (current: string, newPass: string) => Promise<void>;
  updateProfile: (displayName: string) => Promise<void>;
}

export const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ user: AuthUser }>("/auth/me.php")
      .then(r => setUser(r?.user?.id ? r.user : null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const r = await apiPost<{ token: string; user: AuthUser }>("/auth/signup.php", { email, password });
    setToken(r.token);
    setUser(r.user);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const r = await apiPost<{ token: string; user: AuthUser }>("/auth/login.php", { email, password });
    setToken(r.token);
    setUser(r.user);
  }, []);

  const signOut = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const changePasswordFn = useCallback(async (current: string, newPass: string) => {
    await apiChangePassword(current, newPass);
  }, []);

  const updateProfileFn = useCallback(async (displayName: string) => {
    const updated = await apiUpdateProfile(displayName);
    setUser(u => u ? { ...u, display_name: updated.display_name } : null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, loading, signUp, signIn, signOut,
      changePassword: changePasswordFn,
      updateProfile: updateProfileFn,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
