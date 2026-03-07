/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TemplateGallery from '../../components/TemplateGallery';
import { LanguageProvider } from '../../contexts/LanguageContext';

// Mock templates registry — include stub components for live preview rendering
jest.mock('../../templates', () => {
  const React = require('react');
  const Stub: React.FC<{ content: any }> = () => React.createElement('div', { 'data-testid': 'stub-template' });
  return {
    TEMPLATES: [
      { id: 'modern', name: 'Modern', description: 'Modern desc', thumbnail: '/img/modern.png', tier: 'free', component: Stub },
      { id: 'classic', name: 'Classic', description: 'Classic desc', thumbnail: '/img/classic.png', tier: 'free', component: Stub },
      { id: 'creative', name: 'Creative', description: 'Creative desc', thumbnail: '/img/creative.png', tier: 'pro', component: Stub },
      { id: 'minimal', name: 'Minimal', description: 'Minimal desc', thumbnail: '/img/minimal.png', tier: 'pro', component: Stub },
      { id: 'executive', name: 'Executive', description: 'Executive desc', thumbnail: '/img/exec.png', tier: 'pro', component: Stub },
      { id: 'professional', name: 'Professional', description: 'Professional desc', thumbnail: '/img/prof.png', tier: 'free', component: Stub },
      { id: 'elegant', name: 'Elegant', description: 'Elegant desc', thumbnail: '/img/elegant.png', tier: 'pro', component: Stub },
      { id: 'bold', name: 'Bold', description: 'Bold desc', thumbnail: '/img/bold.png', tier: 'pro', component: Stub },
    ],
    SAMPLE_RESUME_CONTENT: { fullName: 'Test User', experience: [], education: [], skills: [], certifications: [], courses: [], languages: [] },
  };
});

// Set desktop viewport for tests (carousel shows 4 at a time)
beforeAll(() => {
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
});

const renderWithProviders = (ui: React.ReactElement) =>
  render(<LanguageProvider>{ui}</LanguageProvider>);

describe('TemplateGallery', () => {
  it('renders first page of 4 template cards', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    // Default tier is 'free', so free templates show "Select X template"
    // and pro templates show "Upgrade to use X template"
    const allCardButtons = screen.getAllByLabelText(/(Select|Upgrade to use) .* template/);
    expect(allCardButtons).toHaveLength(4);
  });

  it('calls onSelectTemplate with correct ID when card clicked', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    fireEvent.click(screen.getByLabelText('Select Modern template'));
    expect(onSelect).toHaveBeenCalledWith('modern');
  });

  it('shows Pro badge only for pro-tier templates on current page', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    // First page: modern(free), classic(free), creative(pro), minimal(pro)
    const proBadges = screen.getAllByText(/^pro$/i);
    expect(proBadges).toHaveLength(2);
  });

  it('shows navigation arrows and page dots', () => {
    const onSelect = jest.fn();
    renderWithProviders(<TemplateGallery onSelectTemplate={onSelect} />);

    expect(screen.getByLabelText('Previous templates')).toBeTruthy();
    expect(screen.getByLabelText('Next templates')).toBeTruthy();
    expect(screen.getByLabelText('Page 1')).toBeTruthy();
    expect(screen.getByLabelText('Page 2')).toBeTruthy();
  });
});
