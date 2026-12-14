import { describe, expect, it } from 'vite-plus/test';
import { analyzeProfileCoachItems } from '@/components/profile/smart-coach-utils';
import { extractWorkMode, parseLinkedInText, reconstructProfileFromText } from '@/lib/parsers';

const LINKEDIN_4PAGE_PDF_TEXT = `
Contact
jordan.vance@example.com
www.linkedin.com/in/jordanvance
(LinkedIn)
Top Skills
Kubernetes
GraphQL
React
Languages
English (Native or Bilingual)
German (Professional Working)
Italian
Jordan Vance
Staff Frontend Engineer | Web Platform Architecture | React,
TypeScript & Node.js | Design Systems
Zurich, Switzerland
Summary
I am a Staff Frontend Engineer with 10+ years of experience designing
and shipping accessible web platforms focused on performance, reliability,
and clean product engineering.
Experience
Helvetia Cloud
Staff Frontend Engineer
March 2021\u00a0-\u00a0October 2024\u00a0(3 years 8 months)
Zurich Area, Switzerland
Built and scaled internal studio web apps from the ground up with strong
attention to accessibility, modular state, and predictable rendering.

Designed responsive interfaces using React, TypeScript, JavaScript (ES6+),
HTML5, and CSS3 alongside Vite, Tailwind CSS, and Material UI (MUI).

Implemented client data layers with Redux Toolkit, Zustand, TanStack Query,
TanStack Router, and TanStack Table for complex enterprise workflows.

Partnered with backend engineers working with Kotlin, Ktor, and PostgreSQL.
Page 1 of 4
Alpine Grid AG
2 years 10 months
Senior TypeScript Developer
February 2019\u00a0-\u00a0February 2021\u00a0(2 years 1 month)
Basel, Switzerland
Shipped modular web applications across multiple customer portals with React,
Vue, Angular, TypeScript, HTML5, CSS3, SCSS, SASS and MUI.

Built real-time collaborative views using Redux, WebSockets/Socket.io, GraphQL, Axios, Node.js & ExpressJS.
Frontend Developer
Page 2 of 4
September 2018\u00a0-\u00a0January 2019\u00a0(5 months)
Basel, Basel-Stadt, Switzerland
Leman Digital
Software Consultant (Via Alpine Grid)
November 2019\u00a0-\u00a0April 2020\u00a0(6 months)
Switzerland
Rhone Interactive
Mobile & Web Developer (Web/Hybrid Apps)
April 2016\u00a0-\u00a0August 2018\u00a0(2 years 5 months)
Geneva Area, Switzerland
Developed and maintained cross-platform client mobile apps using Ionic Framework for iOS and Android.

Maintained marketing and documentation portals built with WordPress, JavaScript, jQuery, CSS, and PHP.
Bern Labs
Web / Hybrid App Developer
October 2017\u00a0-\u00a0March 2018\u00a0(6 months)
Bern Area, Switzerland
At Bern Labs I built an internal field-service app using Ionic, Angular, TypeScript, Firebase, HTML5 and CSS3.
Nova Forge
UI & Web Developer
May 2015\u00a0-\u00a0November 2015\u00a0(7 months)
Zurich Area, Switzerland
At Nova Forge I implemented responsive marketing templates using HTML (5), CSS (3), Vanilla JavaScript, jQuery, Bootstrap, PHP, Photoshop, Illustrator and InDesign.
Kanton Tech
Junior Web Engineer
March 2014\u00a0-\u00a0August 2014\u00a0(6 months)
Zurich Area, Switzerland
Built interactive courseware components and admin tooling with HTML (5), CSS (3), JavaScript, XML, PHP and MySQL.
Education
Zurich Technical Institute
Bachelor of Science - BSc, Computer Science · (2013 - 2017)
Basel Technical College
Diploma in Software Design · (2010 - 2013)
Aargau Commercial School
Certificate in Applied Computing · (2006 - 2010)
Page 4 of 4
`;

describe('Real-World Multi-Page LinkedIn PDF Deterministic Intelligence', () => {
  it('prevents Hybrid Apps / Hybrid Cloud false positives while detecting real hybrid work modes', () => {
    expect(extractWorkMode('Mobile & Web Developer (Web/Hybrid Apps)').workMode).toBe('');
    expect(extractWorkMode('Web / Hybrid App Developer').workMode).toBe('');
    expect(extractWorkMode('Zurich · Hybrid')).toEqual({
      workMode: 'hybrid',
      cleaned: 'Zurich',
    });
    expect(extractWorkMode('Madrid (Híbrido)')).toEqual({
      workMode: 'hybrid',
      cleaned: 'Madrid',
    });
  });

  it('extracts 4-page LinkedIn PDF cleanly without crossing companies, losing highlights, or splitting education', () => {
    for (const runResult of [
      reconstructProfileFromText(LINKEDIN_4PAGE_PDF_TEXT, { sourceType: 'pdf' }),
      parseLinkedInText(LINKEDIN_4PAGE_PDF_TEXT),
    ]) {
      const profile = runResult.profile!;
      expect(profile).toBeTruthy();

      expect(profile.personalDetails.fullName).toBe('Jordan Vance');
      expect(profile.headline).toContain('TypeScript & Node.js');
      expect(profile.headline).toContain('Design Systems');
      expect(profile.personalDetails.location).toBe('Zurich, Switzerland');
      expect(profile.personalDetails.email).toBe('jordan.vance@example.com');
      expect(profile.languages).toHaveLength(3);

      expect(profile.workExperience).toHaveLength(8);

      const helvetia = profile.workExperience[0]!;
      expect(helvetia.company).toBe('Helvetia Cloud');
      expect(helvetia.startDate).toBe('Mar 2021');
      expect(helvetia.endDate).toBe('Oct 2024');
      expect(helvetia.location).toBe('Zurich Area, Switzerland');
      expect(helvetia.highlights.length).toBeGreaterThanOrEqual(4);
      expect(helvetia.technologies).toEqual(
        expect.arrayContaining(['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Redux Toolkit', 'Zustand', 'TanStack Query', 'Kotlin', 'PostgreSQL']),
      );

      const alpine2 = profile.workExperience[2]!;
      expect(alpine2.company).toBe('Alpine Grid AG');
      expect(alpine2.role).toBe('Frontend Developer');
      expect(alpine2.startDate).toBe('Sep 2018');
      expect(alpine2.endDate).toBe('Jan 2019');
      expect(alpine2.location).toBe('Basel, Basel-Stadt, Switzerland');

      const leman = profile.workExperience[3]!;
      expect(leman.company).toBe('Leman Digital');
      expect(leman.role).toContain('Software Consultant');
      expect(leman.startDate).toBe('Nov 2019');
      expect(leman.endDate).toBe('Apr 2020');
      expect(leman.location).toBe('Switzerland');
      expect(leman.workMode).toBe('');

      const rhone = profile.workExperience[4]!;
      expect(rhone.company).toBe('Rhone Interactive');
      expect(rhone.role).toBe('Mobile & Web Developer (Web/Hybrid Apps)');
      expect(rhone.location).toBe('Geneva Area, Switzerland');
      expect(rhone.workMode).toBe('');
      expect(rhone.highlights.length).toBeGreaterThanOrEqual(2);
      expect(rhone.technologies).toEqual(expect.arrayContaining(['Ionic', 'WordPress', 'jQuery', 'PHP']));

      const bern = profile.workExperience[5]!;
      expect(bern.company).toBe('Bern Labs');
      expect(bern.location).toBe('Bern Area, Switzerland');
      expect(bern.workMode).toBe('');
      expect(bern.technologies).toEqual(expect.arrayContaining(['Ionic', 'Angular', 'TypeScript', 'Firebase']));

      const nova = profile.workExperience[6]!;
      expect(nova.company).toBe('Nova Forge');
      expect(nova.technologies).toEqual(
        expect.arrayContaining(['HTML5', 'CSS3', 'JavaScript', 'jQuery', 'Bootstrap', 'PHP', 'Photoshop', 'Illustrator', 'InDesign']),
      );

      const kanton = profile.workExperience[7]!;
      expect(kanton.company).toBe('Kanton Tech');
      expect(kanton.technologies).toEqual(expect.arrayContaining(['HTML5', 'CSS3', 'JavaScript', 'XML', 'PHP', 'MySQL']));

      expect(profile.education).toHaveLength(3);
      expect(profile.education[0]?.institution).toBe('Zurich Technical Institute');
      expect(profile.education[0]?.degree).toBe('Bachelor of Science - BSc');
      expect(profile.education[0]?.fieldOfStudy).toBe('Computer Science');
      expect(profile.education[0]?.startDate).toBe('2013');
      expect(profile.education[0]?.endDate).toBe('2017');
      expect(profile.education[1]?.institution).toBe('Basel Technical College');
      expect(profile.education[2]?.institution).toBe('Aargau Commercial School');

      expect(profile.unassignedItems ?? []).toHaveLength(0);
      const coachItems = analyzeProfileCoachItems(profile);
      const skillSuggestion = coachItems.find((item) => item.kind === 'detected-skills');
      const suggestedLower = (skillSuggestion?.skills ?? []).map((s) => s.toLowerCase());
      expect(suggestedLower).not.toContain('html');
      expect(suggestedLower).not.toContain('css');
    }
  });
});
