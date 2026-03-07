"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { createSupabaseBrowserClient } from '../lib/supabase-browser';
import type { User, Session, SupabaseClient } from '@supabase/supabase-js';
import type { UserTier } from '../types';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  // Subscription state
  tier: UserTier;
  subscriptionLoading: boolean;
  subscriptionStatus: string | null;
  subscriptionEnd: string | null;
  cancelAtPeriodEnd: boolean;
  refreshSubscription: () => Promise<void>;
  // Auth methods
  signUp: (email: string, password: string, language?: string) => Promise<{ error?: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error?: string | null }>;
  signInWithGoogle: () => Promise<{ error?: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: false,
  tier: 'free',
  subscriptionLoading: false,
  subscriptionStatus: null,
  subscriptionEnd: null,
  cancelAtPeriodEnd: false,
  refreshSubscription: async () => {},
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signInWithGoogle: async () => ({ error: null }),
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [supabase] = useState<SupabaseClient | null>(() => createSupabaseBrowserClient());

  // Subscription state
  const [tier, setTier] = useState<UserTier>('free');
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [subscriptionEnd, setSubscriptionEnd] = useState<string | null>(null);
  const [cancelAtPeriodEnd, setCancelAtPeriodEnd] = useState(false);

  const fetchSubscription = useCallback(async () => {
    setSubscriptionLoading(true);
    try {
      const res = await fetch('/api/subscription');
      if (res.ok) {
        const data = await res.json();
        setTier(data.tier ?? 'free');
        setSubscriptionStatus(data.status ?? null);
        setSubscriptionEnd(data.currentPeriodEnd ?? null);
        setCancelAtPeriodEnd(data.cancelAtPeriodEnd ?? false);
      } else {
        setTier('free');
        setSubscriptionStatus(null);
      }
    } catch {
      setTier('free');
      setSubscriptionStatus(null);
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    await fetchSubscription();
  }, [fetchSubscription]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(false);
    });

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  // Fetch subscription whenever user changes
  useEffect(() => {
    if (user) {
      fetchSubscription();
    } else {
      setTier('free');
      setSubscriptionStatus(null);
      setSubscriptionEnd(null);
      setCancelAtPeriodEnd(false);
    }
  }, [user, fetchSubscription]);

  const signUp = useCallback(async (email: string, password: string, language?: string) => {
    if (!supabase) return { error: 'Auth not configured' };
    const locale = language === 'pt' ? 'pt-br' : 'en-us';
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { language: locale },
      },
    });
    return { error: error?.message || null };
  }, [supabase]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Auth not configured' };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message || null };
  }, [supabase]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return { error: 'Auth not configured' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    return { error: error?.message || null };
  }, [supabase]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, [supabase]);

  return (
    <AuthContext.Provider value={{
      user, session, loading,
      tier, subscriptionLoading, subscriptionStatus, subscriptionEnd, cancelAtPeriodEnd,
      refreshSubscription,
      signUp, signIn, signInWithGoogle, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
