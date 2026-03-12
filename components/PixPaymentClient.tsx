"use client";

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { QrCode, Copy, CheckCircle, XCircle, Loader2, RefreshCw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface PixPaymentClientProps {
  chargeId: string;
}

type PixStatus = 'pending' | 'approved' | 'expired' | 'rejected';

const POLL_INTERVAL_MS = 3000;
const REDIRECT_DELAY_MS = 2000;

const PixPaymentClient: React.FC<PixPaymentClientProps> = ({ chargeId }) => {
  const { t } = useLanguage();

  const [qrCode, setQrCode] = useState<string | null>(null);
  const [pixCopyPaste, setPixCopyPaste] = useState<string | null>(null);
  const [status, setStatus] = useState<PixStatus>('pending');
  const [copied, setCopied] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [minutesLeft, setMinutesLeft] = useState<number | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load initial data from sessionStorage (set by PricingClient when creating the charge)
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(`pix_${chargeId}`);
      if (stored) {
        const data = JSON.parse(stored);
        setQrCode(data.qrCode ?? null);
        setPixCopyPaste(data.pixCopyPaste ?? null);
        setExpiresAt(data.expiresAt ?? null);
      }
    } catch {
      // ignore parse errors
    }
  }, [chargeId]);

  // Compute minutes left until expiry
  useEffect(() => {
    if (!expiresAt) return;
    const update = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      setMinutesLeft(Math.max(0, Math.ceil(diff / 60000)));
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  // Poll for payment status
  const pollStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/pix/status/${encodeURIComponent(chargeId)}`);
      if (!res.ok) return;
      const data = await res.json();
      const newStatus = data.status as PixStatus;
      setStatus(newStatus);

      if (newStatus === 'approved') {
        if (pollRef.current) clearInterval(pollRef.current);
        setTimeout(() => {
          window.location.href = '/dashboard?subscription_success=true';
        }, REDIRECT_DELAY_MS);
      } else if (newStatus === 'expired' || newStatus === 'rejected') {
        if (pollRef.current) clearInterval(pollRef.current);
      }
    } catch {
      // silent — will retry next poll
    }
  }, [chargeId]);

  useEffect(() => {
    if (status !== 'pending') return;
    pollRef.current = setInterval(pollStatus, POLL_INTERVAL_MS);
    // Also poll immediately
    pollStatus();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [status, pollStatus]);

  const handleCopy = async () => {
    if (!pixCopyPaste) return;
    try {
      await navigator.clipboard.writeText(pixCopyPaste);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  };

  const handleTryAgain = () => {
    window.location.href = '/pricing';
  };

  // --- Render ---

  if (status === 'approved') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{t('pix.paymentApproved')}</h1>
          <p className="text-gray-500">{t('pix.redirecting')}</p>
        </div>
      </div>
    );
  }

  if (status === 'expired' || status === 'rejected') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <XCircle className="mx-auto text-red-500 mb-4" size={64} />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {status === 'expired' ? t('pix.paymentExpired') : t('pix.paymentRejected')}
          </h1>
          <button
            onClick={handleTryAgain}
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-full font-semibold hover:bg-indigo-700 transition"
          >
            <RefreshCw size={18} />
            {t('pix.tryAgain')}
          </button>
        </div>
      </div>
    );
  }

  // Pending state — show QR code
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-6">{t('pix.title')}</h1>

        {/* QR Code */}
        <div className="flex justify-center mb-6">
          {qrCode ? (
            <img
              src={`data:image/png;base64,${qrCode}`}
              alt="PIX QR Code"
              className="w-64 h-64 rounded-lg border border-gray-200"
            />
          ) : (
            <div className="w-64 h-64 rounded-lg border border-gray-200 flex items-center justify-center">
              <QrCode className="text-gray-300" size={64} />
            </div>
          )}
        </div>

        <p className="text-center text-gray-600 mb-4">{t('pix.scanQrCode')}</p>

        {/* Copy-paste code */}
        {pixCopyPaste && (
          <div className="mb-6">
            <p className="text-sm text-gray-500 mb-2 text-center">{t('pix.orCopyCode')}</p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={pixCopyPaste}
                className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 font-mono truncate"
              />
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <CheckCircle size={14} />
                    {t('pix.codeCopied')}
                  </>
                ) : (
                  <>
                    <Copy size={14} />
                    {t('pix.copyCode')}
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Status indicator */}
        <div className="flex items-center justify-center gap-2 text-indigo-600 mb-3">
          <Loader2 className="animate-spin" size={18} />
          <span className="text-sm font-medium">{t('pix.waitingPayment')}</span>
        </div>

        {/* Expiry countdown */}
        {minutesLeft !== null && minutesLeft > 0 && (
          <p className="text-center text-xs text-gray-400">
            {t('pix.expiresIn')} {minutesLeft} {t('pix.minutes')}
          </p>
        )}
      </div>
    </div>
  );
};

export default PixPaymentClient;
