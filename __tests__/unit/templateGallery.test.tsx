/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TemplateGallery from '../../components/TemplateGallery';
import { LanguageProvider } from '../../contexts/LanguageContext';

// Mock templates registry
jest.mock('../../templates', () => ({
  TEMPLATES: [
    { id: 'modern', name: 'Modern', description: 'Modern desc', thumbnail: '/img/modern.png', tier: 'free' },
    { id: 'classic', name: 'Classic', description: 'Classic desc', thumbnail: '/img/classic.png', tier: 'free' },
    { id: 'creative', name: 'Creative', description: 'Creative desc', thumbnail: '/img/creative.png', tier: 'pro' },
    { id: 'minimal', name: 'Minimal', description: 'Minimal desc', thumbnail: '/img/minimal.png', tier: 'pro' },
  ],
}));

const renderWithProviders = (ui: React.ReactElement) =>
  render(<LanguageProvider>{ui}</LanguageProvider>);

describe('TemplateGallery', () => {
  it('renders all 4 template cards', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('calls onSelectTemplate with correct ID when card clicked', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    fireEvent.click(screen.getAllByRole('button')[0]);
    expect(onSelect).toHaveBeenCalledWith('modern');
  });

  it('shows Pro badge only for pro-tier templates', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    const proBadges = screen.getAllByText(/pro/i);
    expect(proBadges).toHaveLength(2); // creative + minimal
  });
});
