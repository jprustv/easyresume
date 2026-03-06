/** @jest-environment jsdom */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import LandingHero from '../../components/LandingHero';

// Mock LanguageContext — return keys as-is for predictable assertions
jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: jest.fn(),
    t: (key: string) => key,
  }),
}));

// Mock lucide-react icons to simple spans
jest.mock('lucide-react', () => new Proxy({}, {
  get: (_: unknown, name: string | symbol) => {
    const iconName = String(name);
    return (props: Record<string, unknown>) => <span data-testid={`icon-${iconName}`} {...props} />;
  },
}));

describe('LandingHero', () => {
  const defaultProps = {
    visible: true,
    onUploadClick: jest.fn(),
    onCreateClick: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders headline and subtitle when visible', () => {
    const { container } = render(<LandingHero {...defaultProps} />);
    const h1 = container.querySelector('h1');
    expect(h1).toBeTruthy();
    expect(h1!.textContent).toContain('hero.title');
    expect(screen.getByText('hero.subtitle')).toBeTruthy();
  });

  it('renders trust badges', () => {
    render(<LandingHero {...defaultProps} />);
    expect(screen.getByText('landing.trust.free')).toBeTruthy();
    expect(screen.getByText('landing.trust.aiPowered')).toBeTruthy();
    expect(screen.getByText('landing.trust.atsOptimized')).toBeTruthy();
  });

  it('renders both CTA buttons', () => {
    render(<LandingHero {...defaultProps} />);
    expect(screen.getByText('hero.createResume')).toBeTruthy();
    expect(screen.getByText('hero.uploadResume')).toBeTruthy();
  });

  it('calls onCreateClick when create CTA clicked', () => {
    render(<LandingHero {...defaultProps} />);
    fireEvent.click(screen.getByText('hero.createResume'));
    expect(defaultProps.onCreateClick).toHaveBeenCalledTimes(1);
  });

  it('calls onUploadClick when upload CTA clicked', () => {
    render(<LandingHero {...defaultProps} />);
    fireEvent.click(screen.getByText('hero.uploadResume'));
    expect(defaultProps.onUploadClick).toHaveBeenCalledTimes(1);
  });

  it('applies max-h-0 when visible is false', () => {
    const { container } = render(<LandingHero {...defaultProps} visible={false} />);
    expect(container.firstChild).toBeTruthy();
    expect((container.firstChild as HTMLElement).className).toContain('max-h-0');
  });

  it('renders resume mockup content', () => {
    render(<LandingHero {...defaultProps} />);
    expect(screen.getByText('hero.mock.about')).toBeTruthy();
    expect(screen.getByText('hero.mock.experience')).toBeTruthy();
    expect(screen.getByText('hero.mock.skills')).toBeTruthy();
  });
});
