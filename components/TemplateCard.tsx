import React from 'react';
import type { TemplateMetadata } from '../types';
import { SAMPLE_RESUME_CONTENT } from '../templates';

interface TemplateCardProps {
  template: TemplateMetadata;
  onSelect: (id: string) => void;
  onZoom?: (id: string) => void;
  onUpgrade?: () => void;
  selected?: boolean;
  locked?: boolean;
}

/**
 * A single template preview card with a live mini-preview of the actual
 * template rendered with sample data, name, tier badge, zoom icon, and hover CTA.
 *
 * When `locked` is true (pro template + free user), clicking shows an upgrade
 * prompt and the preview is dimmed with a lock overlay.
 *
 * The template is rendered at 850px width (matching the Lambda PDF pipeline)
 * and CSS-scaled down to fit the card thumbnail area.
 */
const TemplateCard: React.FC<TemplateCardProps> = ({ template, onSelect, onZoom, onUpgrade, selected, locked }) => {
  const Component = template.component;

  const handleClick = () => {
    if (locked && onUpgrade) {
      onUpgrade();
    } else {
      onSelect(template.id);
    }
  };

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={handleClick}
        aria-label={locked ? `Upgrade to use ${template.name} template` : `Select ${template.name} template`}
        className={`relative flex flex-col rounded-xl overflow-hidden border-2 transition-all duration-200 cursor-pointer text-left w-full
          ${selected
            ? 'border-blue-500 ring-2 ring-blue-200 shadow-lg'
            : locked
              ? 'border-slate-200 hover:border-amber-300 hover:shadow-md'
              : 'border-slate-200 hover:border-blue-300 hover:shadow-md'
          }`}
      >
        {/* Live template preview (scaled down) */}
        <div className="aspect-[3/4] bg-white relative overflow-hidden">
          <div
            className={`absolute top-0 left-0 origin-top-left pointer-events-none select-none ${locked ? 'opacity-60' : ''}`}
            style={{ width: '850px', transform: 'scale(0.28)' }}
          >
            <Component content={SAMPLE_RESUME_CONTENT} />
          </div>

          {/* Pro badge */}
          {template.tier === 'pro' && (
            <span className="absolute top-2 right-2 px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-400 text-amber-900 rounded-full shadow-sm z-10">
              Pro
            </span>
          )}

          {/* Lock overlay for free users on pro templates */}
          {locked && (
            <div className="absolute inset-0 bg-slate-900/30 flex items-center justify-center z-10">
              <div className="bg-white/90 rounded-full p-3 shadow-lg">
                <svg className="w-6 h-6 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
            </div>
          )}

          {/* Hover overlay — only for unlocked or zoom */}
          {!locked && (
            <div className="absolute inset-0 bg-blue-600/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
              <span className="text-white text-sm font-semibold px-4 py-2 rounded-lg bg-blue-700">
                Use this template
              </span>
            </div>
          )}

          {/* Upgrade hover overlay for locked templates */}
          {locked && (
            <div className="absolute inset-0 bg-amber-500/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
              <span className="text-white text-sm font-semibold px-4 py-2 rounded-lg bg-amber-600">
                Upgrade to Pro
              </span>
            </div>
          )}
        </div>

        {/* Name */}
        <div className="px-3 py-2.5 bg-white">
          <p className="text-sm font-medium text-slate-800">{template.name}</p>
          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{template.description}</p>
        </div>
      </button>

      {/* Zoom button (top-left corner, visible on hover) */}
      {onZoom && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onZoom(template.id);
          }}
          aria-label={`Preview ${template.name} template`}
          className="absolute top-2 left-2 z-20 w-8 h-8 rounded-full bg-white/90 shadow-md border border-slate-200 flex items-center justify-center
            opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-white cursor-pointer"
        >
          <svg className="w-4 h-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
          </svg>
        </button>
      )}
    </div>
  );
};

export default TemplateCard;
