"use client";

import React from 'react';
import { Loader2, Shield, ChevronDown, ChevronUp } from 'lucide-react';
import type { AtsScoreData } from '../hooks/useResumeGeneration';
import { useLanguage } from '../contexts/LanguageContext';

interface AtsScoreBadgeProps {
  score: AtsScoreData | null;
  loading: boolean;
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
function ScoreRing({ score }: { score: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <svg width={56} height={56} className="transform -rotate-90">
      <circle cx={28} cy={28} r={radius} fill="none" strokeWidth={5} className="stroke-gray-200" />
      <circle
        cx={28} cy={28} r={radius} fill="none" strokeWidth={5}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        className={`${scoreRingColor(score)} transition-all duration-700`}
      />
    </svg>
  );
}

const AtsScoreBadge: React.FC<AtsScoreBadgeProps> = ({ score, loading }) => {
  const { t } = useLanguage();
  const [expanded, setExpanded] = React.useState(false);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        {t('ats.scoring')}
      </div>
    );
  }

  if (!score) return null;

  return (
    <div className={`border rounded-xl p-3 ${scoreBg(score.score)} transition-all`}>
      <button
        onClick={() => setExpanded(!expanded)}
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
        <div className="text-gray-400">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-200/60 space-y-3">
          {/* Suggestions */}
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

          {/* Keyword matches */}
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

          {/* Source tag */}
          <p className="text-[10px] text-gray-400">
            {score.source === 'ai' ? t('ats.poweredByAI') : t('ats.ruleBased')}
          </p>
        </div>
      )}
    </div>
  );
};

export default AtsScoreBadge;
