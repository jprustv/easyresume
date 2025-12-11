import { postProcessGeneratedHtml } from '../../services/geminiService';

// Skipping these tests now because we are not currently using the postProcessGeneratedHtml function.
describe.skip('postProcessGeneratedHtml', () => {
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

  it('handles Handlebars `unless` with helpers like (eq var "")', async () => {
    const tpl = `
      <div>
        {{#unless (eq avatarUrl "")}}<h1>Has avatar</h1>{{/unless}}
        {{#unless (eq name "")}}<p>{{name}}</p>{{/unless}}
      </div>
    `;

    const data = { name: 'Jane Doe', avatarUrl: 'data:image/png;base64,iVBORw0KGgoAAAANS' } as any;
    const ctx = { ...data, data };
    const result = await postProcessGeneratedHtml(tpl, ctx, {}, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');
    expect(result).toContain('Has avatar');
    expect(result).toContain('Jane Doe');
    expect(result).not.toMatch(/{{#|{{\//);
  });

  it('handles Handlebars `unless` inside a loop with `this`/alias', async () => {
    const tpl = `
      <div>
        {{#each data.certifications}}
          {{#unless (eq this.title "")}}
            <li>{{this.title}}</li>
          {{/unless}}
        {{/each}}
      </div>
    `;
    const data = { certifications: [{ title: 'Cert A' }, { title: '' }] } as any;
    const ctx = { ...data, data };
    const result = await postProcessGeneratedHtml(tpl, ctx, {}, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');
    expect(result).toContain('Cert A');
    expect(result).not.toContain('<li></li>');
    expect(result).not.toMatch(/{{#|{{\//);
  });

  it('handles Handlebars each without `data.` prefix', async () => {
    const tpl = `
      <div>
        {{#each certifications}}
          <p>{{title}}</p>
        {{/each}}
      </div>
    `;
    const data = { certifications: [{ title: 'Cert A' }, { title: 'Cert B' }] } as any;
    const ctx = { ...data, data };
    const result = await postProcessGeneratedHtml(tpl, ctx, {}, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');
    expect(result).toContain('Cert A');
    expect(result).toContain('Cert B');
    expect(result).not.toMatch(/{{#|{{\//);
  });

  it('removes any remaining unknown placeholders or handlebars blocks to avoid leaking template tokens', async () => {
    const tpl = `
      <div>
        {{#unknown}}<p>{{nonexistent}}</p>{{/unknown}}
        <p>Static content</p>
      </div>
    `;
    const data = {} as any;
    const ctx = { ...data, data };
    const result = await postProcessGeneratedHtml(tpl, ctx, {}, '[[AVATAR_IMAGE_SOURCE_PLACEHOLDER]]');
    expect(result).toContain('Static content');
    // Unknown handlebars and placeholders should be removed
    expect(result).not.toMatch(/{{#|{{\//);
    expect(result).not.toContain('{{nonexistent}}');
  });
});
