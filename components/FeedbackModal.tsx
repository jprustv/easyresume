"use client";

import React, { useState, useEffect } from 'react';
import { X, Star } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

type FeedbackModalProps = {
  visible: boolean;
  onClose: () => void;
  resumeId: string | null;
  userId?: string | null;
};

export default function FeedbackModal({ visible, onClose, resumeId, userId }: FeedbackModalProps) {
  const { t } = useLanguage();
  const [rating, setRating] = useState<number | null>(null);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (visible) {
      try {
        import('../lib/analytics').then((mod) => mod.default.trackEvent('review_modal_open', { resumeId }));
      } catch (e) {
        // ignore
      }
    }
  }, [visible, resumeId]);

  if (!visible) return null;

  const submit = async () => {
    if (!resumeId) return;
    if (!rating) return;
    setSubmitting(true);
    try {
      const resp = await fetch('/api/submit-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeId, userId, rating, comment }),
      });
      if (resp.ok) {
        setDone(true);
        try {
          const analytics = await import('../lib/analytics');
          analytics.default.trackEvent('review_submitted', { resumeId, rating, comment_length: comment?.length || 0 });
        } catch (e) {}
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        console.error('Review submission failed', await resp.text());
        // Simple fallback - close modal
        onClose();
      }
    } catch (err) {
      console.error('Review submission error', err);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">{t('feedback.title')}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-800 p-2 rounded-full">
            <X />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {!done ? (
            <>
              <p className="text-sm text-gray-700">{t('feedback.prompt')}</p>
              <div className="flex items-center gap-2" role="radiogroup" aria-label={t('feedback.prompt')}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const filled = hoverRating ? n <= hoverRating : n <= (rating || 0);
                  return (
                    <button
                      key={n}
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHoverRating(n)}
                      onMouseLeave={() => setHoverRating(null)}
                        aria-label={`${n} star${n > 1 ? 's' : ''}`}
                        role="radio"
                        aria-checked={rating === n}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setRating(n);
                          }
                        }}
                      className={`p-1 rounded-md focus:outline-none focus:ring-2 focus:ring-primary transition-colors`}
                    >
                      <Star size={22} fill={filled ? 'currentColor' : 'none'} className={`${filled ? 'text-amber-400' : 'text-gray-300'} transition-colors`} />
                    </button>
                  );
                })}
              </div>

              <label className="block text-xs font-semibold text-gray-500 mt-2">{t('feedback.commentLabel')}</label>
              <textarea
                className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none h-24"
                placeholder={t('feedback.commentPlaceholder')}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              <div className="flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700">{t('feedback.skip')}</button>
                <button onClick={submit} disabled={submitting || !rating} className="px-4 py-2 rounded-lg bg-primary text-white disabled:opacity-60">
                  {submitting ? t('feedback.saving') : t('feedback.submit')}
                </button>
              </div>
            </>
          ) : (
            <div className="text-center p-6">
              <div className="text-2xl">{t('feedback.thanks')}</div>
              <div className="text-sm text-gray-500 mt-2">{t('feedback.thanksSub')}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
