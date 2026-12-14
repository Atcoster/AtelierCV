import type { Messages } from './en';
import common from '../locales/fr/common.json';
import documents from '../locales/fr/documents.json';
import coverLetters from '../locales/fr/coverLetters.json';
import editor from '../locales/fr/editor.json';
import onboardingProfile from '../locales/fr/onboardingProfile.json';
import studioTemplates from '../locales/fr/studioTemplates.json';

export const fr: Messages = {
  ...common,
  ...documents,
  ...coverLetters,
  ...editor,
  ...onboardingProfile,
  ...studioTemplates,
};
