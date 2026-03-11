/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// Mutable flag mock — lets us toggle per-test
const featureFlagsMock = { FEATURE_QUICK_ACTIONS: true };
jest.mock('../../lib/featureFlags', () => featureFlagsMock);

import PreviewModal from '../../components/PreviewModal';
import type { AtsScoreData } from '../../hooks/useResumeGeneration';

// Mock dependencies
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
  }),
}));

jest.mock('../../components/ResumePreview', () => {
  return function MockResumePreview() {
    return <div data-testid="resume-preview" />;
  };
});

jest.mock('../../components/AtsScoreBadge', () => {
  return function MockAtsScoreBadge() {
    return <div data-testid="ats-badge" />;
  };
});

const mockAtsScoreWithChips: AtsScoreData = {
  score: 72,
  source: 'ai',
  suggestions: ['Add metrics'],
  quickActions: [
    'Add quantifiable metrics',
    'Use stronger action verbs',
    'Expand skills section',
  ],
};

const mockAtsScoreEmpty: AtsScoreData = {
  score: 98,
  source: 'ai',
  suggestions: [],
  quickActions: [],
};

const baseProps = {
  open: true,
  onClose: jest.fn(),
  generatedHtml: '<p>Resume</p>',
  isFetchingPreview: false,
  isGenerating: false,
  onRefine: jest.fn(),
  seed: 42,
  isMobile: false,
  activeMobileTab: 'preview' as const,
  onMobileTabChange: jest.fn(),
  atsScoreLoading: false,
};

describe('PreviewModal — Quick Action Chips', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    featureFlagsMock.FEATURE_QUICK_ACTIONS = true;
  });

  it('renders quick action chips from atsScore', () => {
    render(<PreviewModal {...baseProps} atsScore={mockAtsScoreWithChips} />);
    // Expand the refine section (default is now 'ats')
    fireEvent.click(screen.getByText('preview.aiRefinement'));
    expect(screen.getByText('Add quantifiable metrics')).toBeInTheDocument();
    expect(screen.getByText('Use stronger action verbs')).toBeInTheDocument();
    expect(screen.getByText('Expand skills section')).toBeInTheDocument();
  });

  it('calls onRefine with chip text on click', () => {
    const onRefine = jest.fn();
    render(<PreviewModal {...baseProps} atsScore={mockAtsScoreWithChips} onRefine={onRefine} />);
    fireEvent.click(screen.getByText('preview.aiRefinement'));
    fireEvent.click(screen.getByText('Add quantifiable metrics'));
    expect(onRefine).toHaveBeenCalledWith('Add quantifiable metrics');
  });

  it('shows empty state when no quickActions', () => {
    render(<PreviewModal {...baseProps} atsScore={mockAtsScoreEmpty} />);
    fireEvent.click(screen.getByText('preview.aiRefinement'));
    expect(screen.getByText('preview.noSuggestions')).toBeInTheDocument();
  });

  it('disables chips while generating', () => {
    render(<PreviewModal {...baseProps} atsScore={mockAtsScoreWithChips} isGenerating={true} />);
    fireEvent.click(screen.getByText('preview.aiRefinement'));
    const chip = screen.getByText('Add quantifiable metrics');
    expect(chip.closest('button')).toBeDisabled();
  });

  it('returns null when open is false', () => {
    const { container } = render(<PreviewModal {...baseProps} open={false} atsScore={mockAtsScoreWithChips} />);
    expect(container.innerHTML).toBe('');
  });

  it('hides Improve tab on mobile when flag is off', () => {
    featureFlagsMock.FEATURE_QUICK_ACTIONS = false;
    render(
      <PreviewModal {...baseProps} isMobile={true} activeMobileTab="preview" atsScore={mockAtsScoreWithChips} />
    );
    // "Improve" tab text should not appear
    expect(screen.queryByText('preview.mobileTabRefine')).not.toBeInTheDocument();
    // But ATS tab should still exist
    expect(screen.getByText('preview.mobileTabAts')).toBeInTheDocument();
  });
});
