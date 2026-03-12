'use client';

import React, { useState } from 'react';
import { FileText, ArrowLeft, Loader2, Crown, ExternalLink } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import analytics from '../lib/analytics';
import AuthModal from './AuthModal';
import { FEATURE_PIX_PAYMENTS } from '../lib/featureFlags';

export default function SubscriptionClient() {
  const {
    user,
    loading: authLoading,
    tier,
    subscriptionStatus,
    subscriptionEnd,
    cancelAtPeriodEnd,
    paymentMethod,
    subscriptionLoading,
    refreshSubscription,
  } = useAuth();
  const { t, language } = useLanguage();
  const { showSuccess, showError } = useNotification();

  const [cancelling, setCancelling] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const handleCancel = async () => {
    const confirmed = window.confirm(t('subscription.cancelConfirm'));
    if (!confirmed) return;

    setCancelling(true);
    try {
      const res = await fetch('/api/subscription/cancel', { method: 'POST' });
      if (res.ok) {
        showSuccess(t('subscription.cancelSuccess'));
        analytics.trackEvent('subscription_cancelled');
        await refreshSubscription();
      } else {
        const data = await res.json().catch(() => ({}));
        showError(data.error || 'Failed to cancel subscription');
      }
    } catch {
      showError('Failed to cancel subscription');
    } finally {
      setCancelling(false);
    }
  };

  const handleManageBilling = async () => {
    setPortalLoading(true);
    analytics.trackEvent('manage_billing_opened');
    try {
      const res = await fetch('/api/subscription/portal', { method: 'POST' });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        showError(data.error || 'Failed to open billing portal');
      }
    } catch {
      showError('Failed to open billing portal');
    } finally {
      setPortalLoading(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString(language === 'pt' ? 'pt-BR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  // Not authenticated
  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <p className="text-gray-600 mb-4">{t('dashboard.signInRequired')}</p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-6 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
            >
              {t('auth.signIn')}
            </button>
          </div>
        </main>
        <AuthModal open={showAuthModal} onClose={() => setShowAuthModal(false)} />
      </div>
    );
  }

  const isLoading = authLoading || subscriptionLoading;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-6">
          <a
            href="/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700 inline-flex items-center gap-1"
          >
            <ArrowLeft size={14} />
            {t('subscription.backToDashboard')}
          </a>
        </div>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('subscription.title')}</h1>
        <p className="text-gray-600 mb-8">{t('subscription.subtitle')}</p>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="animate-spin text-primary" size={32} />
          </div>
        ) : tier === 'pro' ? (
          <div className="space-y-6">
            {/* Plan card */}
            <div className="bg-white rounded-xl border shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <Crown className="text-amber-500" size={24} />
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Pro</h2>
                    <p className="text-sm text-gray-500">{t('subscription.currentPlan')}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                    cancelAtPeriodEnd
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {cancelAtPeriodEnd ? t('subscription.cancelled') : t('subscription.active')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">{t('subscription.status')}</span>
                  <p className="font-medium text-gray-900 capitalize">{subscriptionStatus || '—'}</p>
                </div>
                <div>
                  <span className="text-gray-500">
                    {(FEATURE_PIX_PAYMENTS && paymentMethod === 'pix') || cancelAtPeriodEnd ? t('subscription.expiresOn') : t('subscription.renewsOn')}
                  </span>
                  <p className="font-medium text-gray-900">{formatDate(subscriptionEnd)}</p>
                </div>
              </div>

              {FEATURE_PIX_PAYMENTS && paymentMethod === 'pix' && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-700">
                    {t('subscription.paidViaPix')}
                  </span>
                </div>
              )}
            </div>

            {/* Billing section — different for PIX vs Stripe */}
            {FEATURE_PIX_PAYMENTS && paymentMethod === 'pix' ? (
              <div className="bg-white rounded-xl border shadow-sm p-6">
                <p className="text-sm text-gray-600 mb-4">{t('subscription.pixNonRenewing')}</p>
                <a
                  href="/pricing"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 text-white rounded-lg font-medium hover:bg-teal-700 transition-colors"
                >
                  <Crown size={16} />
                  {t('subscription.renewPix')}
                </a>
              </div>
            ) : (
              <>
                {/* Manage billing (Stripe only) */}
                <div className="bg-white rounded-xl border shadow-sm p-6">
                  <h3 className="font-semibold text-gray-900 mb-1">{t('subscription.manageBilling')}</h3>
                  <p className="text-sm text-gray-500 mb-4">{t('subscription.manageBillingDesc')}</p>
                  <button
                    onClick={handleManageBilling}
                    disabled={portalLoading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white rounded-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-60"
                  >
                    {portalLoading ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <ExternalLink size={16} />
                    )}
                    {t('subscription.manageBilling')}
                  </button>
                </div>

                {/* Cancel (Stripe only) */}
                {!cancelAtPeriodEnd && (
                  <div className="bg-white rounded-xl border border-red-200 shadow-sm p-6">
                    <h3 className="font-semibold text-gray-900 mb-1">{t('subscription.cancelSub')}</h3>
                    <p className="text-sm text-gray-500 mb-4">{t('subscription.cancelConfirm')}</p>
                    <button
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-60"
                    >
                      {cancelling && <Loader2 className="animate-spin" size={16} />}
                      {t('subscription.cancelSub')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          /* Free tier */
          <div className="bg-white rounded-xl border shadow-sm p-8 text-center">
            <div className="mx-auto w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <FileText className="text-gray-400" size={24} />
            </div>
            <p className="text-gray-700 mb-6">{t('subscription.upgradeCta')}</p>
            <a
              href="/pricing"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg font-semibold hover:bg-primary-dark transition-colors"
            >
              <Crown size={18} />
              {t('subscription.upgradeButton')}
            </a>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-sm text-gray-400">
        © {new Date().getFullYear()} EasyResume
      </footer>
    </div>
  );
}

function Header() {
  return (
    <header className="bg-white border-b sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <div className="bg-primary text-white p-1.5 rounded">
            <FileText size={24} />
          </div>
          <h1 className="text-xl font-bold text-gray-900">EasyResume</h1>
        </a>
      </div>
    </header>
  );
}
