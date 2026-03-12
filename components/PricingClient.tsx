'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import analytics from '../lib/analytics';
import AuthModal from '../components/AuthModal';
import { en } from '../locales/en';
import { pt } from '../locales/pt';
import { FEATURE_PIX_PAYMENTS } from '../lib/featureFlags';

interface PriceInfo {
  id: string;
  amount: number;
  currency: string;
  interval: string | null;
  display: string;
}

interface PricesData {
  monthly: { usd: PriceInfo; brl: PriceInfo };
  yearly: { usd: PriceInfo; brl: PriceInfo };
}

export default function PricingClient() {
  const { language, t } = useLanguage();
  const { user, tier } = useAuth();
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('monthly');
  const [prices, setPrices] = useState<PricesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [pixLoading, setPixLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const loc = language === 'pt' ? pt : en;
  const currency = language === 'pt' ? 'brl' : 'usd';

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/prices');
        if (res.ok) setPrices(await res.json());
      } catch {}
    })();
    analytics.trackEvent('view_pricing_page', { language });
  }, []);

  const proPrice = prices?.[interval]?.[currency];

  /** Proceed to Stripe checkout (requires authenticated user). */
  const startCheckout = useCallback(async () => {
    setCheckoutLoading(true);
    analytics.trackEvent('begin_checkout', { plan_interval: interval, language, currency, price: proPrice?.amount });
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planInterval: interval, language }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Checkout error:', err);
    } finally {
      setCheckoutLoading(false);
    }
  }, [interval, language]);

  /** Proceed to PIX checkout (pt-language users only). */
  const startPixCheckout = useCallback(async () => {
    setPixLoading(true);
    analytics.trackEvent('begin_pix_checkout', { plan_interval: interval, language });
    try {
      const res = await fetch('/api/pix/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planInterval: interval, language }),
      });
      const data = await res.json();
      if (data.chargeId) {
        // Store QR data for the payment page to read
        sessionStorage.setItem(`pix_${data.chargeId}`, JSON.stringify({
          qrCode: data.qrCode,
          pixCopyPaste: data.pixCopyPaste,
          expiresAt: data.expiresAt,
        }));
        window.location.href = `/pix/${data.chargeId}`;
      }
    } catch (err) {
      console.error('PIX checkout error:', err);
    } finally {
      setPixLoading(false);
    }
  }, [interval, language]);

  // Resume checkout after Google OAuth redirect (user returns authenticated)
  useEffect(() => {
    if (!user) return;
    const pending = globalThis.sessionStorage?.getItem('resumegen_pending_checkout');
    if (pending) {
      globalThis.sessionStorage.removeItem('resumegen_pending_checkout');
      startCheckout();
    }
    const pendingPix = globalThis.sessionStorage?.getItem('resumegen_pending_pix_checkout');
    if (pendingPix) {
      globalThis.sessionStorage.removeItem('resumegen_pending_pix_checkout');
      startPixCheckout();
    }
  }, [user, startCheckout, startPixCheckout]);

  const handleCheckout = async () => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    startCheckout();
  };

  const handlePixCheckout = async () => {
    if (!user) {
      globalThis.sessionStorage?.setItem('resumegen_pending_pix_checkout', '1');
      setShowAuthModal(true);
      return;
    }
    startPixCheckout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <header className="py-6 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-primary">EasyResume</a>
          <a
            href={user ? '/dashboard' : '/'}
            className="text-sm text-gray-600 hover:text-primary transition-colors"
          >
            {user ? t('pricing.free.cta') === t('pricing.free.cta') ? '← Dashboard' : '← Dashboard' : '← Home'}
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {/* Title */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('pricing.title')}</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">{t('pricing.subtitle')}</p>
        </div>

        {/* Interval Toggle */}
        <div className="flex items-center justify-center gap-3 mb-10">
          <button
            onClick={() => setInterval('monthly')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              interval === 'monthly'
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t('pricing.monthly')}
          </button>
          <button
            onClick={() => setInterval('yearly')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              interval === 'yearly'
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {t('pricing.yearly')}
            <span className="ml-2 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
              {t('pricing.yearlyDiscount')}
            </span>
          </button>
        </div>

        {/* Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Card */}
          <div className="border border-gray-200 rounded-2xl p-8 bg-white">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('pricing.free.name')}</h2>
            <div className="mb-6">
              <span className="text-4xl font-bold text-gray-900">{t('pricing.free.price')}</span>
              <span className="text-gray-500 ml-2">/ {t('pricing.free.period')}</span>
            </div>
            <a
              href={user ? '/dashboard' : '/'}
              className="block w-full text-center py-3 px-6 rounded-lg border-2 border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors mb-8"
            >
              {t('pricing.free.cta')}
            </a>
            <ul className="space-y-3">
              {(loc.pricing.free.features as string[]).map((feature, i) => (
                <li key={i} className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-gray-700">{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pro Card */}
          <div className="border-2 border-primary rounded-2xl p-8 bg-white relative">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-xs font-semibold px-3 py-1 rounded-full">
              {t('pricing.pro.badge')}
            </span>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('pricing.pro.name')}</h2>
            <div className="mb-6">
              {proPrice ? (
                <>
                  <span className="text-4xl font-bold text-gray-900">{proPrice.display}</span>
                  <span className="text-gray-500 ml-2">
                    / {interval === 'monthly' ? (language === 'pt' ? 'mês' : 'mo') : (language === 'pt' ? 'ano' : 'yr')}
                  </span>
                  {interval === 'yearly' && (
                    <div className="mt-1 text-sm text-gray-500">
                      {(() => {
                        const monthly = proPrice.amount / 12;
                        const formatted = proPrice.currency === 'brl'
                          ? `R$ ${(monthly / 100).toFixed(2).replace('.', ',')}`
                          : `$${(monthly / 100).toFixed(2)}`;
                        return language === 'pt'
                          ? `≈ ${formatted} / mês`
                          : `≈ ${formatted} / mo`;
                      })()}
                    </div>
                  )}
                </>
              ) : (
                <span className="text-4xl font-bold text-gray-900">
                  {language === 'pt'
                    ? (interval === 'monthly' ? 'R$ 49,90' : 'R$ 299,90')
                    : (interval === 'monthly' ? '$9.99' : '$59.99')}
                </span>
              )}
            </div>
            {tier === 'pro' ? (
              <button
                disabled
                className="block w-full text-center py-3 px-6 rounded-lg bg-gray-100 text-gray-500 font-medium cursor-default mb-8"
              >
                {t('pricing.pro.ctaActive')}
              </button>
            ) : (
              <div className="mb-8 space-y-3">
                <button
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  className="block w-full text-center py-3 px-6 rounded-lg bg-primary text-white font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
                >
                  {checkoutLoading ? '...' : t('pricing.pro.cta')}
                </button>
                {FEATURE_PIX_PAYMENTS && language === 'pt' && (
                  <button
                    onClick={handlePixCheckout}
                    disabled={pixLoading}
                    className="block w-full text-center py-3 px-6 rounded-lg border-2 border-teal-500 text-teal-700 font-medium hover:bg-teal-50 transition-colors disabled:opacity-60"
                  >
                    {pixLoading ? '...' : t('pricing.payWithPix')}
                  </button>
                )}
              </div>
            )}
            <ul className="space-y-3">
              {(loc.pricing.pro.features as string[]).map((feature, i) => (
                <li key={i} className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-gray-700">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center text-gray-900 mb-8">{t('pricing.faq.title')}</h2>
          <div className="space-y-6">
            {['q1', 'q2', 'q3'].map((key) => (
              <details key={key} className="group border border-gray-200 rounded-lg p-4">
                <summary className="flex items-center justify-between cursor-pointer font-medium text-gray-900">
                  {t(`pricing.faq.${key}`)}
                  <svg className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <p className="mt-3 text-gray-600">{t(`pricing.faq.${key.replace('q', 'a')}`)}</p>
              </details>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-sm text-gray-400">
        © {new Date().getFullYear()} EasyResume
      </footer>

      {/* Auth modal for unauthenticated checkout */}
      <AuthModal
        open={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        gatePrompt={t('auth.signInPrompt')}
        onAuthenticated={() => {
          setShowAuthModal(false);
          const pendingPix = globalThis.sessionStorage?.getItem('resumegen_pending_pix_checkout');
          if (pendingPix) {
            globalThis.sessionStorage.removeItem('resumegen_pending_pix_checkout');
            startPixCheckout();
          } else {
            startCheckout();
          }
        }}
        onBeforeGoogleRedirect={() => {
          globalThis.sessionStorage?.setItem('resumegen_pending_checkout', '1');
        }}
      />
    </div>
  );
}
