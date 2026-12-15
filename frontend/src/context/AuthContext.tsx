import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { apiRequest } from '@/lib/api';
import { getSupabaseClient, isSupabaseClientConfigured } from '@/lib/supabase';

interface AdminProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: 'super_admin' | 'admin' | 'editor';
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  adminProfile: AdminProfile | null;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  adminProfile: null,
  loading: true,
  signInWithPassword: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const verifyAdminRole = async (accessToken: string | undefined) => {
    if (!accessToken) {
      setAdminProfile(null);
      return;
    }
    try {
      const res = await apiRequest<{ admin: AdminProfile }>('/admin/me', {
        token: accessToken,
      });
      setAdminProfile(res.admin);
    } catch {
      setAdminProfile(null);
    }
  };

  useEffect(() => {
    if (!isSupabaseClientConfigured()) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      verifyAdminRole(data.session?.access_token).finally(() => setLoading(false));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      void verifyAdminRole(nextSession?.access_token);
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const signInWithPassword = async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSession(data.session);
    setUser(data.user);
    await verifyAdminRole(data.session?.access_token);
  };

  const signOut = async () => {
    if (isSupabaseClientConfigured()) {
      await getSupabaseClient().auth.signOut();
    }
    setSession(null);
    setUser(null);
    setAdminProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        adminProfile,
        loading,
        signInWithPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
