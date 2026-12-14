import common from '../locales/en/common.json';
import documents from '../locales/en/documents.json';
import coverLetters from '../locales/en/coverLetters.json';
import editor from '../locales/en/editor.json';
import onboardingProfile from '../locales/en/onboardingProfile.json';
import studioTemplates from '../locales/en/studioTemplates.json';

export const en = {
  ...common,
  ...documents,
  ...coverLetters,
  ...editor,
  ...onboardingProfile,
  ...studioTemplates,
};

export type Messages = typeof en;
