import { TEMPLATES, getTemplate } from '../../templates';
import { renderTemplateToHtml } from '../../templates/render';
import { SAMPLE_RESUME_CONTENT } from '../../templates/sampleData';

describe('Template Registry', () => {
  it('getTemplate returns metadata for known ID', () => {
    const modern = getTemplate('modern');
    expect(modern).toBeDefined();
    expect(modern!.id).toBe('modern');
    expect(modern!.name).toBe('Modern');
    expect(modern!.tier).toBe('free');
    expect(typeof modern!.component).toBe('function');
  });

  it('getTemplate returns undefined for unknown ID', () => {
    expect(getTemplate('nonexistent')).toBeUndefined();
  });

  it('TEMPLATES array has correct length', () => {
    expect(TEMPLATES.length).toBeGreaterThanOrEqual(1);
  });

  it('renderTemplateToHtml produces HTML string for each template', () => {
    for (const t of TEMPLATES) {
      const html = renderTemplateToHtml(t.id, SAMPLE_RESUME_CONTENT);
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(0);
      // Should contain the candidate name at minimum
      expect(html).toContain(SAMPLE_RESUME_CONTENT.fullName);
    }
  });

  it('renderTemplateToHtml throws for unknown template', () => {
    expect(() =>
      renderTemplateToHtml('nonexistent', SAMPLE_RESUME_CONTENT)
    ).toThrow(/unknown template/i);
  });
});
