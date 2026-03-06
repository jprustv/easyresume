/** @jest-environment jsdom */

import React from 'react';
import { render, screen } from '@testing-library/react';
import BeforeAfter from '../../components/BeforeAfter';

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

describe('BeforeAfter', () => {
  it('renders section title and subtitle', () => {
    render(<BeforeAfter visible={true} />);
    expect(screen.getByText('landing.beforeAfter.title')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.subtitle')).toBeTruthy();
  });

  it('renders before and after labels', () => {
    render(<BeforeAfter visible={true} />);
    expect(screen.getByText('landing.beforeAfter.beforeLabel')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.afterLabel')).toBeTruthy();
  });

  it('renders before resume content', () => {
    render(<BeforeAfter visible={true} />);
    expect(screen.getByText('landing.beforeAfter.beforeName')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.beforeRole')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.beforeAbout')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.beforeBullet1')).toBeTruthy();
  });

  it('renders after resume content', () => {
    render(<BeforeAfter visible={true} />);
    expect(screen.getByText('landing.beforeAfter.afterName')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.afterRole')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.afterAbout')).toBeTruthy();
    expect(screen.getByText('landing.beforeAfter.afterBullet1')).toBeTruthy();
  });

  it('is hidden when visible=false', () => {
    const { container } = render(<BeforeAfter visible={false} />);
    expect((container.firstChild as HTMLElement).className).toContain('max-h-0');
  });
});
