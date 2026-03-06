/** @jest-environment jsdom */

import React from 'react';
import { render, screen } from '@testing-library/react';
import ProcessSteps from '../../components/ProcessSteps';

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

describe('ProcessSteps', () => {
  it('renders section title and 3 step titles', () => {
    render(<ProcessSteps visible={true} />);
    expect(screen.getByText('landing.process.title')).toBeTruthy();
    expect(screen.getByText('landing.process.step1Title')).toBeTruthy();
    expect(screen.getByText('landing.process.step2Title')).toBeTruthy();
    expect(screen.getByText('landing.process.step3Title')).toBeTruthy();
  });

  it('renders step descriptions', () => {
    render(<ProcessSteps visible={true} />);
    expect(screen.getByText('landing.process.step1Desc')).toBeTruthy();
    expect(screen.getByText('landing.process.step2Desc')).toBeTruthy();
    expect(screen.getByText('landing.process.step3Desc')).toBeTruthy();
  });

  it('renders numbered circles', () => {
    render(<ProcessSteps visible={true} />);
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('is hidden when visible=false', () => {
    const { container } = render(<ProcessSteps visible={false} />);
    expect((container.firstChild as HTMLElement).className).toContain('max-h-0');
  });
});
