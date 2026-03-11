"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { X, Link2, Copy, Check, XCircle, Loader2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  resumeId: string;
  resumeName: string;
  initialShareToken?: string | null;
  initialShareEnabled?: boolean | null;
  onShareDisabled?: () => void;
}

export default function ShareModal({
  open,
  onClose,
  resumeId,
  resumeName,
  initialShareToken,
  initialShareEnabled,
  onShareDisabled,
}: ShareModalProps) {
  const { t } = useLanguage();
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buildUrl = useCallback((token: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/r/${token}`;
  }, []);

  // When modal opens, either show existing URL or generate one
  useEffect(() => {
    if (!open) {
      // Reset state on close
      setCopied(false);
      setDisabled(false);
      setError(null);
      return;
    }

    if (initialShareToken && initialShareEnabled) {
      setShareUrl(buildUrl(initialShareToken));
      return;
    }

    // Generate a new share link
    setLoading(true);
    setError(null);
    fetch(`/api/resumes/${resumeId}/share`, { method: 'POST' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to generate share link');
        const data = await res.json();
        setShareUrl(buildUrl(data.shareToken));
      })
      .catch(() => setError('Failed to generate share link'))
      .finally(() => setLoading(false));
  }, [open, resumeId, initialShareToken, initialShareEnabled, buildUrl]);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select the text in the input
    }
  };

  const handleStopSharing = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/resumes/${resumeId}/share`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to disable sharing');
      setDisabled(true);
      setShareUrl(null);
      onShareDisabled?.();
    } catch {
      setError('Failed to disable sharing');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Link2 size={20} className="text-primary" />
            {t('share.modalTitle')}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Resume name context */}
          <p className="text-sm text-gray-500 truncate">{resumeName}</p>

          {/* Loading state */}
          {loading && !shareUrl && !disabled && (
            <div className="flex items-center justify-center py-6">
              <Loader2 size={24} className="animate-spin text-primary" />
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
              {error}
            </div>
          )}

          {/* Disabled confirmation */}
          {disabled && (
            <div className="p-4 bg-gray-50 rounded-lg text-center space-y-2">
              <XCircle size={24} className="mx-auto text-gray-400" />
              <p className="text-sm font-medium text-gray-700">{t('share.stopConfirm')}</p>
            </div>
          )}

          {/* Share URL */}
          {shareUrl && !disabled && (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  className="flex-1 bg-gray-50 border rounded-lg px-3 py-2.5 text-sm text-gray-700 select-all outline-none"
                />
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check size={14} />
                      {t('share.copied')}
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      {t('share.copyLink')}
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-gray-400">{t('share.expiry')}</p>

              <button
                onClick={handleStopSharing}
                disabled={loading}
                className="w-full text-center text-sm text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg py-2 transition-colors disabled:opacity-50"
              >
                {t('share.stopSharing')}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
