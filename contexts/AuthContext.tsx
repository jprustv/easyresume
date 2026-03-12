"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { createSupabaseBrowserClient } from '../lib/supabase-browser';
import type { User, Session, SupabaseClient } from '@supabase/supabase-js';
import type { UserTier } from '../types';

export interface SubscriptionSnapshot {
  tier: UserTier;
  status?: string | null;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  paymentMethod?: string | null;
}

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
  paymentMethod: string | null;
  refreshSubscription: () => Promise<void>;
  /** Apply already-fetched subscription data without making an API call */
  applySubscriptionData: (data: SubscriptionSnapshot) => void;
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
  paymentMethod: null,
  refreshSubscription: async () => {},
  applySubscriptionData: () => {},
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
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);

  // Track which user we already fetched subscription for — prevents duplicate calls
  const lastFetchedUserIdRef = useRef<string | null>(null);
  const subscriptionFetchedRef = useRef(false);

  const fetchSubscription = useCallback(async (force = false) => {
    if (!force && subscriptionFetchedRef.current) return;
    subscriptionFetchedRef.current = true;
    setSubscriptionLoading(true);
    try {
      const res = await fetch('/api/subscription');
      if (res.ok) {
        const data = await res.json();
        setTier(data.tier ?? 'free');
        setSubscriptionStatus(data.status ?? null);
        setSubscriptionEnd(data.currentPeriodEnd ?? null);
        setCancelAtPeriodEnd(data.cancelAtPeriodEnd ?? false);
        setPaymentMethod(data.paymentMethod ?? null);
      } else {
        setTier('free');
        setSubscriptionStatus(null);
        setPaymentMethod(null);
      }
    } catch {
      setTier('free');
      setSubscriptionStatus(null);
      setPaymentMethod(null);
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  const refreshSubscription = useCallback(async () => {
    await fetchSubscription(true);
  }, [fetchSubscription]);

  /** Apply pre-fetched subscription data directly (no API call) */
  const applySubscriptionData = useCallback((data: SubscriptionSnapshot) => {
    subscriptionFetchedRef.current = true;
    setTier(data.tier ?? 'free');
    setSubscriptionStatus(data.status ?? null);
    setSubscriptionEnd(data.currentPeriodEnd ?? null);
    setCancelAtPeriodEnd(data.cancelAtPeriodEnd ?? false);
    setPaymentMethod(data.paymentMethod ?? null);
    setSubscriptionLoading(false);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let initialised = false;

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!initialised) {
        initialised = true;
        setSession(s);
        setUser(s?.user ?? null);
        setLoading(false);
      }
    });

    // Listen for auth state changes — skip duplicates from INITIAL_SESSION
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      if (!initialised) {
        initialised = true;
        setSession(s);
        setUser(s?.user ?? null);
        setLoading(false);
        return;
      }
      // Only update user ref if the actual user changed
      setSession(s);
      const newUser = s?.user ?? null;
      setUser((prev) => {
        if (prev?.id === newUser?.id) return prev; // keep ref stable
        return newUser;
      });
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  // Fetch subscription once per unique user ID
  // Skip the auto-fetch when returning from Stripe checkout — DashboardClient's
  // verify effect will apply the subscription data directly via applySubscriptionData.
  useEffect(() => {
    if (user) {
      if (lastFetchedUserIdRef.current !== user.id) {
        lastFetchedUserIdRef.current = user.id;
        subscriptionFetchedRef.current = false;

        // If we're on a checkout-success redirect, don't auto-fetch —
        // the verify call will set subscription data without a race.
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          if (params.get('subscription_success') === 'true' && params.get('session_id')) {
            subscriptionFetchedRef.current = true; // block auto-fetch
            return;
          }
        }

        fetchSubscription();
      }
    } else {
      lastFetchedUserIdRef.current = null;
      subscriptionFetchedRef.current = false;
      setTier('free');
      setSubscriptionStatus(null);
      setSubscriptionEnd(null);
      setCancelAtPeriodEnd(false);
      setPaymentMethod(null);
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
      tier, subscriptionLoading, subscriptionStatus, subscriptionEnd, cancelAtPeriodEnd, paymentMethod,
      refreshSubscription, applySubscriptionData,
      signUp, signIn, signInWithGoogle, signOut,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
