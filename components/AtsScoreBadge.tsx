"use client";

import React from 'react';
import { Loader2, Shield } from 'lucide-react';
import type { AtsScoreData } from '../hooks/useResumeGeneration';
import { useLanguage } from '../contexts/LanguageContext';

interface AtsScoreBadgeProps {
  score: AtsScoreData | null;
  loading: boolean;
  /** Show compact inline version (for accordion header) */
  inline?: boolean;
  /** Show full expanded content (no toggle, just the details) */
  expanded?: boolean;
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-amber-600';
  return 'text-red-500';
}

function scoreBg(score: number): string {
  if (score >= 80) return 'bg-green-50 border-green-200';
  if (score >= 60) return 'bg-amber-50 border-amber-200';
  return 'bg-red-50 border-red-200';
}

function scoreRingColor(score: number): string {
  if (score >= 80) return 'stroke-green-500';
  if (score >= 60) return 'stroke-amber-500';
  return 'stroke-red-400';
}

/**
 * Circular progress ring + score for the ATS badge.
 */
function ScoreRing({ score, size = 56 }: { score: number; size?: number }) {
  const radius = size * 0.39;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const half = size / 2;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={half} cy={half} r={radius} fill="none" strokeWidth={size > 40 ? 5 : 3} className="stroke-gray-200" />
      <circle
        cx={half} cy={half} r={radius} fill="none" strokeWidth={size > 40 ? 5 : 3}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        className={`${scoreRingColor(score)} transition-all duration-700`}
      />
    </svg>
  );
}

/**
 * ATS Score badge component with three display modes:
 * - `inline` — compact row: ring + title + summary (for accordion headers)
 * - `expanded` — full detail view: suggestions, keywords (no wrapper chrome)
 * - default (neither) — standalone self-contained card with toggle
 */
const AtsScoreBadge: React.FC<AtsScoreBadgeProps> = ({ score, loading, inline, expanded }) => {
  const { t } = useLanguage();
  const [selfExpanded, setSelfExpanded] = React.useState(false);

  // ── Loading without any existing score ───────────────────────
  if (loading && !score) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        {t('ats.scoring')}
      </div>
    );
  }

  if (!score) {
    // Fallback when score not yet available
    if (inline) {
      return (
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-gray-400" />
          <span className="text-sm font-semibold text-gray-500">{t('ats.title')}</span>
        </div>
      );
    }
    return null;
  }

  // When loading === true AND score exists → AI is refining, show existing score with indicator
  const refining = loading && !!score;

  // ── Inline / Header mode ─────────────────────────────────────
  if (inline) {
    return (
      <div className="flex items-center gap-3">
        <div className="relative flex-shrink-0">
          <ScoreRing score={score.score} size={40} />
          <span className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${scoreColor(score.score)}`}>
            {score.score}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <Shield size={14} className={scoreColor(score.score)} />
            <span className={`text-sm font-semibold ${scoreColor(score.score)}`}>
              {t('ats.title')}
            </span>
            {refining && <Loader2 size={12} className="animate-spin text-gray-400 ml-1" />}
          </div>
          {score.summary && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-1 truncate">{score.summary}</p>
          )}
        </div>
      </div>
    );
  }

  // ── Expanded / Detail mode (used inside accordion body) ──────
  if (expanded) {
    return (
      <div className="space-y-4">
        {/* Score ring + summary */}
        <div className={`border rounded-xl p-4 ${scoreBg(score.score)}`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="relative flex-shrink-0">
              <ScoreRing score={score.score} />
              <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${scoreColor(score.score)}`}>
                {score.score}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Shield size={14} className={scoreColor(score.score)} />
                <span className={`text-sm font-semibold ${scoreColor(score.score)}`}>{t('ats.title')}</span>
              </div>
              {score.summary && (
                <p className="text-xs text-gray-600 mt-0.5">{score.summary}</p>
              )}
            </div>
          </div>
        </div>

        {/* Suggestions */}
        {score.suggestions && score.suggestions.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-gray-700 mb-1.5">{t('ats.suggestions')}</h4>
            <ul className="space-y-1.5">
              {score.suggestions.map((s, i) => (
                <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                  <span className="text-amber-500 mt-0.5 flex-shrink-0">•</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Keyword matches */}
        {score.keywordMatches && score.keywordMatches.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-gray-700 mb-1.5">{t('ats.keywords')}</h4>
            <div className="flex flex-wrap gap-1.5">
              {score.keywordMatches.map((kw, i) => (
                <span key={i} className="bg-white/80 text-xs px-2 py-0.5 rounded-full border text-gray-600">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Source tag */}
        <p className="text-[10px] text-gray-400 flex items-center gap-1">
          {refining ? (
            <><Loader2 size={10} className="animate-spin" /> {t('ats.refiningWithAI')}</>
          ) : (
            score.source === 'ai' ? t('ats.poweredByAI') : t('ats.ruleBased')
          )}
        </p>
      </div>
    );
  }

  // ── Default standalone mode (self-contained with own toggle) ─
  return (
    <div className={`border rounded-xl p-3 ${scoreBg(score.score)} transition-all`}>
      <button
        onClick={() => setSelfExpanded(!selfExpanded)}
        className="flex items-center gap-3 w-full"
      >
        <div className="relative flex-shrink-0">
          <ScoreRing score={score.score} />
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${scoreColor(score.score)}`}>
            {score.score}
          </span>
        </div>
        <div className="flex-1 text-left">
          <div className="flex items-center gap-1.5">
            <Shield size={14} className={scoreColor(score.score)} />
            <span className={`text-sm font-semibold ${scoreColor(score.score)}`}>
              {t('ats.title')}
            </span>
          </div>
          {score.summary && (
            <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{score.summary}</p>
          )}
        </div>
      </button>

      {selfExpanded && (
        <div className="mt-3 pt-3 border-t border-gray-200/60 space-y-3">
          {score.suggestions && score.suggestions.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-700 mb-1.5">{t('ats.suggestions')}</h4>
              <ul className="space-y-1">
                {score.suggestions.map((s, i) => (
                  <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                    <span className="text-amber-500 mt-0.5">•</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {score.keywordMatches && score.keywordMatches.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-700 mb-1.5">{t('ats.keywords')}</h4>
              <div className="flex flex-wrap gap-1">
                {score.keywordMatches.map((kw, i) => (
                  <span key={i} className="bg-white/80 text-xs px-2 py-0.5 rounded-full border text-gray-600">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-[10px] text-gray-400">
            {score.source === 'ai' ? t('ats.poweredByAI') : t('ats.ruleBased')}
          </p>
        </div>
      )}
    </div>
  );
};

export default AtsScoreBadge;
