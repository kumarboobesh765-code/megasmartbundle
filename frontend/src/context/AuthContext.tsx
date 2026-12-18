import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { ApiError, apiRequest } from '@/lib/api';
import { getSupabaseClient, isSupabaseClientConfigured } from '@/lib/supabase';

interface AdminProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: 'super_admin' | 'admin' | 'editor';
}

type AdminStatus = 'idle' | 'checking' | 'authorized' | 'not_admin' | 'error';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  adminProfile: AdminProfile | null;
  adminStatus: AdminStatus;
  adminError: string | null;
  loading: boolean;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  retryAdminCheck: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  adminProfile: null,
  adminStatus: 'idle',
  adminError: null,
  loading: true,
  signInWithPassword: async () => {},
  retryAdminCheck: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus>('idle');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const verifyRequestIdRef = useRef(0);
  const adminProfileRef = useRef<AdminProfile | null>(null);
  adminProfileRef.current = adminProfile;

  const verifyAdminRole = useCallback(
    async (
      accessToken: string | undefined,
      options: { keepExistingOnTransientError?: boolean; allowRefresh?: boolean } = {}
    ) => {
      const requestId = ++verifyRequestIdRef.current;

      if (!accessToken) {
        setAdminProfile(null);
        setAdminStatus('idle');
        setAdminError(null);
        return;
      }

      if (!options.keepExistingOnTransientError || !adminProfileRef.current) {
        setAdminStatus('checking');
      }
      setAdminError(null);

      try {
        const res = await apiRequest<{ admin: AdminProfile }>('/admin/me', {
          token: accessToken,
        });
        if (requestId !== verifyRequestIdRef.current) return;
        setAdminProfile(res.admin);
        setAdminStatus('authorized');
        setAdminError(null);
      } catch (err) {
        if (requestId !== verifyRequestIdRef.current) return;

        // If the cached JWT just expired (e.g. browser tab slept), refresh once and retry
        if (err instanceof ApiError && err.status === 401 && options.allowRefresh !== false && isSupabaseClientConfigured()) {
          try {
            const supabase = getSupabaseClient();
            const { data: refreshed } = await supabase.auth.refreshSession();
            const freshToken = refreshed.session?.access_token;
            if (freshToken && freshToken !== accessToken) {
              setSession(refreshed.session);
              setUser(refreshed.session?.user ?? null);
              const retryRes = await apiRequest<{ admin: AdminProfile }>('/admin/me', {
                token: freshToken,
              });
              if (requestId !== verifyRequestIdRef.current) return;
              setAdminProfile(retryRes.admin);
              setAdminStatus('authorized');
              setAdminError(null);
              return;
            }
          } catch {
            // Fall through to normal error handling below
          }
        }

        if (err instanceof ApiError && err.status === 403) {
          setAdminProfile(null);
          setAdminStatus('not_admin');
          setAdminError(null);
          return;
        }

        if (err instanceof ApiError && err.status === 401) {
          setAdminProfile(null);
          setAdminStatus('idle');
          setAdminError('Your admin session expired. Please sign in again.');
          return;
        }

        // Transient network / Vercel cold-start / 5xx error: do not falsely mark as not_admin
        if (options.keepExistingOnTransientError && adminProfileRef.current) {
          setAdminStatus('authorized');
          return;
        }

        setAdminProfile(null);
        setAdminStatus('error');
        setAdminError(
          err instanceof Error
            ? `Unable to verify admin session (${err.message}).`
            : 'Unable to reach backend to verify admin session.'
        );
      }
    },
    []
  );

  useEffect(() => {
    if (!isSupabaseClientConfigured()) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      verifyAdminRole(data.session?.access_token, { allowRefresh: true }).finally(() =>
        setLoading(false)
      );
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      const keepExistingOnTransientError = event === 'TOKEN_REFRESHED';
      void verifyAdminRole(nextSession?.access_token, {
        keepExistingOnTransientError,
        allowRefresh: event !== 'SIGNED_IN',
      });
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [verifyAdminRole]);

  const signInWithPassword = async (email: string, password: string) => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSession(data.session);
    setUser(data.user);
    await verifyAdminRole(data.session?.access_token, { allowRefresh: false });
  };

  const retryAdminCheck = async () => {
    if (!isSupabaseClientConfigured()) return;
    const supabase = getSupabaseClient();
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    setUser(data.session?.user ?? null);
    await verifyAdminRole(data.session?.access_token, { allowRefresh: true });
  };

  const signOut = async () => {
    verifyRequestIdRef.current++;
    if (isSupabaseClientConfigured()) {
      await getSupabaseClient().auth.signOut();
    }
    setSession(null);
    setUser(null);
    setAdminProfile(null);
    setAdminStatus('idle');
    setAdminError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        adminProfile,
        adminStatus,
        adminError,
        loading,
        signInWithPassword,
        retryAdminCheck,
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
