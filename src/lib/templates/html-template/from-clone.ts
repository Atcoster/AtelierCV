import type { CVDesignConfig, CustomHtmlTemplate } from '@/types';

const BASE_TEMPLATE_CSS = `
:root {
  color: var(--cv-text);
  font-family: var(--cv-font-body);
  font-size: var(--cv-font-size);
  line-height: 1.45;
}
.tpl-grid-2col {
  display: grid;
  grid-template-columns: 34% 66%;
  min-height: 100%;
}
.tpl-sidebar {
  background: var(--cv-primary);
  color: #ffffff;
  padding: 24px 18px;
}
.tpl-main {
  background: var(--cv-bg);
  color: var(--cv-text);
  padding: 24px 26px;
}
.tpl-single {
  background: var(--cv-bg);
  color: var(--cv-text);
  padding: 26px 32px;
}
.tpl-name {
  font-family: var(--cv-font-heading);
  font-size: 20pt;
  font-weight: 700;
  margin: 0 0 4px 0;
  line-height: 1.15;
}
.tpl-headline {
  font-size: 10pt;
  font-weight: 600;
  color: var(--cv-accent);
  margin: 0 0 10px 0;
}
.tpl-heading {
  font-family: var(--cv-font-heading);
  font-size: 10pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  border-bottom: 1.5px solid var(--cv-accent);
  padding-bottom: 3px;
  margin: 14px 0 8px 0;
}
.tpl-item { margin-bottom: 9px; }
.tpl-row { display: flex; justify-content: space-between; gap: 8px; font-weight: 700; }
.tpl-meta { font-size: 8.5pt; color: var(--cv-muted); }
.tpl-list { margin: 4px 0 0 16px; padding: 0; }
.tpl-list li { margin-bottom: 2px; }
`;

const TWO_COL_TEMPLATE_HTML = `
<div class="tpl-grid-2col">
  <aside class="tpl-sidebar">
    <header data-cv-section="personalDetails" data-cv-block="true">
      <h1 class="tpl-name">{{fullName}}</h1>
      {{#if headline}}<p class="tpl-headline">{{headline}}</p>{{/if}}
      <ul>{{#each contacts}}<li>{{.}}</li>{{/each}}</ul>
    </header>
    {{#if skills}}
    <section data-cv-section="skills" data-cv-block="true">
      <h2 class="tpl-heading">{{labels.skills}}</h2>
      <ul class="tpl-list">{{#each skills}}<li>{{name}}</li>{{/each}}</ul>
    </section>
    {{/if}}
    {{#if languages}}
    <section data-cv-section="languages" data-cv-block="true">
      <h2 class="tpl-heading">{{labels.languages}}</h2>
      <ul class="tpl-list">{{#each languages}}<li>{{name}} — {{proficiency}}</li>{{/each}}</ul>
    </section>
    {{/if}}
  </aside>
  <main class="tpl-main">
    {{#if summary}}
    <section data-cv-section="summary" data-cv-block="true">
      <h2 class="tpl-heading">{{labels.summary}}</h2>
      <p>{{summary}}</p>
    </section>
    {{/if}}
    {{#if workExperience}}
    <section data-cv-section="workExperience">
      <h2 class="tpl-heading">{{labels.workExperience}}</h2>
      {{#each workExperience}}
      <div class="tpl-item" data-cv-block="true">
        <div class="tpl-row"><span>{{role}} — {{company}}</span><span class="tpl-meta">{{dateRange}}</span></div>
        {{#if summary}}<p>{{summary}}</p>{{/if}}
        <ul class="tpl-list">{{#each highlights}}<li>{{.}}</li>{{/each}}</ul>
      </div>
      {{/each}}
    </section>
    {{/if}}
    {{#if education}}
    <section data-cv-section="education">
      <h2 class="tpl-heading">{{labels.education}}</h2>
      {{#each education}}
      <div class="tpl-item" data-cv-block="true">
        <div class="tpl-row"><span>{{degree}} — {{institution}}</span><span class="tpl-meta">{{dateRange}}</span></div>
      </div>
      {{/each}}
    </section>
    {{/if}}
  </main>
</div>
`.trim();

const SINGLE_COL_TEMPLATE_HTML = `
<div class="tpl-single">
  <header data-cv-section="personalDetails" data-cv-block="true">
    <h1 class="tpl-name">{{fullName}}</h1>
    {{#if headline}}<p class="tpl-headline">{{headline}}</p>{{/if}}
    <p class="tpl-meta">{{contactsInline}}</p>
  </header>
  {{#if summary}}
  <section data-cv-section="summary" data-cv-block="true">
    <h2 class="tpl-heading">{{labels.summary}}</h2>
    <p>{{summary}}</p>
  </section>
  {{/if}}
  {{#if workExperience}}
  <section data-cv-section="workExperience">
    <h2 class="tpl-heading">{{labels.workExperience}}</h2>
    {{#each workExperience}}
    <div class="tpl-item" data-cv-block="true">
      <div class="tpl-row"><span>{{role}} — {{company}}</span><span class="tpl-meta">{{dateRange}}</span></div>
      {{#if summary}}<p>{{summary}}</p>{{/if}}
      <ul class="tpl-list">{{#each highlights}}<li>{{.}}</li>{{/each}}</ul>
    </div>
    {{/each}}
  </section>
  {{/if}}
  {{#if education}}
  <section data-cv-section="education">
    <h2 class="tpl-heading">{{labels.education}}</h2>
    {{#each education}}
    <div class="tpl-item" data-cv-block="true">
      <div class="tpl-row"><span>{{degree}} — {{institution}}</span><span class="tpl-meta">{{dateRange}}</span></div>
    </div>
    {{/each}}
  </section>
  {{/if}}
  {{#if skills}}
  <section data-cv-section="skills" data-cv-block="true">
    <h2 class="tpl-heading">{{labels.skills}}</h2>
    <p>{{skillsInline}}</p>
  </section>
  {{/if}}
</div>
`.trim();

/** Builds a clean editable HTML+CSS template starter wired to live `--cv-*` tokens. */
export function buildCustomHtmlTemplateFromDesign(
  design: CVDesignConfig,
  sourceLabel?: string,
): CustomHtmlTemplate {
  const twoCol =
    design.layout.columns === 2 && design.layout.sidebarPosition !== 'none';
  return {
    version: 1,
    html: twoCol ? TWO_COL_TEMPLATE_HTML : SINGLE_COL_TEMPLATE_HTML,
    css: BASE_TEMPLATE_CSS.trim(),
    sourceLabel: sourceLabel?.trim().slice(0, 120) || design.templateId,
    createdAt: new Date().toISOString(),
  };
}
