import { postProcessGeneratedHtml } from '../../services/geminiService';

describe('postProcessGeneratedHtml', () => {
  it('expands conditionals, for loops, and replaces placeholders and badges', async () => {
    const tpl = `
      <div>
        {% if data.showName %}<h1>{{data.name}}</h1>{% endif %}
        <ul>
          {% for cert in data.certifications %}
            <li class="cert"> <img src="[[BADGE_IMAGE_0]]"/> {{cert.title}} </li>
          {% endfor %}
        </ul>
      </div>
    `;

    const data = {
      showName: true,
      name: 'Jane Doe',
      certifications: [{ title: 'Secure Coding', badgeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS' }],
      avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS'
    } as any;

    const badgePlaceholderMap = {
      '[[BADGE_IMAGE_0]]': 'data:image/png;base64,iVBORw0KGgoAAAANS',
    };

  const ctx = { ...data, data };
  const result = await postProcessGeneratedHtml(tpl, ctx, badgePlaceholderMap, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');
  // debug logging removed

  expect(result).toContain('Jane Doe');
  expect(result).not.toContain('[[BADGE_IMAGE_0]]');
  expect(result).toContain('Secure Coding');
    expect(result).not.toMatch(/\{\%|\{\{/);
  });

  it('handles Handlebar-style if, ifEquals and each constructs', async () => {
    const tpl = `
      <div>
        {{#if data.showName}}<h1>{{data.name}}</h1>{{/if}}
        {{#ifEquals data.avatarUrl "data:image/png;base64,iVBORw0KGgoAAAANS"}}<p>Has avatar</p>{{/ifEquals}}
        <ul>
          {{#each data.certifications}}<li class="cert">{{this.title}}</li>{{/each}}
        </ul>
      </div>
    `;

    const data = {
      showName: true,
      name: 'Jane Doe',
      certifications: [{ title: 'Secure Coding', badgeUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS' }],
      avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS'
    } as any;

    const badgePlaceholderMap = {
      '[[BADGE_IMAGE_0]]': 'data:image/png;base64,iVBORw0KGgoAAAANS',
    };

    const ctx = { ...data, data };
    const result = await postProcessGeneratedHtml(tpl, ctx, badgePlaceholderMap, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');

    expect(result).toContain('Jane Doe');
    expect(result).toContain('Has avatar');
    expect(result).toContain('Secure Coding');
    expect(result).not.toMatch(/{{#|{{\//);
  });
});
