import { renderTemplateToHtml } from '../../templates/render';
import { SAMPLE_RESUME_CONTENT } from '../../templates/sampleData';
import type { ResumeContent } from '../../types';

describe('ModernTemplate rendering', () => {
  it('renders full name and headline', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.fullName);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.headline);
  });

  it('renders experience entries with bullets', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    for (const exp of SAMPLE_RESUME_CONTENT.experience) {
      expect(html).toContain(exp.title);
      expect(html).toContain(exp.company);
      for (const bullet of exp.bullets) {
        expect(html).toContain(bullet);
      }
    }
  });

  it('renders education section', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    for (const edu of SAMPLE_RESUME_CONTENT.education) {
      expect(html).toContain(edu.school);
      expect(html).toContain(edu.degree);
    }
  });

  it('renders skills', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    for (const skill of SAMPLE_RESUME_CONTENT.skills) {
      expect(html).toContain(skill);
    }
  });

  it('renders contact info', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.email);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.phone);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.location);
  });

  it('renders professional summary', () => {
    const html = renderTemplateToHtml('modern', SAMPLE_RESUME_CONTENT);
    expect(html).toContain(SAMPLE_RESUME_CONTENT.professionalSummary);
  });

  it('handles missing avatar gracefully', () => {
    const noAvatar: ResumeContent = { ...SAMPLE_RESUME_CONTENT, avatarUrl: undefined };
    const html = renderTemplateToHtml('modern', noAvatar);
    expect(html).toContain(noAvatar.fullName);
    expect(html).not.toContain('<img');
  });

  it('omits certifications section when empty', () => {
    const noCerts: ResumeContent = { ...SAMPLE_RESUME_CONTENT, certifications: [] };
    const html = renderTemplateToHtml('modern', noCerts);
    expect(html).not.toMatch(/certification/i);
  });
});
