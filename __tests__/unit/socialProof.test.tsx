/** @jest-environment jsdom */

import React from 'react';
import { render, screen } from '@testing-library/react';
import SocialProof from '../../components/SocialProof';

jest.mock('@/contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: jest.fn(),
    t: (key: string) => key,
  }),
}));

jest.mock('lucide-react', () => new Proxy({}, {
  get: (_: unknown, name: string | symbol) => {
    const iconName = String(name);
    return (props: Record<string, unknown>) => <span data-testid={`icon-${iconName}`} {...props} />;
  },
}));

describe('SocialProof', () => {
  it('renders stat and 3 testimonials when visible', () => {
    render(<SocialProof visible={true} />);
    expect(screen.getByText('landing.socialProof.stat')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial1.quote')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial2.quote')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial3.quote')).toBeTruthy();
  });

  it('renders testimonial names and roles', () => {
    render(<SocialProof visible={true} />);
    expect(screen.getByText('landing.socialProof.testimonial1.name')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial1.role')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial2.name')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial2.role')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial3.name')).toBeTruthy();
    expect(screen.getByText('landing.socialProof.testimonial3.role')).toBeTruthy();
  });

  it('renders stat subtitle', () => {
    render(<SocialProof visible={true} />);
    expect(screen.getByText('landing.socialProof.statSub')).toBeTruthy();
  });

  it('is hidden when visible=false', () => {
    const { container } = render(<SocialProof visible={false} />);
    expect((container.firstChild as HTMLElement).className).toContain('max-h-0');
  });
});
