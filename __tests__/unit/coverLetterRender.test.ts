import React from 'react';
import type { CoverLetterContent } from '../../types';

// Must mock before importing the module under test
const mockGetTemplate = jest.fn();
jest.mock('../../templates/index', () => ({
  getTemplate: (...args: unknown[]) => mockGetTemplate(...args),
  TEMPLATES: [{ id: 'modern' }, { id: 'classic' }],
}));

import { renderCoverLetterToHtml } from '../../templates/coverLetterRender';

const mockContent: CoverLetterContent = {
  greeting: 'Dear Hiring Manager,',
  opening: 'I am writing to express my interest.',
  bodyParagraphs: ['Paragraph 1', 'Paragraph 2'],
  closing: 'Thank you for your consideration.',
  signOff: 'Sincerely,',
  fullName: 'Test User',
  email: 'test@example.com',
  phone: '+1234567890',
  templateId: 'modern',
};

const MockCoverLetterComponent: React.FC<{ content: CoverLetterContent }> = ({ content }) =>
  React.createElement('div', { className: 'cover-letter' }, content.greeting);

describe('renderCoverLetterToHtml', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders cover letter to static HTML using template component', () => {
    mockGetTemplate.mockReturnValue({ coverLetterComponent: MockCoverLetterComponent });

    const html = renderCoverLetterToHtml('modern', mockContent);
    expect(html).toContain('Dear Hiring Manager,');
    expect(html).toContain('cover-letter');
  });

  it('falls back to modern when template has no cover letter component', () => {
    mockGetTemplate
      .mockReturnValueOnce({ coverLetterComponent: undefined }) // requested template
      .mockReturnValueOnce({ coverLetterComponent: MockCoverLetterComponent }); // modern fallback

    const html = renderCoverLetterToHtml('classic', mockContent);
    expect(html).toContain('Dear Hiring Manager,');
    expect(mockGetTemplate).toHaveBeenCalledWith('classic');
    expect(mockGetTemplate).toHaveBeenCalledWith('modern');
  });

  it('throws when template ID is unknown', () => {
    mockGetTemplate.mockReturnValue(undefined);
    expect(() => renderCoverLetterToHtml('nonexistent', mockContent)).toThrow('Unknown template');
  });

  it('throws when no cover letter component and modern fallback also missing', () => {
    mockGetTemplate
      .mockReturnValueOnce({ coverLetterComponent: undefined }) // requested
      .mockReturnValueOnce({ coverLetterComponent: undefined }); // modern fallback

    expect(() => renderCoverLetterToHtml('classic', mockContent)).toThrow('fallback is also missing');
  });
});
